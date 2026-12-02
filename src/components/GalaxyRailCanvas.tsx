import { useEffect, useRef } from 'react';
import type { SubsystemName, TargetUnit, VerdictType } from '../types/game';

interface GalaxyRailCanvasProps {
  targetTrain: TargetUnit;
  affectedSubsystem: SubsystemName;
  railIntegrity: number;
  lastVerdict: VerdictType | null;
  selectedUnit: TargetUnit;
  onSelectUnit: (unit: TargetUnit) => void;
}

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speed: number;
}

const UNITS: Array<{ name: TargetUnit; code: string; baseProgress: number; laneOffset: number }> = [
  { name: 'Destiny Station', code: 'HUB-00', baseProgress: 0.14, laneOffset: 0 },
  { name: 'Big One', code: 'SDF-001', baseProgress: 0.44, laneOffset: -18 },
  { name: 'Iron Berger', code: 'SDF-042', baseProgress: 0.72, laneOffset: 18 },
  { name: 'Vega Express', code: 'EXP-019', baseProgress: 0.88, laneOffset: -18 },
];

export default function GalaxyRailCanvas({
  targetTrain,
  affectedSubsystem,
  railIntegrity,
  lastVerdict,
  selectedUnit,
  onSelectUnit,
}: GalaxyRailCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const starsRef = useRef<Star[]>([]);
  const unitPositionsRef = useRef<Array<{ name: TargetUnit; x: number; y: number }>>([]);

  useEffect(() => {
    if (starsRef.current.length === 0) {
      starsRef.current = Array.from({ length: 65 }, (_, i) => ({
        x: ((i * 73) % 100) / 100,
        y: ((i * 41) % 100) / 100,
        r: (i % 3 === 0 ? 1.5 : 0.9),
        alpha: 0.25 + ((i * 19) % 60) / 100,
        speed: 0.00015 + ((i % 5) * 0.00005),
      }));
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let startTime = performance.now();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const render = (now: number) => {
      const elapsed = prefersReducedMotion ? 0 : (now - startTime) / 1000;
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Deep space background
      ctx.fillStyle = '#070A12';
      ctx.fillRect(0, 0, width, height);

      // Subtle coordinate grid
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < width; gx += 60) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = 30; gy < height; gy += 50) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // Drifting stars
      starsRef.current.forEach((star) => {
        const sx = ((star.x + elapsed * star.speed * 8) % 1) * width;
        const sy = star.y * height;
        ctx.fillStyle = `rgba(186, 230, 253, ${star.alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Galaxy Railway double-track corridor curve
      const startX = 28;
      const endX = width - 24;
      const midY = height * 0.54;

      const trackY = (t: number, offset = 0) =>
        midY + Math.sin(t * Math.PI * 1.4 - 0.3) * 24 + offset;

      // Upper & lower energy rail tracks
      [-18, 18].forEach((laneOffset) => {
        ctx.strokeStyle =
          railIntegrity < 45 ? 'rgba(244, 63, 94, 0.38)' : 'rgba(56, 189, 248, 0.32)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const t = i / 40;
          const x = startX + t * (endX - startX);
          const y = trackY(t, laneOffset);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Moving rail energy pulse
        if (!prefersReducedMotion) {
          const pulseT = (elapsed * 0.22 + (laneOffset > 0 ? 0.5 : 0)) % 1;
          const px = startX + pulseT * (endX - startX);
          const py = trackY(pulseT, laneOffset);
          ctx.fillStyle = 'rgba(125, 211, 252, 0.75)';
          ctx.beginPath();
          ctx.arc(px, py, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Compute & draw Destiny Station + trains
      const positions: Array<{ name: TargetUnit; x: number; y: number }> = [];

      UNITS.forEach((unit, idx) => {
        const isStation = unit.name === 'Destiny Station';
        const drift = isStation || prefersReducedMotion ? 0 : Math.sin(elapsed * 0.35 + idx) * 0.025;
        const t = Math.max(0.08, Math.min(0.92, unit.baseProgress + drift));
        const x = startX + t * (endX - startX);
        const y = isStation ? midY : trackY(t, unit.laneOffset);
        positions.push({ name: unit.name, x, y });

        const isThreatTarget = unit.name === targetTrain;
        const isSelected = unit.name === selectedUnit;

        // Threat radar ring on targeted unit
        if (isThreatTarget) {
          const pulseRadius = 17 + (prefersReducedMotion ? 0 : Math.sin(elapsed * 4) * 3.5);
          ctx.strokeStyle =
            lastVerdict === 'SMART' ? 'rgba(16, 185, 129, 0.75)' : 'rgba(245, 158, 11, 0.85)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, pulseRadius, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Selection bracket
        if (isSelected) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x - 14, y - 14, 28, 28);
        }

        if (isStation) {
          // Orbital ring station icon
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(x, y, 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = isThreatTarget ? '#F59E0B' : '#38BDF8';
          ctx.beginPath();
          ctx.arc(x, y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Armored locomotive block + headlight beam
          const grad = ctx.createLinearGradient(x + 8, y, x + 36, y);
          grad.addColorStop(0, 'rgba(251, 191, 36, 0.42)');
          grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(x + 8, y - 2);
          ctx.lineTo(x + 36, y - 7);
          ctx.lineTo(x + 36, y + 7);
          ctx.lineTo(x + 8, y + 2);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = isThreatTarget ? '#F59E0B' : '#E2E8F0';
          ctx.fillRect(x - 10, y - 4, 18, 8);
          ctx.fillStyle = '#2563EB';
          ctx.fillRect(x - 18, y - 3, 6, 6);
        }

        // Unit label
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isThreatTarget ? '#FCD34D' : '#CBD5E1';
        ctx.fillText(unit.code, x, y - 17);
      });

      unitPositionsRef.current = positions;
      ctx.restore();

      if (!prefersReducedMotion) {
        animId = requestAnimationFrame(render);
      }
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [targetTrain, railIntegrity, lastVerdict, selectedUnit]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    let closest: TargetUnit | null = null;
    let minDist = 34;
    for (const pos of unitPositionsRef.current) {
      const dist = Math.hypot(pos.x - cx, pos.y - cy);
      if (dist < minDist) {
        minDist = dist;
        closest = pos.name;
      }
    }
    if (closest) {
      onSelectUnit(closest);
    }
  };

  return (
    <section className="border border-slate-800 bg-[#0D1320] rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800">
        <div>
          <h2 className="font-display text-sm font-semibold tracking-wide text-slate-100">
            Star-Rail Tactical Corridor
          </h2>
          <p className="text-xs text-slate-400">
            Active alert: {targetTrain} · {affectedSubsystem} subsystem
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-amber-400">
          Target: {targetTrain}
        </span>
      </div>

      <div className="relative">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="w-full h-48 block cursor-crosshair"
          aria-label="Galaxy Railways tactical corridor map showing Destiny Station, Big One, Iron Berger, and Vega Express"
        />
      </div>

      <div className="grid grid-cols-4 border-t border-slate-800 divide-x divide-slate-800">
        {UNITS.map((u) => {
          const isTarget = u.name === targetTrain;
          const isSelected = u.name === selectedUnit;
          return (
            <button
              key={u.name}
              type="button"
              onClick={() => onSelectUnit(u.name)}
              className={`px-2.5 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                isSelected ? 'bg-slate-800/80' : 'hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[11px] font-semibold text-slate-200 truncate">
                  {u.name}
                </span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] tabular-nums text-slate-400">
                {isTarget ? (
                  <span className="text-amber-400">Alert · {affectedSubsystem}</span>
                ) : (
                  <span>Nominal</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
