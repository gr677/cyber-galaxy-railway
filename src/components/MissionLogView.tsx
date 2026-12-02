import { CheckCircle2, AlertTriangle, XOctagon, History } from 'lucide-react';
import type { TurnOutcome, VerdictType } from '../types/game';

interface MissionLogViewProps {
  log: TurnOutcome[];
}

const VERDICT_META: Record<
  VerdictType,
  { label: string; colorClass: string; Icon: typeof CheckCircle2 }
> = {
  SMART: { label: 'Smart Response', colorClass: 'text-emerald-400', Icon: CheckCircle2 },
  RISKY: { label: 'Risky Play', colorClass: 'text-amber-400', Icon: AlertTriangle },
  BLUNDER: { label: 'Blunder', colorClass: 'text-rose-400', Icon: XOctagon },
};

export default function MissionLogView({ log }: MissionLogViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-sky-400">
            <History className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>After-Action Chronology</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-50">
            Destiny Station Mission Log
          </h2>
        </div>
        <span className="font-mono text-xs tabular-nums text-slate-400">
          {log.length} {log.length === 1 ? 'entry' : 'entries'} recorded
        </span>
      </div>

      {log.length === 0 ? (
        <div className="border border-slate-800 bg-[#0D1320] rounded-lg p-10 text-center">
          <p className="text-sm text-slate-300">
            No incident responses recorded yet. Complete Round 1 in the Incident Console to log your first action.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {[...log].reverse().map((entry) => {
            const meta = VERDICT_META[entry.verdict];
            const Icon = meta.Icon;

            return (
              <article
                key={entry.round}
                className="border border-slate-800 bg-[#0D1320] rounded-lg p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-semibold tabular-nums text-slate-300">
                      Round {String(entry.round).padStart(2, '0')}
                    </span>
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${meta.colorClass}`}>
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {meta.label}
                    </span>
                  </div>

                  <div className="font-mono text-xs tabular-nums text-slate-300 flex items-center gap-3">
                    <span>
                      Score: {entry.scoreDelta >= 0 ? `+${entry.scoreDelta}` : entry.scoreDelta}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Integrity: {entry.integrityDelta >= 0 ? `+${entry.integrityDelta}%` : `${entry.integrityDelta}%`}
                    </span>
                  </div>
                </div>

                <div className="text-sm font-medium text-slate-100">
                  Action taken: {entry.actionLabel}
                </div>

                <p className="text-sm text-slate-300 leading-relaxed">{entry.consequence}</p>

                <div className="pt-2 border-t border-slate-800/80 text-xs text-slate-400">
                  <span className="font-semibold text-sky-300">Defense Principle:</span>{' '}
                  {entry.cyberTakeaway}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
