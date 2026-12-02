import { useState } from 'react';
import { Flag, HelpCircle, Terminal } from 'lucide-react';
import type { ExpertiseLevel, ScenarioClue } from '../types/game';

interface ClueInspectorProps {
  clues: ScenarioClue[];
  flaggedIds: string[];
  expertise: ExpertiseLevel;
  onToggleFlag: (clueId: string) => void;
}

const KIND_LABELS: Record<ScenarioClue['kind'], string> = {
  header: 'Header',
  ip: 'Endpoint / IP',
  log: 'System Log',
  timestamp: 'Timestamp',
};

export default function ClueInspector({
  clues,
  flaggedIds,
  expertise,
  onToggleFlag,
}: ClueInspectorProps) {
  const [expandedHints, setExpandedHints] = useState<Record<string, boolean>>({});
  const isBeginner = expertise === 'beginner';
  const isExpert = expertise === 'expert';

  const toggleHint = (id: string) => {
    setExpandedHints((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section className="border border-slate-800 bg-[#0D1320] rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
          <h2 className="font-display text-sm font-semibold tracking-wide text-slate-100">
            Forensic Telemetry & Clues
          </h2>
        </div>
        <span className="font-mono text-xs tabular-nums text-slate-400">
          {isExpert ? 'Blind Triage' : `${flaggedIds.length}/${clues.length} flagged`}
        </span>
      </div>

      <div className="divide-y divide-slate-800/80">
        {clues.map((clue) => {
          const isFlagged = flaggedIds.includes(clue.id);
          const showHint = !isExpert && (isBeginner || Boolean(expandedHints[clue.id]));

          return (
            <div
              key={clue.id}
              className={`p-3.5 transition-colors ${
                isFlagged ? 'bg-amber-950/20' : 'bg-transparent'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs text-slate-400 flex items-center gap-1.5 min-w-0">
                  <span className="font-medium text-slate-200 truncate">{clue.label}</span>
                  <span aria-hidden="true">·</span>
                  <span className="shrink-0">{KIND_LABELS[clue.kind]}</span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!isExpert && !isBeginner && (
                    <button
                      type="button"
                      onClick={() => toggleHint(clue.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-300 hover:text-sky-300 border border-slate-700/80 rounded transition-colors whitespace-nowrap shrink-0"
                    >
                      <HelpCircle className="w-3 h-3" aria-hidden="true" />
                      {showHint ? 'Hide Hint' : 'Hint'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onToggleFlag(clue.id)}
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                      isFlagged
                        ? 'bg-amber-500/20 border-amber-500/60 text-amber-300'
                        : 'border-slate-700/80 text-slate-300 hover:border-slate-600 hover:text-slate-100'
                    }`}
                  >
                    <Flag className="w-3 h-3" aria-hidden="true" />
                    {isFlagged ? 'Flagged' : 'Flag'}
                  </button>
                </div>
              </div>

              <pre className="mt-2 p-2.5 rounded bg-[#07090E] border border-slate-800/90 font-mono text-xs text-sky-200 whitespace-pre-wrap break-all leading-relaxed">
                {clue.value}
              </pre>

              {showHint && (
                <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                  Analyst note: {clue.analysisHint}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
