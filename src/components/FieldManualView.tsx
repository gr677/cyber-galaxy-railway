import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { SDF_FIELD_MANUAL } from '../data/fieldManual';
import type { DifficultyTier } from '../types/game';

interface FieldManualViewProps {
  currentTier: DifficultyTier;
}

export default function FieldManualView({ currentTier }: FieldManualViewProps) {
  const [activeTier, setActiveTier] = useState<DifficultyTier>(currentTier);

  const section = SDF_FIELD_MANUAL.find((s) => s.tier === activeTier) ?? SDF_FIELD_MANUAL[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-sky-400">
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>SDF Cyber Defense Curriculum</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-50">
            Incident Response Field Manual
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Real-world defensive protocols adapted for Space Defense Force bridge officers.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0D1320] border border-slate-800 rounded-lg self-start">
          {([1, 2, 3] as DifficultyTier[]).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setActiveTier(tier)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTier === tier
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              Tier {tier}
            </button>
          ))}
        </div>
      </div>

      <div className="border border-slate-800 bg-[#0D1320] rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800">
          <h3 className="font-display text-xl font-bold text-slate-100">{section.rankTitle}</h3>
          <span className="text-xs font-mono text-slate-400">
            {currentTier === activeTier ? 'Current Clearance Level' : 'Reference Doctrine'}
          </span>
        </div>
        <p className="mt-3 text-sm text-slate-300">{section.focus}</p>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          {section.tactics.map((tactic) => (
            <div
              key={tactic.concept}
              className="border border-slate-800 bg-[#07090E] rounded-lg p-4 space-y-3"
            >
              <h4 className="font-display text-base font-semibold text-sky-300">
                {tactic.concept}
              </h4>
              <div>
                <div className="text-xs font-medium text-amber-400">Threat Pattern</div>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">{tactic.threatPattern}</p>
              </div>
              <div className="pt-2 border-t border-slate-800/80">
                <div className="text-xs font-medium text-emerald-400">Defense Protocol</div>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  {tactic.defenseProtocol}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
