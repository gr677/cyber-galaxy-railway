import type { ExpertiseLevel, Scenario } from '../types/game';

export const INITIAL_SCENARIOS_BY_EXPERTISE: Record<ExpertiseLevel, Scenario> = {
  beginner: {
    round: 1,
    tier: 1,
    sector: 'Destiny Station · Departure Berth 01',
    targetTrain: 'Big One',
    affectedSubsystem: 'Comms',
    attackCategory: 'Phishing & Credential Exposure',
    title: 'The Ghost Dispatch from Platform Zero',
    briefing:
      'Minutes before the Big One departs on the Sirius Platoon patrol, an urgent subspace message flashes on the bridge terminal. It claims Commander Bulge ordered an immediate password and coupling-key reset through an external web link before entering the Dark Matter Belt.',
    clues: [
      {
        id: 'clue-beg-1',
        label: 'Sender & Reply Address',
        kind: 'header',
        value: 'Display Name: Commander Bulge | Actual Return-Path: <relay99@sdf-destiny-auth.void-net.org>',
        analysisHint:
          'Attackers often fake a familiar display name while sending from an external look-alike domain like void-net.org.',
      },
      {
        id: 'clue-beg-2',
        label: 'Email Security Check',
        kind: 'log',
        value: 'SPF=FAIL | DKIM=NONE | Subspace-Signature=MISSING',
        analysisHint:
          'When SPF and DKIM both fail, the message did not originate from Destiny Station’s authorized servers.',
      },
      {
        id: 'clue-beg-3',
        label: 'Requested Login Link',
        kind: 'ip',
        value: 'https://sdf-destiny-auth.void-net.org/coupling-key-sync',
        analysisHint:
          'Never enter credentials into an unverified external URL—especially under urgent deadline pressure.',
      },
    ],
    choices: [
      {
        id: 'A',
        title: 'Quarantine Message & Verify by Radio',
        summary:
          'Block the void-net.org domain, save the message for investigation, and call Destiny Station Command directly over encrypted voice radio to confirm.',
      },
      {
        id: 'B',
        title: 'Enter Backup Keys to Keep Schedule',
        summary:
          'Type temporary coupling credentials into the link so the Big One departs on time, and plan to change the password later.',
      },
      {
        id: 'C',
        title: 'Forward the Link to Other Trains',
        summary:
          'Send the message with the clickable link to Iron Berger and Vega Express asking if their crews recognize it.',
      },
    ],
  },
  intermediate: {
    round: 1,
    tier: 1,
    sector: 'Vega Outer Relay · Beacon Buoy 14',
    targetTrain: 'Iron Berger',
    affectedSubsystem: 'Navigation',
    attackCategory: 'Exposed Maintenance Token & Spoofed Relay',
    title: 'Unsigned Switch Telemetry on Beacon 14',
    briefing:
      'As the Iron Berger escorts a fuel convoy past Vega Outer Relay, Beacon Buoy 14 begins broadcasting a sudden track-diversion order toward an unscheduled asteroid siding. Reviewing recent bridge commits shows a technician accidentally left a debug API token inside an onboard telemetry script.',
    clues: [
      {
        id: 'clue-int-1',
        label: 'Switch Beacon Frame',
        kind: 'header',
        value: 'BEACON-14-CMD: REROUTE_SPUR_9 | Auth: Bearer sdf_debug_7719a (plaintext) | Sig: UNVERIFIED',
        analysisHint:
          'A plaintext static debug token in a navigation command without cryptographic signing indicates token abuse.',
      },
      {
        id: 'clue-int-2',
        label: 'Relay Access Log',
        kind: 'log',
        value: '2199-12-01T11:28:40Z src=185.220.101.44 dst=10.42.0.14 action=POST /api/v1/switch-override status=200',
        analysisHint:
          'Check whether an external public IP should ever be able to reach internal switch-override endpoints.',
      },
      {
        id: 'clue-int-3',
        label: 'Ephemeris Cross-Check',
        kind: 'timestamp',
        value: 'Destiny Central Table: Track 09 DECOMMISSIONED (Hazard: Micrometeorite Drift)',
        analysisHint:
          'Compare navigation overrides against Destiny Station’s authoritative ephemeris before altering course.',
      },
    ],
    choices: [
      {
        id: 'A',
        title: 'Hold Course, Revoke Token & Block External Ingress',
        summary:
          'Reject the unverified diversion, revoke sdf_debug_7719a, restrict /switch-override to internal mTLS mesh IPs, and confirm route with Destiny Station.',
      },
      {
        id: 'B',
        title: 'Acknowledge Reroute & Inspect Spur 9 Visually',
        summary:
          'Accept Beacon 14’s command to avoid delaying the convoy while keeping Iron Berger’s forward searchlights on high.',
      },
      {
        id: 'C',
        title: 'Disable Beacon Logging to Clear Bridge Alerts',
        summary:
          'Silence the Beacon 14 warning feed on Iron Berger’s navigation console so the crew can navigate manually.',
      },
    ],
  },
  advanced: {
    round: 1,
    tier: 2,
    sector: 'Sirius Corridor · Milepost 440',
    targetTrain: 'Big One',
    affectedSubsystem: 'Coupling',
    attackCategory: 'Lateral Movement & Noisy Sensor Flood',
    title: 'East-West Pivot Through Car 4 Diagnostics',
    briefing:
      'Halfway through the Sirius Corridor, 400 benign environmental-sensor alerts erupt across Car 4 (Passenger Lounge) while an anomalous service session attempts to reach the Locomotive Coupling Bus. Space raiders appear to be masking lateral movement behind telemetry noise.',
    clues: [
      {
        id: 'clue-adv-1',
        label: 'Cross-Car Firewall Audit',
        kind: 'log',
        value: '10.14.4.88 (car4-kiosk-gw) -> 10.14.0.12 (loco-coupling-plc:502) proto=MODBUS-TCP flags=SYN_ACK [svc=maint_sync]',
        analysisHint:
          'A passenger-car kiosk gateway initiating Modbus/TCP traffic to a locomotive PLC indicates lateral movement across zones.',
      },
      {
        id: 'clue-adv-2',
        label: 'Authentication Anomaly',
        kind: 'header',
        value: 'sshd[8821]: Accepted publickey for maint_sync from 10.14.4.88 port 51922 (key_fp=SHA256:9xK...unlisted)',
        analysisHint:
          'Unlisted SSH keys authenticating from non-admin VLANs are strong indicators of persistence.',
      },
      {
        id: 'clue-adv-3',
        label: 'Sensor Storm Burst',
        kind: 'timestamp',
        value: '11:29:00Z..11:31:15Z | 412x WARN cabin_temp_jitter (Car 4) from 10.14.4.88',
        analysisHint:
          'Alert floods originating from the exact same host as the PLC probe suggest intentional alert fatigue.',
      },
      {
        id: 'clue-adv-4',
        label: 'Coupling Bus State',
        kind: 'ip',
        value: 'loco-coupling-plc (10.14.0.12) | Holding Register 0x004A write-queued | Safety Interlock: ARMED',
        analysisHint:
          'A queued Modbus write to a coupling register could uncouple cars mid-transit if executed.',
      },
    ],
    choices: [
      {
        id: 'A',
        title: 'Quarantine Car 4 VLAN & Sever Modbus Egress',
        summary:
          'Block 10.14.4.88 at the inter-car firewall, drop queued writes on 10.14.0.12, revoke maint_sync keys, and inspect Car 4 kiosk for compromise.',
      },
      {
        id: 'B',
        title: 'Reboot Car 4 Environmental Sensors Only',
        summary:
          'Clear the 412 temperature alerts by restarting the Car 4 sensor daemon while leaving inter-car routing untouched.',
      },
      {
        id: 'C',
        title: 'Switch Coupling PLC to Permissive Fail-Open Mode',
        summary:
          'Temporarily disable the Safety Interlock so valid station commands aren’t blocked by the noisy sensor storm.',
      },
    ],
  },
  expert: {
    round: 1,
    tier: 3,
    sector: 'Destiny Station · Central Switchyard & Track 1',
    targetTrain: 'Destiny Station',
    affectedSubsystem: 'Life Support',
    attackCategory: 'Multi-Stage APT & OT/ICS Decoy Sabotage',
    title: 'Operation Eclipse: The Switchyard Ghost',
    briefing:
      'An Alfort-grade persistent threat triggers a loud thruster-telemetry fault on Vega Express while simultaneously pushing an unsigned bootloader patch to Destiny Station’s Life-Support & Switchyard Controller. Disabling the controller’s safety interlocks would keep Big One and Iron Berger on express schedule—at the cost of unverified firmware running alongside station O2 scrubbers.',
    clues: [
      {
        id: 'clue-exp-1',
        label: 'Golden-Ticket Kerberos / Subspace Token',
        kind: 'header',
        value: 'TGS-REQ svc=ics/destiny-switchyard01 | client=backup_svc$ | PAC_PRIV_SVR_CHECKSUM=INVALID | lifetime=10y',
        analysisHint:
          '10-year ticket lifetime with invalid server checksum indicates a forged Golden Ticket targeting the switchyard.',
      },
      {
        id: 'clue-exp-2',
        label: 'ICS Firmware Staging Log',
        kind: 'log',
        value: 'ota-updater: staged image=swyard_ctrl_v4.2_mod.bin sha256=e3b0c44... (MISMATCH vs offline golden manifest 9f86d08...)',
        analysisHint:
          'Hash mismatch against the offline golden manifest confirms a malicious firmware implant.',
      },
      {
        id: 'clue-exp-3',
        label: 'Decoy Telemetry Burst',
        kind: 'ip',
        value: '203.0.113.77 -> vega-express-ext (UDP/9001): 1,800/s spoofed hull-stress frames (zero impact on inertial bus)',
        analysisHint:
          'High-volume external UDP noise with zero inertial bus impact is a classic diversion from the ICS implant.',
      },
      {
        id: 'clue-exp-4',
        label: 'O2 Scrubber PLC Watchdog',
        kind: 'timestamp',
        value: '11:30:58Z | Automatic Reboot Armed in 90s unless ABORT_OTA + MANUAL_FAILSAFE engaged',
        analysisHint:
          'Allowing the reboot applies the trojanized firmware to life-support and switchyard controllers.',
      },
    ],
    choices: [
      {
        id: 'A',
        title: 'Abort OTA, Fail-Safe to Manual O2 & Rotate KRBTGT',
        summary:
          'Halt the staged bootloader reboot, shift station life-support to isolated manual PLC failsafe (delaying departures 12m), rotate KRBTGT keys twice, and restore from offline golden firmware.',
      },
      {
        id: 'B',
        title: 'Prioritize Vega Express & Defer Switchyard Reboot',
        summary:
          'Dedicate full SOC attention to blocking UDP/9001 on Vega Express while letting Destiny Station’s automated OTA finish so trains depart on schedule.',
      },
      {
        id: 'C',
        title: 'Bypass Manifest Check & Patch Live Memory',
        summary:
          'Suppress the SHA-256 mismatch warning and reboot the switchyard controller immediately to clear the watchdog timer without delaying Big One.',
      },
    ],
  },
};

export const INITIAL_ROUND_ONE_SCENARIO = INITIAL_SCENARIOS_BY_EXPERTISE.beginner;
