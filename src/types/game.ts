export type DifficultyTier = 1 | 2 | 3;

export type ExpertiseLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export type VerdictType = 'SMART' | 'RISKY' | 'BLUNDER';

export type TargetUnit = 'Big One' | 'Iron Berger' | 'Vega Express' | 'Destiny Station';

export type SubsystemName = 'Comms' | 'Navigation' | 'Coupling' | 'Life Support';

export type ClueKind = 'ip' | 'header' | 'log' | 'timestamp';

export interface ScenarioClue {
  id: string;
  label: string;
  kind: ClueKind;
  value: string;
  analysisHint: string;
}

export interface ScenarioChoice {
  id: 'A' | 'B' | 'C';
  title: string;
  summary: string;
}

export interface Scenario {
  round: number;
  tier: DifficultyTier;
  sector: string;
  targetTrain: TargetUnit;
  affectedSubsystem: SubsystemName;
  attackCategory: string;
  title: string;
  briefing: string;
  clues: ScenarioClue[];
  choices: ScenarioChoice[];
}

export interface DebriefBadge {
  title: string;
  rankCode: string;
  summary: string;
  roundReached: number;
  accuracyRate: number;
  scoreAtDebrief: number;
  integrityAtDebrief: number;
}

export interface TurnOutcome {
  round: number;
  actionLabel: string;
  verdict: VerdictType;
  scoreDelta: number;
  integrityDelta: number;
  consequence: string;
  cyberTakeaway: string;
  tierChanged?: {
    from: DifficultyTier;
    to: DifficultyTier;
    reason: 'promoted' | 'demoted';
  };
}

export interface GameState {
  expertise: ExpertiseLevel;
  round: number;
  score: number;
  streak: number;
  weakMovesInRow: number;
  tier: DifficultyTier;
  railIntegrity: number;
  smartCount: number;
  riskyCount: number;
  blunderCount: number;
  scenarioHistory: string[];
  log: TurnOutcome[];
}

export interface GmTurnRequest {
  expertise: ExpertiseLevel;
  currentScenario: Scenario;
  actionType: 'choice' | 'wildcard';
  choiceId?: 'A' | 'B' | 'C';
  actionText: string;
  gameState: {
    round: number;
    score: number;
    streak: number;
    weakMovesInRow: number;
    tier: DifficultyTier;
    railIntegrity: number;
    smartCount: number;
  };
  historyTitles: string[];
}

export interface GmTurnResponse {
  verdict: VerdictType;
  scoreDelta: number;
  integrityDelta: number;
  consequence: string;
  cyberTakeaway: string;
  isMajorBlunder: boolean;
  nextState: {
    round: number;
    score: number;
    streak: number;
    weakMovesInRow: number;
    tier: DifficultyTier;
    railIntegrity: number;
    smartCount: number;
    tierChanged?: {
      from: DifficultyTier;
      to: DifficultyTier;
      reason: 'promoted' | 'demoted';
    };
  };
  debriefBadge: DebriefBadge | null;
  nextScenario: Scenario;
}

export const TIER_NAMES: Record<DifficultyTier, string> = {
  1: 'Cadet',
  2: 'SDF Officer',
  3: 'Platoon Commander',
};

export const EXPERTISE_CONFIG: Record<
  ExpertiseLevel,
  {
    label: string;
    startingTier: DifficultyTier;
    description: string;
  }
> = {
  beginner: {
    label: 'Beginner',
    startingTier: 1,
    description: 'Guided fundamentals: phishing, password hygiene, and clear forensic clues.',
  },
  intermediate: {
    label: 'Intermediate',
    startingTier: 1,
    description: 'Standard SDF operations: log triage, beacon spoofing, and network isolation.',
  },
  advanced: {
    label: 'Advanced',
    startingTier: 2,
    description: 'Tactical defense: lateral movement, noisy telemetry, and strict containment.',
  },
  expert: {
    label: 'Cyber Expert',
    startingTier: 3,
    description: 'APT & OT/ICS warfare: decoy intrusions, raw forensics, no analyst hints.',
  },
};
