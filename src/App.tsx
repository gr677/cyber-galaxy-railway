import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Send,
  Train,
  Volume2,
  VolumeX,
  XOctagon,
} from 'lucide-react';
import ClueInspector from './components/ClueInspector';
import DebriefModal from './components/DebriefModal';
import FieldManualView from './components/FieldManualView';
import GalaxyRailCanvas from './components/GalaxyRailCanvas';
import MissionLogView from './components/MissionLogView';
import TrainTelemetryView from './components/TrainTelemetryView';
import { INITIAL_SCENARIOS_BY_EXPERTISE } from './data/initialScenario';
import type {
  DebriefBadge,
  ExpertiseLevel,
  GameState,
  GmTurnResponse,
  Scenario,
  TargetUnit,
  TurnOutcome,
  VerdictType,
} from './types/game';
import { EXPERTISE_CONFIG, TIER_NAMES } from './types/game';
import { playConsoleTone } from './utils/soundFx';

type NavTab = 'console' | 'telemetry' | 'manual' | 'log';

const EXPERTISE_LEVELS: ExpertiseLevel[] = ['beginner', 'intermediate', 'advanced', 'expert'];

function createInitialGameState(expertise: ExpertiseLevel): GameState {
  const initialScenario = INITIAL_SCENARIOS_BY_EXPERTISE[expertise];
  return {
    expertise,
    round: 1,
    score: 0,
    streak: 0,
    weakMovesInRow: 0,
    tier: EXPERTISE_CONFIG[expertise].startingTier,
    railIntegrity: 100,
    smartCount: 0,
    riskyCount: 0,
    blunderCount: 0,
    scenarioHistory: [initialScenario.title],
    log: [],
  };
}

const VERDICT_DISPLAY: Record<
  VerdictType,
  { label: string; textClass: string; borderClass: string; bgClass: string; Icon: typeof CheckCircle2 }
> = {
  SMART: {
    label: 'Smart Response',
    textClass: 'text-emerald-300',
    borderClass: 'border-emerald-500/40',
    bgClass: 'bg-emerald-950/25',
    Icon: CheckCircle2,
  },
  RISKY: {
    label: 'Risky Play',
    textClass: 'text-amber-300',
    borderClass: 'border-amber-500/40',
    bgClass: 'bg-amber-950/25',
    Icon: AlertTriangle,
  },
  BLUNDER: {
    label: 'Blunder',
    textClass: 'text-rose-300',
    borderClass: 'border-rose-500/40',
    bgClass: 'bg-rose-950/25',
    Icon: XOctagon,
  },
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('console');
  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState('intermediate'));
  const [scenario, setScenario] = useState<Scenario>(INITIAL_SCENARIOS_BY_EXPERTISE.intermediate);
  const [selectedUnit, setSelectedUnit] = useState<TargetUnit>(
    INITIAL_SCENARIOS_BY_EXPERTISE.intermediate.targetTrain,
  );
  const [flaggedClues, setFlaggedClues] = useState<string[]>([]);
  const [wildcardInput, setWildcardInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<TurnOutcome | null>(null);
  const [pendingDebrief, setPendingDebrief] = useState<DebriefBadge | null>(null);
  const [pendingExpertiseSwitch, setPendingExpertiseSwitch] = useState<ExpertiseLevel | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  const lastSubmissionRef = useRef<{
    actionType: 'choice' | 'wildcard';
    choiceId?: 'A' | 'B' | 'C';
    actionText: string;
  } | null>(null);

  const stageTopRef = useRef<HTMLDivElement | null>(null);

  const handleToggleFlag = (clueId: string) => {
    playConsoleTone('click', soundEnabled);
    setFlaggedClues((prev) =>
      prev.includes(clueId) ? prev.filter((id) => id !== clueId) : [...prev, clueId],
    );
  };

  const resetShiftToExpertise = (targetExpertise: ExpertiseLevel) => {
    const starter = INITIAL_SCENARIOS_BY_EXPERTISE[targetExpertise];
    playConsoleTone('click', soundEnabled);
    setGameState(createInitialGameState(targetExpertise));
    setScenario(starter);
    setSelectedUnit(starter.targetTrain);
    setFlaggedClues([]);
    setWildcardInput('');
    setLastOutcome(null);
    setPendingDebrief(null);
    setPendingExpertiseSwitch(null);
    setApiError(null);
    setBannerImgFailed(false);
    setActiveTab('console');
  };

  const handleNewShift = () => {
    resetShiftToExpertise(gameState.expertise);
  };

  const handleSelectExpertise = (level: ExpertiseLevel) => {
    if (level === gameState.expertise || isSubmitting) return;
    if (gameState.log.length === 0) {
      resetShiftToExpertise(level);
    } else {
      playConsoleTone('click', soundEnabled);
      setPendingExpertiseSwitch(level);
    }
  };

  const submitAction = useCallback(
    async (
      actionType: 'choice' | 'wildcard',
      actionText: string,
      choiceId?: 'A' | 'B' | 'C',
    ) => {
      if (isSubmitting || !actionText.trim()) return;

      lastSubmissionRef.current = { actionType, choiceId, actionText };
      setIsSubmitting(true);
      setApiError(null);
      playConsoleTone('click', soundEnabled);

      try {
        const res = await fetch('/api/gm/turn', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            expertise: gameState.expertise,
            currentScenario: scenario,
            actionType,
            choiceId,
            actionText,
            gameState: {
              round: gameState.round,
              score: gameState.score,
              streak: gameState.streak,
              weakMovesInRow: gameState.weakMovesInRow,
              tier: gameState.tier,
              railIntegrity: gameState.railIntegrity,
              smartCount: gameState.smartCount,
            },
            historyTitles: gameState.scenarioHistory,
          }),
        });

        const rawBody = await res.text();
        let data: (GmTurnResponse & { error?: string }) | null = null;
        try {
          data = JSON.parse(rawBody) as GmTurnResponse & { error?: string };
        } catch {
          const contentType = res.headers.get('content-type') || 'unknown';
          const hint = res.redirected
            ? 'Session redirect detected — please reload the page and try again.'
            : rawBody.trimStart().startsWith('<')
              ? 'The Game Master API (/api/gm/turn) is not active on this host (index.html was returned). If using a static/shared preview link, use the live Development App preview or redeploy the full-stack server.'
              : 'Invalid JSON payload.';
          throw new Error(
            `Subspace relay returned non-JSON (HTTP ${res.status}, ${contentType}). ${hint}`,
          );
        }

        if (!res.ok) {
          throw new Error(data?.error || `Request failed with status ${res.status}`);
        }

        const outcome: TurnOutcome = {
          round: gameState.round,
          actionLabel:
            actionType === 'choice' && choiceId ? `Option ${choiceId}: ${actionText}` : `Wildcard: ${actionText}`,
          verdict: data.verdict,
          scoreDelta: data.scoreDelta,
          integrityDelta: data.integrityDelta,
          consequence: data.consequence,
          cyberTakeaway: data.cyberTakeaway,
          tierChanged: data.nextState.tierChanged,
        };

        if (data.nextState.tierChanged?.reason === 'promoted') {
          playConsoleTone('promote', soundEnabled);
        } else if (data.verdict === 'SMART') {
          playConsoleTone('smart', soundEnabled);
        } else if (data.verdict === 'RISKY') {
          playConsoleTone('risky', soundEnabled);
        } else {
          playConsoleTone('blunder', soundEnabled);
        }

        setLastOutcome(outcome);
        setGameState((prev) => ({
          ...prev,
          round: data.nextState.round,
          score: data.nextState.score,
          streak: data.nextState.streak,
          weakMovesInRow: data.nextState.weakMovesInRow,
          tier: data.nextState.tier,
          railIntegrity: data.nextState.railIntegrity,
          smartCount: data.nextState.smartCount,
          riskyCount: prev.riskyCount + (data.verdict === 'RISKY' ? 1 : 0),
          blunderCount: prev.blunderCount + (data.verdict === 'BLUNDER' ? 1 : 0),
          scenarioHistory: [...prev.scenarioHistory, data.nextScenario.title],
          log: [...prev.log, outcome],
        }));

        setScenario(data.nextScenario);
        setSelectedUnit(data.nextScenario.targetTrain);
        setFlaggedClues([]);
        setWildcardInput('');
        setBannerImgFailed(false);

        if (data.debriefBadge) {
          setPendingDebrief(data.debriefBadge);
        }

        stageTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Unable to reach Destiny Station Game Master.';
        setApiError(message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [gameState, isSubmitting, scenario, soundEnabled],
  );

  // Keyboard shortcuts (1/2/3 or A/B/C) when focus is not inside a text input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== 'console' || isSubmitting || pendingDebrief) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toUpperCase();
      let idx = -1;
      if (key === '1' || key === 'A') idx = 0;
      else if (key === '2' || key === 'B') idx = 1;
      else if (key === '3' || key === 'C') idx = 2;

      if (idx >= 0 && scenario.choices[idx]) {
        const ch = scenario.choices[idx];
        submitAction('choice', `${ch.title} — ${ch.summary}`, ch.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, isSubmitting, pendingDebrief, scenario.choices, submitAction]);

  const handleWildcardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wildcardInput.trim()) return;
    submitAction('wildcard', wildcardInput.trim());
  };

  const handleRetry = () => {
    const last = lastSubmissionRef.current;
    if (!last) return;
    submitAction(last.actionType, last.actionText, last.choiceId);
  };

  const roundsUntilDebrief = 5 - ((gameState.round - 1) % 5);
  const integrityStateLabel =
    gameState.railIntegrity >= 75
      ? 'Nominal'
      : gameState.railIntegrity >= 45
        ? 'Degraded'
        : 'Critical';
  const integrityColorClass =
    gameState.railIntegrity >= 75
      ? 'text-emerald-400'
      : gameState.railIntegrity >= 45
        ? 'text-amber-400'
        : 'text-rose-400';

  const bannerImageSrc =
    scenario.targetTrain === 'Destiny Station'
      ? '/src/assets/images/station_destiny_command_1796153591632.jpg'
      : '/src/assets/images/hero_galaxy_train_1796153591357.jpg';

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="border-b border-slate-800 bg-[#0B0F1A]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('console')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 hover:text-sky-300 transition-colors"
          >
            SDF Cyber Watch
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            {(
              [
                { id: 'console', label: 'Incident Console' },
                { id: 'telemetry', label: 'Train Telemetry' },
                { id: 'manual', label: 'Field Manual' },
                { id: 'log', label: 'Mission Log' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'border-sky-400 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleNewShift}
              className="px-4 py-2 rounded-md bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              New Shift
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <div className="md:hidden border-t border-slate-800/80 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium">
          {(
            [
              { id: 'console', label: 'Console' },
              { id: 'telemetry', label: 'Telemetry' },
              { id: 'manual', label: 'Manual' },
              { id: 'log', label: 'Log' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-1 whitespace-nowrap shrink-0 ${
                activeTab === tab.id ? 'text-sky-400 font-semibold' : 'text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Telemetry HUD Strip */}
      <div className="border-b border-slate-800/80 bg-[#090D16]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
            <div>
              <span className="text-slate-400 mr-2">Round</span>
              <span className="font-mono font-semibold tabular-nums text-slate-100">
                {String(gameState.round).padStart(2, '0')}
              </span>
              <span className="text-slate-500 ml-1.5 font-mono tabular-nums">
                ({roundsUntilDebrief} to debrief)
              </span>
            </div>

            <div>
              <span className="text-slate-400 mr-2">Score</span>
              <span className="font-mono font-semibold tabular-nums text-sky-300">
                {gameState.score}
              </span>
            </div>

            <div>
              <span className="text-slate-400 mr-2">Streak</span>
              <span className="font-mono font-semibold tabular-nums text-amber-300">
                {gameState.streak}/2
              </span>
            </div>

            <div>
              <span className="text-slate-400 mr-2">Clearance</span>
              <span className="font-mono font-semibold text-slate-100">
                Tier {gameState.tier} · {TIER_NAMES[gameState.tier]}
              </span>
            </div>

            <div>
              <span className="text-slate-400 mr-2">Rail Integrity</span>
              <span className={`font-mono font-semibold tabular-nums ${integrityColorClass}`}>
                {gameState.railIntegrity}% · {integrityStateLabel}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
            aria-label={soundEnabled ? 'Mute console audio' : 'Enable console audio'}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                <span>Audio On</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>Muted</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'console' && (
          <div className="space-y-5">
            {/* Expertise Level Workspace Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <span className="text-xs font-medium text-slate-400 whitespace-nowrap shrink-0">
                  Defense Expertise
                </span>
                <div
                  className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0D1320] border border-slate-800"
                  role="group"
                  aria-label="Cyber defense expertise level"
                >
                  {EXPERTISE_LEVELS.map((level) => {
                    const active = gameState.expertise === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleSelectExpertise(level)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-sky-600 text-white'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                        }`}
                      >
                        {EXPERTISE_CONFIG[level].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="text-xs text-slate-400">
                {EXPERTISE_CONFIG[gameState.expertise].description}
              </p>
            </div>

            {pendingExpertiseSwitch && (
              <div className="border border-amber-500/40 bg-amber-950/20 rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-amber-200">
                  Switching to <span className="font-semibold">{EXPERTISE_CONFIG[pendingExpertiseSwitch].label}</span> will start a fresh Round 1 shift and reset your current score.
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPendingExpertiseSwitch(null)}
                    className="px-3 py-1.5 rounded-md border border-slate-700 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => resetShiftToExpertise(pendingExpertiseSwitch)}
                    className="px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-slate-950 transition-colors whitespace-nowrap shrink-0"
                  >
                    Switch Expertise
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Tactical & Forensic Column (Right on desktop) */}
              <div className="lg:col-span-5 lg:order-2 space-y-6">
                <GalaxyRailCanvas
                  targetTrain={scenario.targetTrain}
                  affectedSubsystem={scenario.affectedSubsystem}
                  railIntegrity={gameState.railIntegrity}
                  lastVerdict={lastOutcome?.verdict ?? null}
                  selectedUnit={selectedUnit}
                  onSelectUnit={(u) => {
                    playConsoleTone('click', soundEnabled);
                    setSelectedUnit(u);
                  }}
                />

                <ClueInspector
                  clues={scenario.clues}
                  flaggedIds={flaggedClues}
                  expertise={gameState.expertise}
                  onToggleFlag={handleToggleFlag}
                />
              </div>

            {/* Incident Briefing & Questions Column (Left on desktop) */}
            <div ref={stageTopRef} className="lg:col-span-7 lg:order-1 space-y-6">
              {/* Outcome Feedback from Last Turn */}
              {lastOutcome && (
                <section
                  aria-live="polite"
                  className={`border rounded-lg p-5 space-y-3 ${VERDICT_DISPLAY[lastOutcome.verdict].borderClass} ${VERDICT_DISPLAY[lastOutcome.verdict].bgClass}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      {(() => {
                        const VIcon = VERDICT_DISPLAY[lastOutcome.verdict].Icon;
                        return (
                          <VIcon
                            className={`w-5 h-5 shrink-0 ${VERDICT_DISPLAY[lastOutcome.verdict].textClass}`}
                            aria-hidden="true"
                          />
                        );
                      })()}
                      <span
                        className={`font-display text-base font-bold ${VERDICT_DISPLAY[lastOutcome.verdict].textClass}`}
                      >
                        Round {String(lastOutcome.round).padStart(2, '0')} Verdict:{' '}
                        {VERDICT_DISPLAY[lastOutcome.verdict].label}
                      </span>
                    </div>

                    <div className="font-mono text-xs tabular-nums text-slate-200 flex items-center gap-3">
                      <span>
                        Score {lastOutcome.scoreDelta >= 0 ? `+${lastOutcome.scoreDelta}` : lastOutcome.scoreDelta}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Integrity{' '}
                        {lastOutcome.integrityDelta >= 0
                          ? `+${lastOutcome.integrityDelta}%`
                          : `${lastOutcome.integrityDelta}%`}
                      </span>
                    </div>
                  </div>

                  {lastOutcome.tierChanged && (
                    <div className="text-xs font-mono font-semibold text-sky-300">
                      {lastOutcome.tierChanged.reason === 'promoted'
                        ? `Clearance Promoted: Tier ${lastOutcome.tierChanged.from} -> Tier ${lastOutcome.tierChanged.to} (${TIER_NAMES[lastOutcome.tierChanged.to]})`
                        : `Clearance Adjusted: Tier ${lastOutcome.tierChanged.from} -> Tier ${lastOutcome.tierChanged.to} (${TIER_NAMES[lastOutcome.tierChanged.to]}) · Clearer clues enabled`}
                    </div>
                  )}

                  <p className="text-sm text-slate-100 leading-relaxed">{lastOutcome.consequence}</p>

                  <div className="pt-2 border-t border-slate-800/80 text-xs text-slate-300 leading-relaxed">
                    <span className="font-semibold text-sky-300">Defense Takeaway:</span>{' '}
                    {lastOutcome.cyberTakeaway}
                  </div>
                </section>
              )}

              {/* API Error Banner */}
              {apiError && (
                <div
                  role="alert"
                  className="border border-rose-500/50 bg-rose-950/30 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="text-sm text-rose-200">{apiError}</div>
                  <button
                    type="button"
                    onClick={handleRetry}
                    disabled={isSubmitting}
                    className="px-4 py-2 rounded-md bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Active Scenario Card */}
              <section className="border border-slate-800 bg-[#0D1320] rounded-lg overflow-hidden">
                <div className="relative h-44 sm:h-52 bg-[#07090E] overflow-hidden">
                  {!bannerImgFailed ? (
                    <img
                      src={bannerImageSrc}
                      alt={`${scenario.targetTrain} sector illustration`}
                      referrerPolicy="no-referrer"
                      onError={() => setBannerImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-900">
                      <Train className="w-12 h-12 text-slate-600" aria-hidden="true" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D1320] via-[#0D1320]/60 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5">
                    <div className="text-xs font-mono text-sky-300 flex flex-wrap items-center gap-2">
                      <span>Round {String(scenario.round).padStart(2, '0')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{scenario.sector}</span>
                      <span aria-hidden="true">·</span>
                      <span>{scenario.attackCategory}</span>
                    </div>
                    <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
                      {scenario.title}
                    </h1>
                  </div>
                </div>

                <div className="p-5 sm:p-6 space-y-6">
                  <p className="text-[15px] text-slate-200 leading-relaxed">{scenario.briefing}</p>

                  {/* 3 Tactical Choices */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-sm font-semibold text-slate-200">
                        Select Incident Response
                      </h2>
                      <span className="text-xs text-slate-400">Keys A, B, C or click an option</span>
                    </div>

                    <div className="space-y-2.5">
                      {scenario.choices.map((choice) => (
                        <button
                          key={choice.id}
                          type="button"
                          disabled={isSubmitting}
                          onClick={() =>
                            submitAction('choice', `${choice.title} — ${choice.summary}`, choice.id)
                          }
                          className="w-full text-left p-4 rounded-lg border border-slate-800 bg-[#090D16] hover:border-sky-500/70 hover:bg-slate-900/90 disabled:opacity-60 disabled:cursor-not-allowed transition-colors group focus-visible:outline-2 focus-visible:outline-sky-400"
                        >
                          <div className="flex items-start gap-3.5">
                            <span className="mt-0.5 w-7 h-7 rounded bg-slate-800 group-hover:bg-sky-600 text-slate-100 font-mono text-xs font-bold flex items-center justify-center shrink-0 transition-colors">
                              {choice.id}
                            </span>
                            <div className="min-w-0">
                              <div className="font-display text-base font-semibold text-slate-100 group-hover:text-sky-200 transition-colors">
                                {choice.title}
                              </div>
                              <p className="mt-1 text-sm text-slate-400 leading-relaxed">
                                {choice.summary}
                              </p>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Wildcard / Custom Move */}
                  <form
                    onSubmit={handleWildcardSubmit}
                    className="pt-4 border-t border-slate-800 space-y-2.5"
                  >
                    <label
                      htmlFor="wildcard-move"
                      className="block font-display text-sm font-semibold text-slate-200"
                    >
                      Wildcard / Custom Move
                    </label>
                    <p className="text-xs text-slate-400">
                      Issue your own technical containment or verification order directly to Destiny Station Command.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        id="wildcard-move"
                        type="text"
                        value={wildcardInput}
                        onChange={(e) => setWildcardInput(e.target.value)}
                        disabled={isSubmitting}
                        placeholder="e.g., Isolate Car 4 VLAN, dump volatile logs, and verify beacon hash offline..."
                        className="flex-1 px-3.5 py-2.5 rounded-md bg-[#07090E] border border-slate-700 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500 disabled:opacity-60"
                      />
                      <button
                        type="submit"
                        disabled={isSubmitting || !wildcardInput.trim()}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                            <span>Resolving...</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4" aria-hidden="true" />
                            <span>Submit Action</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>

                  {isSubmitting && (
                    <div className="flex items-center gap-2 text-xs font-mono text-sky-300">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      <span>Transmitting response to Destiny Station Game Master...</span>
                    </div>
                  )}
                </div>
              </section>
            </div>
          </div>
          </div>
        )}

        {activeTab === 'telemetry' && (
          <TrainTelemetryView
            railIntegrity={gameState.railIntegrity}
            targetTrain={scenario.targetTrain}
            affectedSubsystem={scenario.affectedSubsystem}
            selectedUnit={selectedUnit}
            onSelectUnit={setSelectedUnit}
          />
        )}

        {activeTab === 'manual' && <FieldManualView currentTier={gameState.tier} />}

        {activeTab === 'log' && <MissionLogView log={gameState.log} />}
      </main>

      {/* Every-5-Rounds Mission Debrief Modal */}
      {pendingDebrief && (
        <DebriefModal
          badge={pendingDebrief}
          currentTier={gameState.tier}
          onContinue={() => {
            playConsoleTone('click', soundEnabled);
            setPendingDebrief(null);
          }}
        />
      )}
    </div>
  );
}
