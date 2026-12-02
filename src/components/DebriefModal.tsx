import { useState } from 'react';
import { Award, ShieldCheck } from 'lucide-react';
import type { DebriefBadge, DifficultyTier } from '../types/game';
import { TIER_NAMES } from '../types/game';

interface DebriefModalProps {
  badge: DebriefBadge;
  currentTier: DifficultyTier;
  onContinue: () => void;
}

export default function DebriefModal({ badge, currentTier, onContinue }: DebriefModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="debrief-title"
    >
      <div className="w-full max-w-lg border border-slate-700 bg-[#0D1320] rounded-lg overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-mono text-amber-400">
            <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Mission Debrief · Round {badge.roundReached}</span>
          </div>
          <span className="text-xs font-mono text-slate-400">{badge.rankCode}</span>
        </div>

        <div className="p-6">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="w-28 h-28 shrink-0 rounded-lg border border-slate-700 bg-[#07090E] overflow-hidden flex items-center justify-center">
              {!imgFailed ? (
                <img
                  src="/src/assets/images/badge_sirius_shield_1796153591409.jpg"
                  alt="Sirius Platoon Rank Emblem"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ShieldCheck className="w-12 h-12 text-sky-400" aria-hidden="true" />
              )}
            </div>

            <div className="text-center sm:text-left">
              <p className="text-xs text-slate-400">Rank Commendation Awarded</p>
              <h2
                id="debrief-title"
                className="mt-1 font-display text-2xl font-bold text-slate-50 leading-tight"
              >
                {badge.title}
              </h2>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">{badge.summary}</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-b border-slate-800 py-4">
            <div>
              <div className="text-xs text-slate-400">Score</div>
              <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-slate-100">
                {badge.scoreAtDebrief}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Accuracy</div>
              <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-sky-400">
                {badge.accuracyRate}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Clearance</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-amber-300 truncate">
                {TIER_NAMES[currentTier]}
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={onContinue}
              className="px-5 py-2.5 rounded-md bg-sky-600 hover:bg-sky-500 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              Continue Patrol
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
