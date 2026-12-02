import { useState } from 'react';
import { Train, ShieldAlert, CheckCircle2 } from 'lucide-react';
import type { SubsystemName, TargetUnit } from '../types/game';

interface TrainTelemetryViewProps {
  railIntegrity: number;
  targetTrain: TargetUnit;
  affectedSubsystem: SubsystemName;
  selectedUnit: TargetUnit;
  onSelectUnit: (unit: TargetUnit) => void;
}

const FLEET_DATA: Array<{
  name: TargetUnit;
  code: string;
  route: string;
  captain: string;
  image: string;
  description: string;
}> = [
  {
    name: 'Big One',
    code: 'SDF-001 · Sirius Platoon',
    route: 'Destiny Station -> Andromeda Sector 9',
    captain: 'Wataru Yuuki / Capt. Bulge Command',
    image: '/src/assets/images/hero_galaxy_train_1796153591357.jpg',
    description:
      'Flagship armored combat-rescue locomotive of the Sirius Platoon, equipped with twin wave-cannon defense buses and encrypted subspace telemetry.',
  },
  {
    name: 'Destiny Station',
    code: 'HUB-00 · Central Rail Nexus',
    route: 'Orbital Core · All Interstellar Corridors',
    captain: 'SDF Central Traffic & Cyber Command',
    image: '/src/assets/images/station_destiny_command_1796153591632.jpg',
    description:
      'The ring-shaped heart of the Galaxy Railways network, coordinating switchyard routing, cryptographic beacon ephemeris, and emergency quarantine.',
  },
  {
    name: 'Iron Berger',
    code: 'SDF-042 · Spica Heavy Guard',
    route: 'Vega Relay -> Outer Frontier Belt',
    captain: 'Spica Platoon Armored Escort',
    image: '/src/assets/images/hero_galaxy_train_1796153591357.jpg',
    description:
      'Heavy-armored tactical escort train safeguarding cargo convoys against Alfort raiders and rogue signal hijackings.',
  },
  {
    name: 'Vega Express',
    code: 'EXP-019 · Civilian Liner',
    route: 'Destiny Station -> Vega Terminal',
    captain: 'Galaxy Railways Passenger Division',
    image: '/src/assets/images/station_destiny_command_1796153591632.jpg',
    description:
      'High-speed passenger express relying on Destiny Station switch-track verification and segmented cabin life-support networks.',
  },
];

const SUBSYSTEMS: SubsystemName[] = ['Comms', 'Navigation', 'Coupling', 'Life Support'];

export default function TrainTelemetryView({
  railIntegrity,
  targetTrain,
  affectedSubsystem,
  selectedUnit,
  onSelectUnit,
}: TrainTelemetryViewProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-50">
            Fleet Telemetry & Rail Schedule
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Real-time subsystem health across active SDF locomotives and Destiny Station switchyards.
          </p>
        </div>
        <div className="font-mono text-sm tabular-nums text-slate-300">
          Network Integrity: <span className={railIntegrity >= 70 ? 'text-emerald-400' : railIntegrity >= 40 ? 'text-amber-400' : 'text-rose-400'}>{railIntegrity}%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {FLEET_DATA.map((unit) => {
          const isTargeted = unit.name === targetTrain;
          const isSelected = unit.name === selectedUnit;
          const imgError = Boolean(failedImages[unit.name]);

          const scheduleLabel = isTargeted
            ? 'Alert Hold · Active Incident'
            : railIntegrity < 50
              ? 'Delayed 6m · Rerouting'
              : 'On Schedule';

          return (
            <article
              key={unit.name}
              onClick={() => onSelectUnit(unit.name)}
              className={`border rounded-lg overflow-hidden bg-[#0D1320] transition-colors cursor-pointer ${
                isSelected ? 'border-sky-500/80' : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="relative h-44 bg-[#07090E] overflow-hidden">
                {!imgError ? (
                  <img
                    src={unit.image}
                    alt={`${unit.name} space railway unit`}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedImages((prev) => ({ ...prev, [unit.name]: true }))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-slate-900">
                    <Train className="w-10 h-10 text-slate-600" aria-hidden="true" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D1320] via-[#0D1320]/45 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs text-sky-300">{unit.code}</p>
                    <h3 className="font-display text-xl font-bold text-white">{unit.name}</h3>
                  </div>
                  <span
                    className={`font-mono text-xs inline-flex items-center gap-1.5 ${
                      isTargeted ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    {isTargeted ? (
                      <>
                        <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                        {scheduleLabel}
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {scheduleLabel}
                      </>
                    )}
                  </span>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
                  <span>{unit.route}</span>
                  <span aria-hidden="true">·</span>
                  <span>{unit.captain}</span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{unit.description}</p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-800/80">
                  {SUBSYSTEMS.map((sub) => {
                    const compromised = isTargeted && sub === affectedSubsystem;
                    const pct = compromised
                      ? Math.max(35, railIntegrity - 18)
                      : Math.min(100, Math.max(72, railIntegrity));

                    return (
                      <div key={sub}>
                        <div className="text-[11px] text-slate-400 truncate">{sub}</div>
                        <div
                          className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                            compromised ? 'text-amber-400' : 'text-slate-100'
                          }`}
                        >
                          {pct}% {compromised ? '· Alert' : ''}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
