import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  DebriefBadge,
  DifficultyTier,
  ExpertiseLevel,
  GmTurnRequest,
  GmTurnResponse,
  Scenario,
  VerdictType,
} from './src/types/game.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;

const TIER_LABELS: Record<DifficultyTier, string> = {
  1: 'Tier 1 (Cadet)',
  2: 'Tier 2 (SDF Officer)',
  3: 'Tier 3 (Platoon Commander)',
};

const TIER_THEMES: Record<DifficultyTier, string> = {
  1: 'Tier 1 (Cadet): phishing transmissions disguised as Destiny Station orders, exposed train-control credentials, look-alike subspace relays, or unauthenticated maintenance accounts.',
  2: 'Tier 2 (SDF Officer): spoofed beacon signals, lateral movement across rail-car subsystems (e.g. passenger car to coupling bus), noisy sensor logs hiding a real intrusion, or hijacked relay nodes.',
  3: 'Tier 3 (Platoon Commander): multi-stage Alfort-style cyber-sabotage, false anomalies/decoys hiding real switchyard or bootloader intrusions, or high-stakes life-support vs. express schedule trade-offs.',
};

const EXPERTISE_INSTRUCTIONS: Record<ExpertiseLevel, string> = {
  beginner:
    'EXPERTISE TRACK: BEGINNER. Use clear, approachable cybersecurity language without dense unexplained jargon. Focus on foundational defense concepts (phishing red flags, MFA, password hygiene, verifying senders out-of-band, avoiding suspicious links). Make forensic clues clear and educational.',
  intermediate:
    'EXPERTISE TRACK: INTERMEDIATE. Target a practical SOC Tier 1/2 defender. Include realistic log entries, IP/port anomalies, beacon spoofing, token revocation, and network isolation trade-offs with balanced forensic clues.',
  advanced:
    'EXPERTISE TRACK: ADVANCED. Target an experienced incident responder. Include east-west lateral movement, living-off-the-land commands, Modbus/SCADA rail-car bus pivoting, alert fatigue floods, and subtle IOCs. Grade partial or naive mitigations strictly as RISKY or BLUNDER.',
  expert:
    'EXPERTISE TRACK: CYBER EXPERT. Target a Principal Incident Commander / Threat Hunter. Present ruthless multi-stage APT & OT/ICS sabotage (forged Kerberos/Golden Tickets, firmware hash mismatches, BGP/subspace hijacking, decoy telemetry masking real root implants, life-support vs. schedule dilemmas). Provide raw technical artifacts with zero hand-holding and strict grading.',
};

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw Object.assign(
      new Error('GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'),
      { statusCode: 400 },
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function computeNextScaling(
  currentTier: DifficultyTier,
  currentStreak: number,
  currentWeakMoves: number,
  verdict: VerdictType,
  isMajorBlunder: boolean,
): {
  nextTier: DifficultyTier;
  nextStreak: number;
  nextWeakMoves: number;
  needClearerClues: boolean;
  tierChanged?: { from: DifficultyTier; to: DifficultyTier; reason: 'promoted' | 'demoted' };
} {
  let nextTier: DifficultyTier = currentTier;
  let nextStreak = currentStreak;
  let nextWeakMoves = currentWeakMoves;
  let needClearerClues = false;
  let tierChanged: { from: DifficultyTier; to: DifficultyTier; reason: 'promoted' | 'demoted' } | undefined;

  if (verdict === 'SMART') {
    nextStreak += 1;
    nextWeakMoves = 0;
    if (nextStreak >= 2) {
      if (currentTier < 3) {
        nextTier = (currentTier + 1) as DifficultyTier;
        tierChanged = { from: currentTier, to: nextTier, reason: 'promoted' };
      }
      nextStreak = 0;
    }
  } else {
    nextStreak = 0;
    nextWeakMoves += 1;
    if (isMajorBlunder || nextWeakMoves >= 2) {
      needClearerClues = true;
      if (currentTier > 1) {
        nextTier = (currentTier - 1) as DifficultyTier;
        tierChanged = { from: currentTier, to: nextTier, reason: 'demoted' };
      }
      nextWeakMoves = 0;
    }
  }

  return { nextTier, nextStreak, nextWeakMoves, needClearerClues, tierChanged };
}

function buildDebriefBadge(
  roundReached: number,
  score: number,
  integrity: number,
  smartCount: number,
): DebriefBadge {
  const accuracyRate = Math.round((smartCount / Math.max(1, roundReached)) * 100);

  if (accuracyRate >= 80 && integrity >= 75) {
    return {
      title: 'Guardian of the Sirius Platoon',
      rankCode: 'S-CLASS COMMENDATION',
      summary:
        'Your decisive containment kept the Big One and Iron Berger running safely through hostile space without a single compromised relay.',
      roundReached,
      accuracyRate,
      scoreAtDebrief: score,
      integrityAtDebrief: integrity,
    };
  }
  if (accuracyRate >= 60 && integrity >= 50) {
    return {
      title: 'Iron Berger Signal Tactician',
      rankCode: 'A-CLASS CITATION',
      summary:
        'Steady cyber-defense under pressure. A few turbulence alerts delayed regional freight, but Destiny Station command grids held firm.',
      roundReached,
      accuracyRate,
      scoreAtDebrief: score,
      integrityAtDebrief: integrity,
    };
  }
  if (integrity >= 30) {
    return {
      title: 'Destiny Perimeter Watch',
      rankCode: 'B-CLASS REVIEW',
      summary:
        'The rail corridors survived with noticeable schedule disruptions. Sharpen forensic log triage before the next wave of Alfort probes.',
      roundReached,
      accuracyRate,
      scoreAtDebrief: score,
      integrityAtDebrief: integrity,
    };
  }
  return {
    title: 'Detoured to the Void',
    rankCode: 'EMERGENCY REASSIGNMENT',
    summary:
      'Repeated breaches rattled the Galaxy Railways schedule and strained Destiny Station shields. Review the Field Manual and tighten verification.',
    roundReached,
    accuracyRate,
    scoreAtDebrief: score,
    integrityAtDebrief: integrity,
  };
}

async function callGeminiWithFailover(
  ai: GoogleGenAI,
  params: {
    contents: string;
    systemInstruction: string;
    responseSchema: Record<string, unknown>;
  },
) {
  const candidates: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
    { model: 'gemini-3.1-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
  ];

  let lastError: unknown;
  for (let i = 0; i < candidates.length; i++) {
    const { model, thinkingLevel } = candidates[i];
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 14000);
    try {
      return await ai.models.generateContent({
        model,
        contents: params.contents,
        config: {
          abortSignal: controller.signal,
          systemInstruction: params.systemInstruction,
          ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
          responseMimeType: 'application/json',
          responseSchema: params.responseSchema,
        },
      });
    } catch (err: unknown) {
      lastError = err;
      const e = err as { name?: string; status?: number; statusCode?: number; message?: string };
      const status = e.status ?? e.statusCode;
      const isFailoverWorthy =
        e.name === 'AbortError' ||
        (e.message && e.message.toLowerCase().includes('aborted')) ||
        status === 503 ||
        status === 500 ||
        status === 429;
      if (!isFailoverWorthy || i === candidates.length - 1) {
        throw err;
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }
  throw lastError;
}

const gmResponseSchema = {
  type: Type.OBJECT,
  properties: {
    verdict: {
      type: Type.STRING,
      description: 'Must be exactly one of: SMART, RISKY, BLUNDER',
    },
    isMajorBlunder: {
      type: Type.BOOLEAN,
      description:
        'True if the player chose a disastrously unsafe action (e.g., leaking keys, disabling life-support or firewalls blindly, executing untrusted payloads).',
    },
    scoreDelta: {
      type: Type.INTEGER,
      description: 'Points awarded or deducted (SMART: +120 to +220, RISKY: +20 to +60, BLUNDER: -80 to -160).',
    },
    integrityDelta: {
      type: Type.INTEGER,
      description:
        'Rail Line Integrity change (-25 to +10). SMART can recover +5 if integrity < 100 (or 0), RISKY is -5 to -10, BLUNDER is -15 to -25.',
    },
    consequence: {
      type: Type.STRING,
      description:
        '2 to 3 vivid, dramatic space-opera anime sentences describing what happened across the Galaxy Railways network (Big One, Iron Berger, Vega Express, Destiny Station schedules and shields).',
    },
    cyberTakeaway: {
      type: Type.STRING,
      description:
        '1 to 2 concise sentences teaching the real-world cybersecurity defense lesson behind this verdict.',
    },
    nextScenario: {
      type: Type.OBJECT,
      properties: {
        sector: { type: Type.STRING, description: 'Location on the Galaxy Railways network.' },
        targetTrain: {
          type: Type.STRING,
          description: 'Must be one of: Big One, Iron Berger, Vega Express, Destiny Station',
        },
        affectedSubsystem: {
          type: Type.STRING,
          description: 'Must be one of: Comms, Navigation, Coupling, Life Support',
        },
        attackCategory: { type: Type.STRING, description: 'Short cybersecurity attack classification.' },
        title: { type: Type.STRING, description: 'Dramatic incident title.' },
        briefing: {
          type: Type.STRING,
          description: '2 to 4 vivid sentences introducing the cyber incident.',
        },
        clues: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              label: { type: Type.STRING },
              kind: { type: Type.STRING, description: 'Must be one of: ip, header, log, timestamp' },
              value: { type: Type.STRING, description: 'Realistic IP, subspace header, timestamp, or log snippet.' },
              analysisHint: { type: Type.STRING, description: 'Short guidance on what an analyst checks here.' },
            },
            required: ['id', 'label', 'kind', 'value', 'analysisHint'],
          },
        },
        choices: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING, description: 'A, B, or C' },
              title: { type: Type.STRING, description: 'Short action title (max 8 words).' },
              summary: { type: Type.STRING, description: 'Clear 1-2 sentence tactical action description.' },
            },
            required: ['id', 'title', 'summary'],
          },
        },
      },
      required: [
        'sector',
        'targetTrain',
        'affectedSubsystem',
        'attackCategory',
        'title',
        'briefing',
        'clues',
        'choices',
      ],
    },
  },
  required: [
    'verdict',
    'isMajorBlunder',
    'scoreDelta',
    'integrityDelta',
    'consequence',
    'cyberTakeaway',
    'nextScenario',
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/gm/turn', async (req, res) => {
    try {
      const body = req.body as GmTurnRequest;
      if (!body || !body.currentScenario || !body.actionText?.trim() || !body.gameState) {
        res.status(400).json({ error: 'Missing required scenario or action fields.' });
        return;
      }

      const { currentScenario, actionType, choiceId, actionText, gameState, historyTitles = [] } = body;
      const expertise: ExpertiseLevel =
        body.expertise && body.expertise in EXPERTISE_INSTRUCTIONS ? body.expertise : 'intermediate';

      // Pre-compute the exact possible next Tiers for each verdict so the nextScenario matches the exact dynamic scaling rule
      const smartScaling = computeNextScaling(
        gameState.tier,
        gameState.streak,
        gameState.weakMovesInRow,
        'SMART',
        false,
      );
      const riskyScaling = computeNextScaling(
        gameState.tier,
        gameState.streak,
        gameState.weakMovesInRow,
        'RISKY',
        false,
      );
      const blunderScaling = computeNextScaling(
        gameState.tier,
        gameState.streak,
        gameState.weakMovesInRow,
        'BLUNDER',
        true,
      );

      const ai = getAiClient();
      const nextRound = gameState.round + 1;

      const systemInstruction = [
        'You are the Game Master for "SDF Cyber Watch," a dramatic, sci-fi cybersecurity incident-response game inspired by the anime The Galaxy Railways (Ginga Tetsudo Monogatari).',
        'Tone: epic, dramatic, nostalgic classic space-opera anime meets authentic, technically accurate blue-team cybersecurity defense.',
        EXPERTISE_INSTRUCTIONS[expertise],
        'Evaluate the player\'s chosen or custom Wildcard move fairly and strictly based on real cybersecurity principles (verification, containment, least privilege, segmentation, log correlation, safety-first OT/ICS handling).',
        'If the player enters a Wildcard / Custom Move: reward genuinely clever, technically sound defensive commands with SMART; give RISKY if partially helpful or vague/incomplete; give BLUNDER if reckless, nonsensical, or insecure.',
        'NEVER repeat scenario titles from recent history.',
        'Keep output crisp and fast: consequence in 2 dramatic sentences, cyberTakeaway in 1 sentence, briefing in 2 sentences, 3 concise clues, and 3 choices (A, B, C) in randomized quality order.',
      ].join(' ');

      const userPrompt = `
PLAYER EXPERTISE LEVEL: ${expertise.toUpperCase()}
CURRENT ROUND: ${gameState.round}
CURRENT DIFFICULTY: ${TIER_LABELS[gameState.tier]}
CURRENT SCORE: ${gameState.score} | STREAK: ${gameState.streak}/2 | RAIL INTEGRITY: ${gameState.railIntegrity}%
RECENT SCENARIO TITLES TO AVOID REPEATING: ${historyTitles.slice(-8).join(' | ') || 'None'}

ACTIVE SCENARIO:
Title: ${currentScenario.title}
Target: ${currentScenario.targetTrain} (${currentScenario.affectedSubsystem})
Briefing: ${currentScenario.briefing}
Clues:
${currentScenario.clues.map((c) => `- [${c.kind}] ${c.label}: ${c.value}`).join('\n')}
Choices offered:
${currentScenario.choices.map((ch) => `- ${ch.id}: ${ch.title} — ${ch.summary}`).join('\n')}

PLAYER ACTION (${actionType === 'wildcard' ? 'WILDCARD / CUSTOM MOVE' : `CHOICE ${choiceId}`}):
"${actionText.trim()}"

SCALING TRANSITION TABLE FOR ROUND ${nextRound}:
- If verdict is SMART -> Next Scenario MUST target ${TIER_THEMES[smartScaling.nextTier]}
- If verdict is RISKY -> Next Scenario MUST target ${TIER_THEMES[riskyScaling.nextTier]}${riskyScaling.needClearerClues ? ' AND provide clearer, more explicit forensic clues to help the officer recover.' : ''}
- If verdict is BLUNDER -> Next Scenario MUST target ${TIER_THEMES[blunderScaling.nextTier]} AND provide clearer, more explicit forensic clues to help the officer recover.

Return valid JSON strictly matching the schema.`;

      const response = await callGeminiWithFailover(ai, {
        contents: userPrompt,
        systemInstruction,
        responseSchema: gmResponseSchema,
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('Gemini Game Master returned an empty response.');
      }

      const parsed = JSON.parse(rawText) as {
        verdict: string;
        isMajorBlunder: boolean;
        scoreDelta: number;
        integrityDelta: number;
        consequence: string;
        cyberTakeaway: string;
        nextScenario: Omit<Scenario, 'round' | 'tier'>;
      };

      const normalizedVerdict: VerdictType =
        parsed.verdict === 'SMART' || parsed.verdict === 'RISKY' || parsed.verdict === 'BLUNDER'
          ? parsed.verdict
          : 'RISKY';

      const isMajorBlunder = normalizedVerdict === 'BLUNDER' ? true : Boolean(parsed.isMajorBlunder);

      const scaling = computeNextScaling(
        gameState.tier,
        gameState.streak,
        gameState.weakMovesInRow,
        normalizedVerdict,
        isMajorBlunder,
      );

      const clampedScoreDelta =
        normalizedVerdict === 'SMART'
          ? Math.max(100, Math.min(250, parsed.scoreDelta || 150))
          : normalizedVerdict === 'RISKY'
            ? Math.max(10, Math.min(80, parsed.scoreDelta || 40))
            : Math.min(-60, Math.max(-180, parsed.scoreDelta || -100));

      const clampedIntegrityDelta =
        normalizedVerdict === 'SMART'
          ? Math.max(0, Math.min(10, parsed.integrityDelta ?? 5))
          : normalizedVerdict === 'RISKY'
            ? Math.min(-2, Math.max(-12, parsed.integrityDelta ?? -6))
            : Math.min(-10, Math.max(-25, parsed.integrityDelta ?? -18));

      const nextScore = Math.max(0, gameState.score + clampedScoreDelta);
      const nextIntegrity = Math.max(0, Math.min(100, gameState.railIntegrity + clampedIntegrityDelta));
      const nextSmartCount = gameState.smartCount + (normalizedVerdict === 'SMART' ? 1 : 0);

      const debriefBadge =
        gameState.round % 5 === 0
          ? buildDebriefBadge(gameState.round, nextScore, nextIntegrity, nextSmartCount)
          : null;

      const validTrains = ['Big One', 'Iron Berger', 'Vega Express', 'Destiny Station'] as const;
      const validSubsystems = ['Comms', 'Navigation', 'Coupling', 'Life Support'] as const;
      const validKinds = ['ip', 'header', 'log', 'timestamp'] as const;

      const safeTargetTrain = validTrains.includes(
        parsed.nextScenario.targetTrain as (typeof validTrains)[number],
      )
        ? (parsed.nextScenario.targetTrain as Scenario['targetTrain'])
        : 'Big One';

      const safeSubsystem = validSubsystems.includes(
        parsed.nextScenario.affectedSubsystem as (typeof validSubsystems)[number],
      )
        ? (parsed.nextScenario.affectedSubsystem as Scenario['affectedSubsystem'])
        : 'Comms';

      const safeChoices = (parsed.nextScenario.choices || []).slice(0, 3).map((c, idx) => ({
        id: (['A', 'B', 'C'][idx] || 'A') as 'A' | 'B' | 'C',
        title: c.title || `Protocol ${['A', 'B', 'C'][idx]}`,
        summary: c.summary || 'Execute standard SDF response protocol.',
      }));

      while (safeChoices.length < 3) {
        const idx = safeChoices.length;
        const id = (['A', 'B', 'C'][idx] || 'C') as 'A' | 'B' | 'C';
        safeChoices.push({
          id,
          title: 'Isolate & Verify Telemetry',
          summary: 'Quarantine affected terminal and confirm cryptographic signatures with Destiny Station.',
        });
      }

      const safeClues = (parsed.nextScenario.clues || []).slice(0, 4).map((cl, idx) => ({
        id: cl.id || `clue-${nextRound}-${idx + 1}`,
        label: cl.label || 'Telemetry Record',
        kind: validKinds.includes(cl.kind as (typeof validKinds)[number])
          ? (cl.kind as Scenario['clues'][number]['kind'])
          : 'log',
        value: cl.value || 'SUBSPACE-PKT: anomaly detected on rail bus',
        analysisHint: cl.analysisHint || 'Compare origin signature against Destiny Station allowlist.',
      }));

      const nextScenario: Scenario = {
        round: nextRound,
        tier: scaling.nextTier,
        sector: parsed.nextScenario.sector || 'Sirius Corridor · Sector 04',
        targetTrain: safeTargetTrain,
        affectedSubsystem: safeSubsystem,
        attackCategory: parsed.nextScenario.attackCategory || 'Network Intrusion',
        title: parsed.nextScenario.title || `Signal Anomaly #${nextRound}`,
        briefing:
          parsed.nextScenario.briefing ||
          'Unverified telemetry packets are pulsing across the star-rail corridor. Inspect the forensic logs and respond.',
        clues: safeClues,
        choices: safeChoices,
      };

      const payload: GmTurnResponse = {
        verdict: normalizedVerdict,
        scoreDelta: clampedScoreDelta,
        integrityDelta: clampedIntegrityDelta,
        consequence: parsed.consequence,
        cyberTakeaway: parsed.cyberTakeaway,
        isMajorBlunder,
        nextState: {
          round: nextRound,
          score: nextScore,
          streak: scaling.nextStreak,
          weakMovesInRow: scaling.nextWeakMoves,
          tier: scaling.nextTier,
          railIntegrity: nextIntegrity,
          smartCount: nextSmartCount,
          tierChanged: scaling.tierChanged,
        },
        debriefBadge,
        nextScenario,
      };

      res.json(payload);
    } catch (err: unknown) {
      console.error('[GM Turn Error]', err);
      const errorObj = err as { name?: string; status?: unknown; statusCode?: unknown; message?: string };
      if (
        errorObj.name === 'AbortError' ||
        (errorObj.message && errorObj.message.toLowerCase().includes('aborted'))
      ) {
        res.status(504).json({
          error: 'Destiny Station subspace relay is currently experiencing high traffic (timeout). Please click Retry.',
        });
        return;
      }
      const rawStatus = Number(errorObj.status ?? errorObj.statusCode);
      const status =
        Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;
      let message = errorObj.message || 'Failed to reach Destiny Station Game Master.';
      if (message.trimStart().startsWith('{')) {
        try {
          const parsedErr = JSON.parse(message) as { error?: { message?: string } };
          if (parsedErr?.error?.message) {
            message = parsedErr.error.message;
          }
        } catch {
          // Keep original message
        }
      }

      if (status === 403 || status === 400) {
        res.status(status).json({
          error: `${message} Check your GEMINI_API_KEY in Settings > Secrets.`,
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error:
            'Gemini API quota reached (429). Please wait a moment and retry, or select a billing-enabled API key in Settings > Secrets to increase your quota.',
        });
        return;
      }

      res.status(status).json({ error: message });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  const distPath = path.resolve(process.cwd(), 'dist');
  const hasBuiltDist = fs.existsSync(path.join(distPath, 'index.html'));

  if (process.env.NODE_ENV === 'production' && hasBuiltDist) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServerSafe();
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SDF Cyber Watch server running on http://0.0.0.0:${PORT}`);
  });
}

async function createViteServerSafe() {
  const { createServer } = await import('vite');
  return createServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
}

startServer();
