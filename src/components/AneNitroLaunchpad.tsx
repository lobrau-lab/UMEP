import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Flame,
  Gauge,
  MemoryStick,
  RotateCcw,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import {
  ARCHITECTURE_PRESETS,
  type ArchitectureConfig,
} from '../engine/architecture';
import type { AnePalettizationBits } from '../engine/ane';
import {
  computeEjectoSeatoOutcome,
  evaluateNitroLaunch,
  type EjectoSeatoRecord,
  type NitroStageId,
  type NitroStageStatus,
} from '../engine/nitro';
import type { EngineeringSubject, JobLeaseRecord } from '../engine/contracts';

interface AneNitroLaunchpadProps {
  config: ArchitectureConfig;
  birthedSubject: EngineeringSubject | null;
  onSelectPreset: (preset: ArchitectureConfig) => void;
  onBirthModel: () => EngineeringSubject | null;
  onLaunchJob?: (job: JobLeaseRecord) => void;
}

type FlightPhase = 'idle' | 'boosting' | 'completed' | 'ejected';

const SAMPLE_BUTTONS: Array<{ key: keyof typeof ARCHITECTURE_PRESETS; label: string }> = [
  { key: 'gemma3-4b-ane', label: 'Gemma-3-4B ANE' },
  { key: 'gemma3-12b-bf16', label: 'Gemma-3-12B-IT' },
  { key: 'gpt-oss-20b-4bit', label: 'gpt-oss:20b 4-bit' },
  { key: 'deltanet-hybrid-3b', label: 'DeltaNet-Hybrid-3B' },
];

const STAGE_ORDER: NitroStageId[] = [
  'birth',
  'assemble',
  'design',
  'jump_river',
  'test_score',
  'memory',
];

function computeCraftPoint(
  t: number,
  verdict: 'LANDED_ON_BOAT' | 'ROUGH_DECK_LANDING' | 'RIVER_SPLASH' | 'EJECTED_SAFE'
): { x: number; y: number; angleDeg: number } {
  // Stage coordinates in viewBox 920 x 230:
  // Ramp: x 60 -> 280, y 168 -> 126
  // River span: x 280 -> 630, water line y = 178
  // Boat deck: x 645 -> 865, deck line y = 148
  const clamped = Math.max(0, Math.min(1, t));

  if (clamped <= 0.28) {
    // Accelerating up the M5 GPU Launch Ramp
    const u = clamped / 0.28;
    const x = 76 + u * 204; // 76 -> 280
    const y = 164 - u * 38; // 164 -> 126
    return { x, y, angleDeg: -11 - u * 7 };
  }

  // Airborne parabolic arc across the river
  const u = (clamped - 0.28) / 0.72; // 0..1
  if (verdict === 'RIVER_SPLASH') {
    const startX = 280;
    const endX = 485; // splashes in middle of river
    const x = startX + u * (endX - startX);
    const arcLift = Math.sin(u * Math.PI) * 44;
    const baseY = 126 + u * 54; // drops into water at y=180
    const y = baseY - arcLift;
    const angleDeg = -14 + u * 48;
    return { x, y, angleDeg };
  }

  const startX = 280;
  const endX = verdict === 'ROUGH_DECK_LANDING' ? 682 : 762; // clean center deck vs stern edge
  const peakLift = verdict === 'ROUGH_DECK_LANDING' ? 62 : 84;
  const x = startX + u * (endX - startX);
  const baseY = 126 + u * (142 - 126); // ends on boat deck y=142
  const y = baseY - Math.sin(u * Math.PI) * peakLift;
  const angleDeg = u < 0.88 ? -18 + u * 34 : (1 - (u - 0.88) / 0.12) * 12;
  return { x, y, angleDeg };
}

export const AneNitroLaunchpad: React.FC<AneNitroLaunchpadProps> = ({
  config,
  birthedSubject,
  onSelectPreset,
  onBirthModel,
  onLaunchJob,
}) => {
  const [palBits, setPalBits] = useState<AnePalettizationBits>(4);
  const [fp16Clamp, setFp16Clamp] = useState(true);
  const [staticBuckets, setStaticBuckets] = useState(true);
  const [mlStateKv, setMlStateKv] = useState(true);
  const [nitroTurbo, setNitroTurbo] = useState(true);

  const [flightPhase, setFlightPhase] = useState<FlightPhase>('idle');
  const [flightProgress, setFlightProgress] = useState(0);
  const [activeStageIdx, setActiveStageIdx] = useState(-1);
  const [ejectRecord, setEjectRecord] = useState<EjectoSeatoRecord | null>(null);
  const [ejectPoint, setEjectPoint] = useState<{ x: number; y: number } | null>(null);
  const [leaseLoggedNotice, setLeaseLoggedNotice] = useState<string | null>(null);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const report = useMemo(
    () =>
      evaluateNitroLaunch(
        {
          arch: config,
          palettizationBits: palBits,
          fp16RangeClamped: fp16Clamp,
          staticBucketsEnabled: staticBuckets,
          statefulMlStateKv: mlStateKv,
          nitroTurboBoost: nitroTurbo,
        },
        birthedSubject
      ),
    [config, palBits, fp16Clamp, staticBuckets, mlStateKv, nitroTurbo, birthedSubject]
  );

  // Stop any running animation if unmounted
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  // Reset flight when user switches to a different model config while idle/ejected
  const handleResetRamp = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setFlightPhase('idle');
    setFlightProgress(0);
    setActiveStageIdx(-1);
    setEjectRecord(null);
    setEjectPoint(null);
    setLeaseLoggedNotice(null);
  };

  const logNitroLease = (
    subject: EngineeringSubject | null,
    outcome: 'PROCESSING' | 'CANCELLED' | 'AWAITING_REVIEW'
  ) => {
    if (!onLaunchJob) return;
    const suffix = Math.floor(220 + Math.random() * 600);
    const fence = Math.floor(80 + Math.random() * 120);
    onLaunchJob({
      jobId: `job-${suffix}`,
      title:
        outcome === 'CANCELLED'
          ? `${config.name} · ANE Nitro Launch (Ejecto Seato Safe-Abort)`
          : `${config.name} · ANE Nitro Accelerator (${palBits}-bit LUT · ${report.memoryProfile.aneNitroTokSec} tok/s)`,
      domain: '01. Architecture Lab',
      method: `ANE Nitro (${palBits}-bit LUT + MLComputePlan)`,
      modelName: subject?.identity.name ?? config.name,
      trustTier: subject?.trustTier ?? 'extensions',
      nodeId: 'macos_m5_air',
      leaseId: `lease-0${fence}`,
      fencingToken: fence,
      outcome,
      currentStep: outcome === 'CANCELLED' ? Math.max(1, activeStageIdx + 1) : 6,
      totalSteps: 6,
      loss: report.landingVerdict === 'LANDED_ON_BOAT' ? 0.42 : 1.15,
      tokensPerSec: outcome === 'CANCELLED' ? 0 : report.memoryProfile.aneNitroTokSec,
      peakMemoryGb: report.memoryProfile.totalAneInferencePeakGb,
      telemetryFile: `runs/job-${suffix}/ane_nitro_launch.jsonl`,
      checkpointStatus: outcome === 'CANCELLED' ? 'none' : 'verified_staged',
    });
  };

  const handleNitroBoost = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    // Ensure model is birthed with its Owner's Hash if not yet generated
    let activeSubject = birthedSubject;
    if (!activeSubject && report.architectureValid) {
      activeSubject = onBirthModel();
    }

    setEjectRecord(null);
    setEjectPoint(null);
    setLeaseLoggedNotice(null);
    setFlightPhase('boosting');
    setFlightProgress(0);
    setActiveStageIdx(0);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setFlightProgress(1);
      setActiveStageIdx(STAGE_ORDER.length - 1);
      setFlightPhase('completed');
      logNitroLease(activeSubject, 'AWAITING_REVIEW');
      setLeaseLoggedNotice(
        `ANE Nitro launch logged to workspace ledger (${report.landingVerdict} · ${report.compositeScore}/100).`
      );
      return;
    }

    const durationMs = 1950;
    startTimeRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const p = Math.min(1, elapsed / durationMs);
      // Smooth ease-out-cubic ramp + flight progression
      const eased = 1 - Math.pow(1 - p, 2.2);
      setFlightProgress(eased);
      const stageIdx = Math.min(STAGE_ORDER.length - 1, Math.floor(p * STAGE_ORDER.length));
      setActiveStageIdx(stageIdx);

      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        setFlightPhase('completed');
        setActiveStageIdx(STAGE_ORDER.length - 1);
        logNitroLease(activeSubject, 'AWAITING_REVIEW');
        setLeaseLoggedNotice(
          `Logged fenced ANE Nitro verification run (${report.memoryProfile.aneNitroTokSec} tok/s · Score ${report.compositeScore}/100) to SQLite WAL ledger.`
        );
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const handleEjectoSeato = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const stageIdx = activeStageIdx >= 0 ? activeStageIdx : 3;
    const abortedStageId = STAGE_ORDER[Math.min(STAGE_ORDER.length - 1, stageIdx)];
    const currentProgress = flightProgress > 0.05 ? flightProgress : 0.52;
    const craftPos = computeCraftPoint(currentProgress, report.landingVerdict);

    const record = computeEjectoSeatoOutcome(report, abortedStageId);
    setEjectRecord(record);
    setEjectPoint({ x: craftPos.x, y: craftPos.y });
    setFlightProgress(currentProgress);
    setFlightPhase('ejected');
    logNitroLease(birthedSubject, 'CANCELLED');
    setLeaseLoggedNotice(
      `Ejecto Seato Cuz! POSIX SIGINT revoked lease fence and reclaimed ${record.reclaimedRamGb} GB unified RAM.`
    );
  };

  // Compute SVG trajectory preview path (sampled polyline)
  const trajectoryPath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 32; i++) {
      const t = i / 32;
      const { x, y } = computeCraftPoint(t, report.landingVerdict);
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [report.landingVerdict]);

  const craft = useMemo(
    () => computeCraftPoint(flightProgress, report.landingVerdict),
    [flightProgress, report.landingVerdict]
  );

  const stageStatusFor = (idx: number): NitroStageStatus => {
    if (flightPhase === 'idle') return 'pending';
    if (flightPhase === 'ejected') {
      if (idx < activeStageIdx) return report.stages[idx].targetStatus;
      if (idx === Math.max(0, activeStageIdx)) return 'ejected';
      return 'pending';
    }
    if (flightPhase === 'boosting') {
      if (idx < activeStageIdx) return report.stages[idx].targetStatus;
      if (idx === activeStageIdx) return 'running';
      return 'pending';
    }
    return report.stages[idx].targetStatus;
  };

  const memScaleMax = Math.max(32, report.memoryProfile.totalAneInferencePeakGb + 2);
  const memPct = (gb: number) => `${Math.min(100, (gb / memScaleMax) * 100).toFixed(1)}%`;

  const activeVerdictBanner =
    flightPhase === 'ejected' && ejectRecord
      ? {
          tone: 'red' as const,
          code: 'EJECTO_SEATO_SAFE_ABORT',
          headline: 'Ejecto Seato Cuz! — Parachute Eject & Safe Staging Rollback',
          summary: ejectRecord.message,
        }
      : report.landingVerdict === 'LANDED_ON_BOAT'
      ? {
          tone: 'emerald' as const,
          code: 'LANDED_ON_BOAT',
          headline: report.landingHeadline,
          summary: report.landingSummary,
        }
      : report.landingVerdict === 'ROUGH_DECK_LANDING'
      ? {
          tone: 'amber' as const,
          code: 'ROUGH_DECK_LANDING',
          headline: report.landingHeadline,
          summary: report.landingSummary,
        }
      : {
          tone: 'red' as const,
          code: 'RIVER_SPLASH',
          headline: report.landingHeadline,
          summary: report.landingSummary,
        };

  return (
    <section
      id="ane-nitro-launchpad"
      aria-label="Neural Engine Accelerator Nitro Launchpad"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden"
    >
      {/* Top Header & Architecture Sample Selector */}
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
            <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              Neural Engine Accelerator · Nitro Launchpad
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Once a model is birthed, assemble its LUT weights on GPU, jump the BF16→FP16 &amp; aned
            river onto the 16-Core ANE boat, run verification tests, score capability, and audit
            32 GB M5 unified memory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Architecture samples">
          {SAMPLE_BUTTONS.map((sample) => {
            const preset = ARCHITECTURE_PRESETS[sample.key];
            const isActive = config.name === preset.name;
            return (
              <button
                key={sample.key}
                type="button"
                onClick={() => {
                  handleResetRamp();
                  onSelectPreset(preset);
                }}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-950 dark:border-slate-100'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-600'
                }`}
              >
                {sample.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive SVG Stage: Jump the River & Land on the Boat */}
      <div className="p-6 space-y-5">
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <div className="flex items-center gap-2 font-mono">
              <span className="text-slate-400">Subject:</span>
              <span className="text-white font-semibold">{report.modelName}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-slate-400">
                {birthedSubject
                  ? `Owner's Hash ${birthedSubject.ownership.ownersHash.slice(0, 12)}…`
                  : 'Will Birth & Mint Owner Hash on Launch'}
              </span>
            </div>
            <div className="font-mono tabular-nums text-slate-300">
              ANE Dispatch {(report.computePlanAudit.aneDispatchRatio * 100).toFixed(1)}% ·{' '}
              {report.memoryProfile.aneNitroTokSec} tok/s ({report.memoryProfile.nitroSpeedupX}× vs CPU)
            </div>
          </div>

          <svg
            viewBox="0 0 920 230"
            role="img"
            aria-label="Apple Neural Engine River Jump and Boat Landing Trajectory Visualizer"
            className="w-full h-auto block select-none"
          >
            <defs>
              <linearGradient id="skyBg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0b1324" />
                <stop offset="100%" stopColor="#132238" />
              </linearGradient>
              <linearGradient id="riverWater" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0c4a6e" />
                <stop offset="100%" stopColor="#082f49" />
              </linearGradient>
              <linearGradient id="nitroFlame" x1="1" y1="0.5" x2="0" y2="0.5">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="45%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Night Sky Technical Grid */}
            <rect x="0" y="0" width="920" height="230" fill="url(#skyBg)" />
            <g stroke="#1e293b" strokeWidth="1" opacity="0.65">
              {[46, 92, 138, 184].map((y) => (
                <line key={`h-${y}`} x1="0" y1={y} x2="920" y2={y} />
              ))}
              {[115, 230, 345, 460, 575, 690, 805].map((x) => (
                <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="230" />
              ))}
            </g>

            {/* River Span */}
            <rect x="278" y="176" width="642" height="54" fill="url(#riverWater)" />
            <path
              d="M 280 182 Q 315 176 350 182 T 420 182 T 490 182 T 560 182 T 630 182 T 700 182 T 770 182 T 840 182 T 920 182"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1.5"
              opacity="0.55"
            />
            <path
              d="M 290 198 Q 335 193 380 198 T 470 198 T 560 198 T 650 198"
              fill="none"
              stroke="#7dd3fc"
              strokeWidth="1"
              opacity="0.3"
            />

            {/* River Label */}
            <text x="463" y="206" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontFamily="monospace">
              RIVER · BF16→FP16 (±65,504) &amp; aned GAP ({report.memoryProfile.anedCompilePeakGb} GB)
            </text>

            {/* Left Bank & M5 GPU Launch Ramp */}
            <polygon points="0,176 284,176 284,132 185,152 0,172" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
            <rect x="0" y="176" width="284" height="54" fill="#0f172a" />
            <line x1="20" y1="172" x2="282" y2="132" stroke="#60a5fa" strokeWidth="2.5" />
            <text x="20" y="200" fill="#cbd5e1" fontSize="10.5" fontFamily="monospace" fontWeight="600">
              M5 GPU LAUNCH RAMP
            </text>
            <text x="20" y="215" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
              Birth · {palBits}-bit LUT QAT · Owner Hash
            </text>

            {/* Right Target: 16-Core Apple Neural Engine Boat */}
            <g>
              {/* Boat Hull */}
              <polygon
                points="642,150 874,150 854,186 664,186"
                fill="#1e293b"
                stroke={
                  report.landingVerdict === 'LANDED_ON_BOAT'
                    ? '#10b981'
                    : report.landingVerdict === 'ROUGH_DECK_LANDING'
                    ? '#f59e0b'
                    : '#475569'
                }
                strokeWidth="2"
              />
              {/* Boat Bridge / Cabin */}
              <polygon points="812,126 856,126 864,150 806,150" fill="#334155" stroke="#64748b" strokeWidth="1.2" />
              <rect x="822" y="132" width="24" height="9" rx="1.5" fill="#38bdf8" opacity="0.65" />
              {/* Landing Deck Strip */}
              <line x1="654" y1="149" x2="800" y2="149" stroke="#34d399" strokeWidth="3" />
              <rect x="720" y="143" width="48" height="6" fill="#10b981" opacity="0.35" />
              <text x="758" y="168" textAnchor="middle" fill="#f8fafc" fontSize="10.5" fontFamily="monospace" fontWeight="700">
                ANE 16-CORE BOAT
              </text>
              <text x="758" y="180" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontFamily="monospace">
                .mlmodelc · MLComputePlan Deck
              </text>
            </g>

            {/* Predicted Parabolic Trajectory Arc */}
            <path
              d={trajectoryPath}
              fill="none"
              stroke={
                flightPhase === 'ejected'
                  ? '#f87171'
                  : report.landingVerdict === 'LANDED_ON_BOAT'
                  ? '#34d399'
                  : report.landingVerdict === 'ROUGH_DECK_LANDING'
                  ? '#fbbf24'
                  : '#f87171'
              }
              strokeWidth="2"
              strokeDasharray="6 5"
              opacity="0.7"
            />

            {/* Splash Effect if Completed in River Splash */}
            {flightPhase === 'completed' && report.landingVerdict === 'RIVER_SPLASH' && (
              <g stroke="#38bdf8" strokeWidth="2" fill="none">
                <path d="M 465 178 Q 475 154 485 166" />
                <path d="M 505 178 Q 495 150 485 164" />
                <circle cx="485" cy="180" r="14" stroke="#f87171" strokeDasharray="4 3" />
              </g>
            )}

            {/* Touchdown Beacon if Landed on Boat */}
            {flightPhase === 'completed' && report.landingVerdict === 'LANDED_ON_BOAT' && (
              <g>
                <circle cx="762" cy="142" r="24" fill="none" stroke="#34d399" strokeWidth="1.5" opacity="0.7" />
                <text x="762" y="96" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontFamily="monospace" fontWeight="700">
                  TOUCHDOWN · {report.memoryProfile.aneNitroTokSec} TOK/S
                </text>
              </g>
            )}

            {/* Model Craft (Vector Muscle Coupe / Accelerator Sled) */}
            <g transform={`translate(${craft.x.toFixed(1)}, ${craft.y.toFixed(1)}) rotate(${craft.angleDeg.toFixed(1)})`}>
              {/* Nitro Boost Exhaust Plume */}
              {flightPhase === 'boosting' && (
                <polygon points="-24,-4 -68,-11 -56,0 -70,8 -24,4" fill="url(#nitroFlame)" />
              )}
              {/* Chassis */}
              <polygon
                points="-24,6 -22,-3 -8,-9 12,-9 24,-1 26,6"
                fill={flightPhase === 'ejected' ? '#475569' : '#2563eb'}
                stroke="#e2e8f0"
                strokeWidth="1.4"
              />
              {/* Windshield */}
              <polygon points="-5,-8 10,-8 17,-2 -4,-2" fill="#bae6fd" opacity="0.85" />
              {/* Wheels */}
              <circle cx="-13" cy="7" r="4.5" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
              <circle cx="14" cy="7" r="4.5" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
            </g>

            {/* Ejecto Seato Parachute Canopy & Pilot Seat */}
            {flightPhase === 'ejected' && ejectPoint && (
              <g transform={`translate(${ejectPoint.x.toFixed(1)}, ${Math.max(46, ejectPoint.y - 54).toFixed(1)})`}>
                {/* Parachute Canopy */}
                <path
                  d="M -26 0 A 26 22 0 0 1 26 0 Z"
                  fill="#ef4444"
                  stroke="#fecaca"
                  strokeWidth="1.5"
                />
                {/* Shroud Lines */}
                <line x1="-22" y1="0" x2="-4" y2="24" stroke="#cbd5e1" strokeWidth="1" />
                <line x1="0" y1="-2" x2="0" y2="24" stroke="#cbd5e1" strokeWidth="1" />
                <line x1="22" y1="0" x2="4" y2="24" stroke="#cbd5e1" strokeWidth="1" />
                {/* Ejected Seat */}
                <rect x="-6" y="24" width="12" height="11" rx="2" fill="#f8fafc" stroke="#ef4444" strokeWidth="1.2" />
                <text x="0" y="-28" textAnchor="middle" fill="#fca5a5" fontSize="10.5" fontFamily="monospace" fontWeight="700">
                  EJECTO SEATO CUZ! · SIGINT SAFE ABORT
                </text>
              </g>
            )}
          </svg>
        </div>

        {/* Primary Launch Controls + ANE Tuning Row */}
        <div className="space-y-3 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                data-testid="nitro-boost-btn"
                onClick={handleNitroBoost}
                disabled={!report.architectureValid || flightPhase === 'boosting'}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 disabled:cursor-not-allowed dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <Flame className="w-4 h-4" />
                <span>
                  {flightPhase === 'boosting'
                    ? 'Jumping the River…'
                    : birthedSubject
                    ? 'Nitro Boost — Jump the River'
                    : 'Birth Model & Nitro Boost'}
                </span>
              </button>

              <button
                type="button"
                data-testid="ejecto-seato-btn"
                onClick={handleEjectoSeato}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>Ejecto Seato Cuz!</span>
              </button>

              {(flightPhase === 'completed' || flightPhase === 'ejected') && (
                <button
                  type="button"
                  onClick={handleResetRamp}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Ramp</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3.5 text-xs text-slate-700 dark:text-slate-300">
              <div className="flex items-center gap-1.5">
                <label htmlFor="nitro-lut-bits" className="font-medium text-slate-500 dark:text-slate-400">
                  LUT:
                </label>
                <select
                  id="nitro-lut-bits"
                  value={palBits}
                  onChange={(e) => {
                    setPalBits(Number(e.target.value) as AnePalettizationBits);
                    setEjectRecord(null);
                  }}
                  className="px-2 py-1 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100"
                >
                  <option value={2}>2-bit</option>
                  <option value={4}>4-bit</option>
                  <option value={6}>6-bit</option>
                  <option value={8}>8-bit</option>
                </select>
              </div>

              <label className="inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                <input
                  id="nitro-turbo-cb"
                  type="checkbox"
                  checked={nitroTurbo}
                  onChange={(e) => setNitroTurbo(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>CPU_AND_NE Nitro</span>
              </label>

              <label className="inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                <input
                  id="nitro-fp16-cb"
                  type="checkbox"
                  checked={fp16Clamp}
                  onChange={(e) => setFp16Clamp(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>FP16 ±65,504 Clamp</span>
              </label>

              <label className="inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                <input
                  id="nitro-buckets-cb"
                  type="checkbox"
                  checked={staticBuckets}
                  onChange={(e) => setStaticBuckets(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Static Buckets</span>
              </label>

              <label className="inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                <input
                  id="nitro-mlstate-cb"
                  type="checkbox"
                  checked={mlStateKv}
                  onChange={(e) => setMlStateKv(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>MLState KV</span>
              </label>
            </div>
          </div>
        </div>

        {/* Verdict / Ejecto Seato Status Banner */}
        <div
          data-testid="nitro-verdict-banner"
          className={`px-4 py-3 rounded-md border text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 ${
            activeVerdictBanner.tone === 'emerald'
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : activeVerdictBanner.tone === 'amber'
              ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-900 dark:text-red-200'
          }`}
        >
          <div className="flex items-start gap-2">
            {activeVerdictBanner.tone === 'emerald' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-semibold">{activeVerdictBanner.headline}</div>
              <div className="mt-0.5 opacity-90">{activeVerdictBanner.summary}</div>
            </div>
          </div>
          <div className="font-mono font-semibold whitespace-nowrap shrink-0">
            {activeVerdictBanner.code}
          </div>
        </div>

        {leaseLoggedNotice && (
          <div className="text-xs font-mono text-slate-600 dark:text-slate-400">
            {leaseLoggedNotice}
          </div>
        )}

        {/* 6-Stage Post-Birth Execution Track */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
          {report.stages.map((stage, idx) => {
            const st = stageStatusFor(idx);
            const borderClass =
              st === 'passed'
                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20'
                : st === 'running'
                ? 'border-blue-500 dark:border-blue-400 bg-blue-50/70 dark:bg-blue-950/30'
                : st === 'warning'
                ? 'border-amber-300 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20'
                : st === 'failed' || st === 'ejected'
                ? 'border-red-300 dark:border-red-800 bg-red-50/50 dark:bg-red-950/20'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40';

            const statusLabel =
              st === 'passed'
                ? 'OK'
                : st === 'running'
                ? 'BOOSTING'
                : st === 'warning'
                ? 'DEGRADED'
                : st === 'failed'
                ? 'BLOCKED'
                : st === 'ejected'
                ? 'EJECTED'
                : 'READY';

            return (
              <div key={stage.id} className={`p-3 rounded-md border ${borderClass} space-y-1`}>
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-slate-500 dark:text-slate-400">0{stage.stepNumber}</span>
                  <span
                    className={`font-semibold ${
                      st === 'passed'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : st === 'running'
                        ? 'text-blue-700 dark:text-blue-400'
                        : st === 'warning'
                        ? 'text-amber-700 dark:text-amber-400'
                        : st === 'failed' || st === 'ejected'
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {statusLabel}
                  </span>
                </div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {stage.shortLabel}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  {stage.metric}
                </div>
              </div>
            );
          })}
        </div>

        {/* 3-Column Post-Birth Output Deck: Design Sample | Test & Score | Unified Memory */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 pt-2 border-t border-slate-200 dark:border-slate-800">
          {/* Column 1: Architecture Sample & Design */}
          <div className="xl:col-span-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <Cpu className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                <span>Architecture Sample &amp; Design</span>
              </div>
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                {report.designScore}/100
              </span>
            </div>

            <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              <div className="py-1.5 flex justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Family</dt>
                <dd className="font-mono text-slate-900 dark:text-slate-100">{config.family}</dd>
              </div>
              <div className="py-1.5 flex justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Parameters</dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {report.paramsBillions}B total · {report.activeParamsBillions}B active
                </dd>
              </div>
              <div className="py-1.5 flex justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Topology</dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {config.numLayers}L × d={config.hiddenDim} ({config.numHeads}/{config.numKvHeads} GQA)
                </dd>
              </div>
              <div className="py-1.5 flex justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">ANE 64B Vocab</dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {report.alignedVocabSize.toLocaleString()} ({report.vocabAligned64 ? 'Aligned' : 'Pad Req'})
                </dd>
              </div>
              <div className="py-1.5 flex justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Activation / Norm</dt>
                <dd className="font-mono text-slate-900 dark:text-slate-100">
                  {config.activation} · {config.normalization}
                </dd>
              </div>
              <div className="py-1.5 flex justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Owner&apos;s Hash</dt>
                <dd className="font-mono text-slate-900 dark:text-slate-100 truncate max-w-[180px]">
                  {birthedSubject ? birthedSubject.ownership.ownersHash : 'Minted on Birth'}
                </dd>
              </div>
            </dl>
          </div>

          {/* Column 2: Verification Tests & Score */}
          <div className="xl:col-span-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <Gauge className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                <span>Verification Tests &amp; Launch Score</span>
              </div>
              <span
                data-testid="nitro-composite-score"
                className="text-sm font-mono tabular-nums font-bold text-blue-700 dark:text-blue-400"
              >
                {report.compositeScore} / 100
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 text-[11px] font-mono tabular-nums text-center">
              <div className="py-1.5 px-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="text-[10px] font-sans text-slate-500 dark:text-slate-400">Design</div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">{report.designScore}</div>
              </div>
              <div className="py-1.5 px-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="text-[10px] font-sans text-slate-500 dark:text-slate-400">Tests</div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">{report.testScore}</div>
              </div>
              <div className="py-1.5 px-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="text-[10px] font-sans text-slate-500 dark:text-slate-400">ANE</div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">{report.aneAcceleratorScore}</div>
              </div>
              <div className="py-1.5 px-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded">
                <div className="text-[10px] font-sans text-slate-500 dark:text-slate-400">Memory</div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">{report.memoryScore}</div>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {report.tests.map((t) => (
                <div key={t.id} className="py-1.5 flex items-center justify-between gap-2">
                  <span className="text-slate-700 dark:text-slate-300 truncate">{t.benchmark}</span>
                  <span
                    className={`font-mono tabular-nums font-semibold whitespace-nowrap ${
                      t.status === 'passed'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : t.status === 'warning'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-red-700 dark:text-red-400'
                    }`}
                  >
                    {t.scoreLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Column 3: Apple M5 Unified Memory & ANE Acceleration */}
          <div className="xl:col-span-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <MemoryStick className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                <span>32 GB M5 Unified Memory</span>
              </div>
              <span
                className={`text-xs font-mono tabular-nums font-semibold ${
                  report.memoryProfile.fitsM5Default24GbCap
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : report.memoryProfile.fitsM5Unified32Gb
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-red-700 dark:text-red-400'
                }`}
              >
                {report.memoryProfile.totalAneInferencePeakGb.toFixed(2)} GB / 24 GB cap
              </span>
            </div>

            {/* Stacked Unified Memory Bar */}
            <div className="space-y-1">
              <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded overflow-hidden flex">
                <div
                  title={`Palettized Weights: ${report.memoryProfile.palettizedWeightsGb} GB`}
                  style={{ width: memPct(report.memoryProfile.palettizedWeightsGb) }}
                  className="bg-blue-700 dark:bg-blue-500 h-full"
                />
                <div
                  title={`MLState KV-Cache: ${report.memoryProfile.mlStateKvCacheGb} GB`}
                  style={{ width: memPct(report.memoryProfile.mlStateKvCacheGb) }}
                  className="bg-emerald-600 h-full"
                />
                <div
                  title={`ANE Runtime Buffer: ${report.memoryProfile.aneRuntimeWorkspaceGb} GB`}
                  style={{ width: memPct(report.memoryProfile.aneRuntimeWorkspaceGb) }}
                  className="bg-amber-500 h-full"
                />
              </div>
              <div className="flex justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <span>0 GB</span>
                <span>24 GB macOS Default Cap</span>
                <span>32 GB</span>
              </div>
            </div>

            <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-mono tabular-nums">
              <div className="py-1.5 flex justify-between">
                <dt className="font-sans text-slate-500 dark:text-slate-400">Palettized Weights ({palBits}-bit)</dt>
                <dd className="text-slate-900 dark:text-slate-100">
                  {report.memoryProfile.palettizedWeightsGb.toFixed(2)} GB
                </dd>
              </div>
              <div className="py-1.5 flex justify-between">
                <dt className="font-sans text-slate-500 dark:text-slate-400">MLState KV-Cache</dt>
                <dd className="text-slate-900 dark:text-slate-100">
                  {report.memoryProfile.mlStateKvCacheGb.toFixed(2)} GB
                </dd>
              </div>
              <div className="py-1.5 flex justify-between">
                <dt className="font-sans text-slate-500 dark:text-slate-400">aned Compile Working Set</dt>
                <dd className="text-slate-900 dark:text-slate-100">
                  {report.memoryProfile.anedCompilePeakGb.toFixed(2)} GB
                </dd>
              </div>
              <div className="py-1.5 flex justify-between">
                <dt className="font-sans text-slate-500 dark:text-slate-400">24 GB Cap Headroom</dt>
                <dd
                  className={
                    report.memoryProfile.headroomUnder24GbCapGb >= 0
                      ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                      : 'text-red-700 dark:text-red-400 font-semibold'
                  }
                >
                  {report.memoryProfile.headroomUnder24GbCapGb >= 0 ? '+' : ''}
                  {report.memoryProfile.headroomUnder24GbCapGb.toFixed(2)} GB
                </dd>
              </div>
              <div className="py-1.5 flex justify-between">
                <dt className="font-sans text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Zap className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                  <span>ANE Nitro vs CPU</span>
                </dt>
                <dd className="text-blue-700 dark:text-blue-400 font-semibold">
                  {report.memoryProfile.aneNitroTokSec} vs {report.memoryProfile.cpuBaselineTokSec} tok/s (
                  {report.memoryProfile.nitroSpeedupX}×)
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
};
