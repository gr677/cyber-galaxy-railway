import type { DifficultyTier } from '../types/game';

export interface ManualSection {
  tier: DifficultyTier;
  rankTitle: string;
  focus: string;
  tactics: Array<{
    concept: string;
    threatPattern: string;
    defenseProtocol: string;
  }>;
}

export const SDF_FIELD_MANUAL: ManualSection[] = [
  {
    tier: 1,
    rankTitle: 'Tier 1 · Cadet Perimeter Watch',
    focus: 'Phishing transmissions, look-alike domains, and exposed train-control credentials.',
    tactics: [
      {
        concept: 'Subspace Sender Verification (SPF, DKIM, DMARC)',
        threatPattern:
          'Space pirates spoof Destiny Station brass using look-alike Return-Path domains (e.g., sdf-destiny.void-net.org) during high-pressure departure windows.',
        defenseProtocol:
          'Always inspect Return-Path and DKIM alignment. Never click credential-sync links; verify urgent command overrides out-of-band via encrypted voice or hardware-signed channels.',
      },
      {
        concept: 'Credential & Token Hygiene',
        threatPattern:
          'Hardcoded maintenance tokens, shared bridge passwords, or plaintext rail-coupling keys stored in shipboard logs.',
        defenseProtocol:
          'Revoke exposed secrets immediately, issue scoped short-lived tokens, and enforce hardware MFA before re-establishing locomotive telemetry links.',
      },
      {
        concept: 'Safe Containment Before Broadcast',
        threatPattern:
          'Forwarding live phishing payloads fleet-wide accidentally exposes other train crews (like Iron Berger) to the malicious link.',
        defenseProtocol:
          'Quarantine the original artifact first, defang URLs (hxxps://), and distribute indicators of compromise (IOCs) rather than clickable messages.',
      },
    ],
  },
  {
    tier: 2,
    rankTitle: 'Tier 2 · SDF Officer Tactical Defense',
    focus: 'Spoofed beacon signals, lateral movement across rail-car subsystems, and noisy sensor logs.',
    tactics: [
      {
        concept: 'Network Segmentation Across Rail Cars',
        threatPattern:
          'An attacker compromises passenger infotainment or cargo manifests in Car 4 and pivots laterally toward Locomotive Propulsion or Coupling Bus.',
        defenseProtocol:
          'Isolate the compromised car VLAN/bus immediately, sever cross-zone east-west traffic, and audit service accounts for unauthorized privilege escalation.',
      },
      {
        concept: 'Signal Correlation in Noisy Telemetry',
        threatPattern:
          'Hundreds of benign sensor warnings flood the Destiny console to mask a single rogue beacon injection or unauthorized SSH/RPC session.',
        defenseProtocol:
          'Filter by anomalous source IPs, impossible travel timestamps, and unsigned beacon sequence numbers rather than shutting off logging.',
      },
      {
        concept: 'Zero-Trust Beacon Authentication',
        threatPattern:
          'Ghost switch-track beacons broadcast forged coordinates to lure trains onto decommissioned spurs.',
        defenseProtocol:
          'Cross-check beacon cryptographic signatures against Destiny Station ephemeris tables and inertial navigation before altering course.',
      },
    ],
  },
  {
    tier: 3,
    rankTitle: 'Tier 3 · Platoon Commander Incident Command',
    focus: 'Multi-stage Alfort-style cyber-sabotage, false anomalies hiding real intrusions, and life-support vs. schedule trade-offs.',
    tactics: [
      {
        concept: 'Decoy Alerts & Multi-Stage Intrusion Hunting',
        threatPattern:
          'Visible telemetry glitches on the Big One’s exterior lights draw defenders’ attention while a silent firmware implant targets Destiny Station’s central switchyard.',
        defenseProtocol:
          'Assign triage carefully: contain the noisy decoy without abandoning root-cause hunting across upstream identity providers and switchyard controllers.',
      },
      {
        concept: 'Safety-First Incident Prioritization (OT/ICS)',
        threatPattern:
          'Adversaries threaten cabin life-support scrubbers or gravitational stabilizers unless automated fail-safes are disabled to maintain express schedules.',
        defenseProtocol:
          'Human and passenger life-support always supersedes timetable adherence. Fail safe into manual/mechanical isolation, stabilize atmosphere, and only restore automation from verified golden images.',
      },
      {
        concept: 'Atomic Recovery & Persistence Eradication',
        threatPattern:
          'Simply rebooting a locomotive computer leaves scheduled persistence tasks or rogue bootloader keys intact.',
        defenseProtocol:
          'Rotate fleet-wide signing keys, verify firmware cryptographic hashes against offline golden manifests, and stage controlled failback.',
      },
    ],
  },
];
