import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  BellOff,
  Check,
  Copy,
  Cpu,
  Download,
  FileUp,
  Flame,
  Gauge,
  Layers,
  Pause,
  Play,
  Radio,
  RotateCcw,
  StepForward,
  Terminal,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  HARDWARE_PROFILER_SPECS,
  HARDWARE_WORKLOAD_LABELS,
  sampleHardwareTelemetryTick,
  type HardwareExecutionWorkload,
  type HardwareProfilerNodeId,
  type HardwareProfilerSample,
} from '../engine/sia';
import {
  SAMPLE_M5_POWERMETRICS_JSONL,
  SAMPLE_NVIDIA_SMI_CSV,
  generateCollectorScript,
  parseHardwareLogText,
  type CollectorTargetId,
} from '../engine/telemetryBridge';
import type { AppliedFoundryPreset } from '../engine/closedLoop';

const HISTORY_WINDOW = 24;

type ProfilerSourceMode = 'simulated' | 'imported' | 'live_bridge';

function buildInitialHistory(
  nodeId: HardwareProfilerNodeId,
  workload: HardwareExecutionWorkload,
  startTick = 6
): HardwareProfilerSample[] {
  const out: HardwareProfilerSample[] = [];
  for (let t = Math.max(0, startTick - 11); t <= startTick; t++) {
    out.push(sampleHardwareTelemetryTick(nodeId, workload, t));
  }
  return out;
}

const Sparkline: React.FC<{
  values: number[];
  max: number;
  strokeClass: string;
  thresholdValue?: number;
}> = ({ values, max, strokeClass, thresholdValue }) => {
  const width = 180;
  const height = 34;
  const safeMax = Math.max(1, max);
  const points = values
    .map((v, i) => {
      const x = values.length <= 1 ? width : (i / (values.length - 1)) * width;
      const y = height - Math.max(0, Math.min(1, v / safeMax)) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const threshY =
    thresholdValue !== undefined
      ? height - Math.max(0, Math.min(1, thresholdValue / safeMax)) * (height - 4) - 2
      : null;

  const singlePointY =
    values.length === 1
      ? height - Math.max(0, Math.min(1, values[0] / safeMax)) * (height - 4) - 2
      : null;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-8 overflow-visible"
      aria-hidden="true"
    >
      {threshY !== null && (
        <line
          x1={0}
          x2={width}
          y1={threshY}
          y2={threshY}
          stroke="currentColor"
          strokeDasharray="3 3"
          strokeWidth={1}
          className="text-rose-500/70"
        />
      )}
      {singlePointY !== null ? (
        <>
          <line
            x1={0}
            x2={width}
            y1={singlePointY}
            y2={singlePointY}
            stroke="currentColor"
            strokeDasharray="2 3"
            strokeWidth={1}
            opacity={0.45}
            className={strokeClass}
          />
          <circle
            cx={width - 6}
            cy={singlePointY}
            r={3.25}
            fill="currentColor"
            className={strokeClass}
          />
        </>
      ) : (
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
          className={strokeClass}
        />
      )}
    </svg>
  );
};

export interface SiaHardwareProfilerProps {
  onOpenBatchPareto?: () => void;
  appliedFoundryPreset?: AppliedFoundryPreset | null;
}

export const SiaHardwareProfiler: React.FC<SiaHardwareProfilerProps> = ({
  onOpenBatchPareto,
  appliedFoundryPreset = null,
}) => {
  const [sourceMode, setSourceMode] = useState<ProfilerSourceMode>('simulated');
  const [nodeId, setNodeId] = useState<HardwareProfilerNodeId>(
    () => appliedFoundryPreset?.siaTargetNodeId ?? 'rtx5070'
  );
  const [workload, setWorkload] = useState<HardwareExecutionWorkload>(
    () => appliedFoundryPreset?.siaWorkload ?? 'decode_int4_awq'
  );
  const [isRunning, setIsRunning] = useState(true);
  const [simHistory, setSimHistory] = useState<HardwareProfilerSample[]>(() =>
    buildInitialHistory(
      appliedFoundryPreset?.siaTargetNodeId ?? 'rtx5070',
      appliedFoundryPreset?.siaWorkload ?? 'decode_int4_awq',
      8
    )
  );
  const lastSyncedPresetHashRef = useRef<string | null>(
    appliedFoundryPreset?.presetSha256 ?? null
  );

  useEffect(() => {
    if (
      !appliedFoundryPreset ||
      appliedFoundryPreset.presetSha256 === lastSyncedPresetHashRef.current
    ) {
      return;
    }
    lastSyncedPresetHashRef.current = appliedFoundryPreset.presetSha256;
    setNodeId(appliedFoundryPreset.siaTargetNodeId);
    setWorkload(appliedFoundryPreset.siaWorkload);
    setSimHistory(
      buildInitialHistory(
        appliedFoundryPreset.siaTargetNodeId,
        appliedFoundryPreset.siaWorkload,
        8
      )
    );
  }, [appliedFoundryPreset]);

  // Imported Log File state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importedHistory, setImportedHistory] = useState<HardwareProfilerSample[]>([]);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  // Live HTTP Bridge state
  const [bridgeHistory, setBridgeHistory] = useState<HardwareProfilerSample[]>([]);
  const [bridgeStatus, setBridgeStatus] = useState<{
    lastIngestAt: string | null;
    totalIngested: number;
    countsByNode: Record<HardwareProfilerNodeId, number>;
    error: string | null;
  }>({
    lastIngestAt: null,
    totalIngested: 0,
    countsByNode: { rtx5070: 0, m5_unified: 0, hp_slim: 0 },
    error: null,
  });
  const [isProbing, setIsProbing] = useState(false);

  // Collector scripts drawer state
  const [showCollectors, setShowCollectors] = useState(false);
  const [collectorTarget, setCollectorTarget] = useState<CollectorTargetId>('rtx5070_nvidia_smi');
  const [copiedScript, setCopiedScript] = useState(false);

  // Customizable Thermal & VRAM Alert Thresholds + Audio/Visual/Desktop Alert state
  const [thermalThresholds, setThermalThresholds] = useState<Record<HardwareProfilerNodeId, number>>({
    rtx5070: HARDWARE_PROFILER_SPECS.rtx5070.thermalThrottleTempC,
    m5_unified: HARDWARE_PROFILER_SPECS.m5_unified.thermalThrottleTempC,
    hp_slim: HARDWARE_PROFILER_SPECS.hp_slim.thermalThrottleTempC,
  });
  const [vramThresholds, setVramThresholds] = useState<Record<HardwareProfilerNodeId, number>>({
    rtx5070: 90,
    m5_unified: 90,
    hp_slim: 90,
  });
  const [audioAlertsEnabled, setAudioAlertsEnabled] = useState(true);
  const [desktopNotifyEnabled, setDesktopNotifyEnabled] = useState(false);
  const [desktopNotifyNote, setDesktopNotifyNote] = useState<string | null>(null);
  const [acknowledgedBreachKey, setAcknowledgedBreachKey] = useState<string | null>(null);
  const [manualTestAlertAt, setManualTestAlertAt] = useState<string | null>(null);
  const lastAudioAlertMsRef = useRef<number>(0);

  const spec = HARDWARE_PROFILER_SPECS[nodeId];
  const customThermalLimitC = thermalThresholds[nodeId];
  const customVramLimitPct = vramThresholds[nodeId];

  const activeHistory = useMemo(() => {
    if (sourceMode === 'imported') return importedHistory;
    if (sourceMode === 'live_bridge') return bridgeHistory;
    return simHistory;
  }, [sourceMode, importedHistory, bridgeHistory, simHistory]);

  const latest = activeHistory[activeHistory.length - 1] ?? null;

  const isCustomThermalBreached = Boolean(latest && latest.temperatureC >= customThermalLimitC);
  const isCustomVramBreached = Boolean(
    latest && latest.vramUtilizationPct !== null && latest.vramUtilizationPct >= customVramLimitPct
  );
  const activeBreachKey = latest
    ? `${nodeId}:${isCustomThermalBreached ? 'T' : ''}${isCustomVramBreached ? 'V' : ''}:${customThermalLimitC}:${customVramLimitPct}`
    : null;
  const hasLiveBreach = isCustomThermalBreached || isCustomVramBreached;
  const showVisualAlertBanner =
    Boolean(manualTestAlertAt) || (hasLiveBreach && acknowledgedBreachKey !== activeBreachKey);

  const playThermalAlertChime = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const playTone = (freq: number, start: number, dur: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.11, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      };
      playTone(880, now, 0.14);
      playTone(660, now + 0.16, 0.18);
      window.setTimeout(() => {
        void ctx.close().catch(() => {});
      }, 600);
    } catch {
      // AudioContext unavailable or autoplay blocked in headless/sandbox context
    }
  }, []);

  const dispatchDesktopNotification = useCallback((title: string, body: string) => {
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        new Notification(title, { body });
      }
    } catch {
      // Desktop notifications unsupported in sandboxed iframe
    }
  }, []);

  const handleToggleDesktopNotify = async () => {
    if (desktopNotifyEnabled) {
      setDesktopNotifyEnabled(false);
      setDesktopNotifyNote(null);
      return;
    }
    try {
      if (typeof Notification === 'undefined') {
        setDesktopNotifyNote('Desktop Notification API unavailable in this browser; visual & audio alerts remain active.');
        return;
      }
      if (Notification.permission === 'granted') {
        setDesktopNotifyEnabled(true);
        setDesktopNotifyNote(null);
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        setDesktopNotifyEnabled(true);
        setDesktopNotifyNote(null);
      } else {
        setDesktopNotifyEnabled(false);
        setDesktopNotifyNote('Desktop notification permission denied; visual & audio alerts remain active.');
      }
    } catch {
      setDesktopNotifyEnabled(false);
      setDesktopNotifyNote('Desktop notifications restricted inside embedded frame; visual & audio alerts remain active.');
    }
  };

  const handleTriggerTestAlert = () => {
    setManualTestAlertAt(new Date().toISOString().slice(11, 19) + 'Z');
    setAcknowledgedBreachKey(null);
    if (audioAlertsEnabled) {
      playThermalAlertChime();
    }
    if (desktopNotifyEnabled) {
      dispatchDesktopNotification(
        `UMEP Thermal Alert Test · ${spec.shortLabel}`,
        `Threshold armed at ${customThermalLimitC} °C / ${customVramLimitPct}% VRAM.`
      );
    }
  };

  // Trigger audio + optional desktop notification on threshold breach with 6s cooldown
  useEffect(() => {
    if (!hasLiveBreach || !latest) return;
    if (acknowledgedBreachKey === activeBreachKey) return;
    const nowMs = Date.now();
    if (nowMs - lastAudioAlertMsRef.current < 6000) return;
    lastAudioAlertMsRef.current = nowMs;

    if (audioAlertsEnabled) {
      playThermalAlertChime();
    }
    if (desktopNotifyEnabled) {
      const reasons: string[] = [];
      if (isCustomThermalBreached) {
        reasons.push(`Temp ${latest.temperatureC.toFixed(1)} °C >= ${customThermalLimitC} °C`);
      }
      if (isCustomVramBreached && latest.vramUtilizationPct !== null) {
        reasons.push(`VRAM ${latest.vramUtilizationPct.toFixed(1)}% >= ${customVramLimitPct}%`);
      }
      dispatchDesktopNotification(`Hardware Alert · ${spec.shortLabel}`, reasons.join(' · '));
    }
  }, [
    hasLiveBreach,
    latest,
    acknowledgedBreachKey,
    activeBreachKey,
    audioAlertsEnabled,
    desktopNotifyEnabled,
    isCustomThermalBreached,
    isCustomVramBreached,
    customThermalLimitC,
    customVramLimitPct,
    spec.shortLabel,
    playThermalAlertChime,
    dispatchDesktopNotification,
  ]);

  const handleSelectNode = (nextNode: HardwareProfilerNodeId) => {
    setNodeId(nextNode);
    setSimHistory(buildInitialHistory(nextNode, workload, 8));
  };

  const handleSelectWorkload = (nextWorkload: HardwareExecutionWorkload) => {
    setWorkload(nextWorkload);
    setSimHistory(buildInitialHistory(nodeId, nextWorkload, 8));
  };

  const stepTick = (delta = 1) => {
    setSimHistory((prev) => {
      const lastTick = prev[prev.length - 1]?.tick ?? 0;
      const nextItems: HardwareProfilerSample[] = [];
      for (let i = 1; i <= delta; i++) {
        nextItems.push(sampleHardwareTelemetryTick(nodeId, workload, lastTick + i));
      }
      return [...prev, ...nextItems].slice(-HISTORY_WINDOW);
    });
  };

  const handleReset = () => {
    setSimHistory(buildInitialHistory(nodeId, workload, 0));
  };

  // Simulated tick interval (only active in simulated mode)
  useEffect(() => {
    if (sourceMode !== 'simulated' || !isRunning) return;
    const timer = window.setInterval(() => {
      setSimHistory((prev) => {
        const lastTick = prev[prev.length - 1]?.tick ?? 0;
        const nextSample = sampleHardwareTelemetryTick(nodeId, workload, lastTick + 1);
        return [...prev, nextSample].slice(-HISTORY_WINDOW);
      });
    }, 950);
    return () => window.clearInterval(timer);
  }, [sourceMode, isRunning, nodeId, workload]);

  // Live HTTP Bridge polling
  const fetchBridgeLatest = useCallback(async (targetNode: HardwareProfilerNodeId) => {
    try {
      const res = await fetch(`/api/telemetry/latest?nodeId=${encodeURIComponent(targetNode)}&limit=${HISTORY_WINDOW}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        lastIngestAt: string | null;
        totalIngested: number;
        countsByNode: Record<HardwareProfilerNodeId, number>;
        samples: HardwareProfilerSample[];
      };
      setBridgeHistory(Array.isArray(data.samples) ? data.samples.slice(-HISTORY_WINDOW) : []);
      setBridgeStatus({
        lastIngestAt: data.lastIngestAt,
        totalIngested: data.totalIngested ?? 0,
        countsByNode: data.countsByNode ?? { rtx5070: 0, m5_unified: 0, hp_slim: 0 },
        error: null,
      });
    } catch (err) {
      setBridgeStatus((prev) => ({
        ...prev,
        error: err instanceof Error ? err.message : 'Unable to reach /api/telemetry/latest',
      }));
    }
  }, []);

  useEffect(() => {
    if (sourceMode !== 'live_bridge') return;
    void fetchBridgeLatest(nodeId);
    const timer = window.setInterval(() => {
      void fetchBridgeLatest(nodeId);
    }, 1400);
    return () => window.clearInterval(timer);
  }, [sourceMode, nodeId, fetchBridgeLatest]);

  const handleSendLiveProbe = async () => {
    setIsProbing(true);
    try {
      const nextStep = bridgeHistory.length + 1;
      const template = sampleHardwareTelemetryTick(nodeId, workload, nextStep + 8);
      const res = await fetch('/api/telemetry/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          timestamp: new Date().toISOString(),
          node_id: nodeId,
          workload,
          vram_used_gb: template.vramUsedGb,
          vram_total_gb: template.vramTotalGb,
          unified_mem_used_gb: template.unifiedMemUsedGb,
          kv_cache_gb: template.kvCacheGb,
          bandwidth_gbps: template.memoryBandwidthGbSec,
          temperature_c: template.temperatureC,
          clock_mhz: template.effectiveClockMhz,
          power_w: template.powerWatts,
          tok_per_s: template.decodeTokSec,
          source_label: 'live-bridge-probe',
        }),
      });
      if (!res.ok) throw new Error(`Ingest HTTP ${res.status}`);
      await fetchBridgeLatest(nodeId);
    } catch (err) {
      setBridgeStatus((prev) => ({
        ...prev,
        error: err instanceof Error ? err.message : 'Bridge probe failed',
      }));
    } finally {
      setIsProbing(false);
    }
  };

  const handleClearBridge = async () => {
    try {
      await fetch(`/api/telemetry/clear?nodeId=${encodeURIComponent(nodeId)}`, { method: 'DELETE' });
      await fetchBridgeLatest(nodeId);
    } catch {
      // Ignore transient clear failures
    }
  };

  const applyParsedLog = (rawText: string, filename: string, fallbackNode: HardwareProfilerNodeId) => {
    const parsed = parseHardwareLogText(rawText, filename, fallbackNode);
    setImportNotice(
      parsed.warnings.length > 0 ? `${parsed.summary} ${parsed.warnings[0]}` : parsed.summary
    );
    if (parsed.samples.length > 0) {
      const detectedNode = parsed.samples[parsed.samples.length - 1].nodeId;
      setNodeId(detectedNode);
      setImportedHistory(parsed.samples.slice(-HISTORY_WINDOW));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    applyParsedLog(text, file.name, nodeId);
    e.target.value = '';
  };

  const bridgeBaseUrl =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:3000';
  const activeCollector = useMemo(
    () => generateCollectorScript(collectorTarget, bridgeBaseUrl),
    [collectorTarget, bridgeBaseUrl]
  );

  const handleCopyCollector = async () => {
    try {
      await navigator.clipboard.writeText(activeCollector.code);
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 1800);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  const handleDownloadCollector = () => {
    const blob = new Blob([activeCollector.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeCollector.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const vramSeries = useMemo(
    () =>
      activeHistory.map((h) =>
        h.vramTotalGb > 0 ? h.vramUsedGb ?? 0 : h.unifiedMemUsedGb
      ),
    [activeHistory]
  );
  const bwSeries = useMemo(() => activeHistory.map((h) => h.memoryBandwidthGbSec), [activeHistory]);
  const tempSeries = useMemo(() => activeHistory.map((h) => h.temperatureC), [activeHistory]);

  const bottleneckTone: Record<HardwareProfilerSample['bottleneck'], string> = {
    NOMINAL_IDLE: 'text-slate-600 dark:text-slate-400',
    COMPUTE_BOUND: 'text-sky-700 dark:text-sky-400',
    MEMORY_BANDWIDTH_BOUND: 'text-blue-700 dark:text-blue-400',
    VRAM_PRESSURE: 'text-amber-700 dark:text-amber-400',
    THERMAL_THROTTLED: 'text-rose-700 dark:text-rose-400',
  };

  return (
    <section
      data-testid="sia-hardware-profiler"
      aria-label="Real-Time Hardware Execution Profiler"
      className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg overflow-hidden"
    >
      {/* Top Toolbar */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                Real-Time Hardware Execution Profiler
              </h2>
              <span
                data-testid="hw-profiler-provenance"
                className="text-[11px] font-mono text-slate-500 dark:text-slate-400"
              >
                {latest
                  ? `${latest.provenanceClass}${latest.sourceLabel ? `:${latest.sourceLabel}` : ''} · ${latest.timestampLabel}`
                  : sourceMode === 'live_bridge'
                  ? 'LIVE_HTTP_BRIDGE · WAITING'
                  : 'IMPORTED_LOG_FILE · EMPTY'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Profile local VRAM, unified memory bandwidth &amp; thermal throttling via Simulation, Log Import, or Live HTTP Bridge.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Source Mode Segmented Switcher */}
          <div
            role="group"
            aria-label="Hardware telemetry data source"
            className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5 text-xs"
          >
            {(
              [
                { id: 'simulated', label: 'Simulated' },
                { id: 'imported', label: 'Import Log' },
                { id: 'live_bridge', label: 'Live Bridge' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-testid={`hw-source-${tab.id}`}
                onClick={() => setSourceMode(tab.id)}
                className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap ${
                  sourceMode === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-medium shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {onOpenBatchPareto && (
            <button
              type="button"
              data-testid="hw-open-batch-pareto-btn"
              onClick={onOpenBatchPareto}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-blue-600/70 bg-blue-50/70 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" />
              Batch Pareto
            </button>
          )}

          <button
            type="button"
            data-testid="hw-collectors-toggle-btn"
            aria-expanded={showCollectors}
            onClick={() => setShowCollectors((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap ${
              showCollectors
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            Collector Scripts
          </button>
        </div>
      </div>

      {/* Mode-Specific Control Strip */}
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select hardware node to profile"
            data-testid="hw-profiler-node-select"
            value={nodeId}
            onChange={(e) => handleSelectNode(e.target.value as HardwareProfilerNodeId)}
            className="px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          >
            {(Object.keys(HARDWARE_PROFILER_SPECS) as HardwareProfilerNodeId[]).map((id) => (
              <option key={id} value={id}>
                {HARDWARE_PROFILER_SPECS[id].shortLabel}
              </option>
            ))}
          </select>

          {sourceMode !== 'imported' && (
            <select
              aria-label="Select active model workload"
              data-testid="hw-profiler-workload-select"
              value={workload}
              onChange={(e) => handleSelectWorkload(e.target.value as HardwareExecutionWorkload)}
              className="px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              {(Object.keys(HARDWARE_WORKLOAD_LABELS) as HardwareExecutionWorkload[]).map((wk) => (
                <option key={wk} value={wk}>
                  {HARDWARE_WORKLOAD_LABELS[wk].label}
                </option>
              ))}
            </select>
          )}
        </div>

        {sourceMode === 'simulated' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="hw-profiler-toggle-btn"
              onClick={() => setIsRunning((r) => !r)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap ${
                isRunning
                  ? 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isRunning ? 'Live' : 'Paused'}
            </button>
            <button
              type="button"
              data-testid="hw-profiler-step-btn"
              onClick={() => {
                setIsRunning(false);
                stepTick(4);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <StepForward className="w-3.5 h-3.5" />
              +4s Soak
            </button>
            <button
              type="button"
              data-testid="hw-profiler-reset-btn"
              onClick={handleReset}
              aria-label="Reset profiler thermal soak"
              className="p-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {sourceMode === 'imported' && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.jsonl,.json,.log,.txt"
              onChange={handleFileUpload}
              className="hidden"
              aria-label="Upload hardware telemetry CSV or JSONL file"
            />
            <button
              type="button"
              data-testid="hw-import-file-btn"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
            >
              <FileUp className="w-3.5 h-3.5" />
              Upload CSV / JSONL
            </button>
            <button
              type="button"
              data-testid="hw-import-sample-nvidia-btn"
              onClick={() => applyParsedLog(SAMPLE_NVIDIA_SMI_CSV, 'rtx5070_nvidia_smi.csv', 'rtx5070')}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Load Sample nvidia-smi CSV
            </button>
            <button
              type="button"
              data-testid="hw-import-sample-m5-btn"
              onClick={() =>
                applyParsedLog(SAMPLE_M5_POWERMETRICS_JSONL, 'm5_powermetrics.jsonl', 'm5_unified')
              }
              className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Load Sample M5 JSONL
            </button>
          </div>
        )}

        {sourceMode === 'live_bridge' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
              POST /api/telemetry/ingest · {bridgeStatus.countsByNode[nodeId]} buffered ({bridgeStatus.totalIngested} total)
            </span>
            <button
              type="button"
              data-testid="hw-bridge-probe-btn"
              disabled={isProbing}
              onClick={handleSendLiveProbe}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
            >
              <Radio className="w-3.5 h-3.5" />
              {isProbing ? 'Sending...' : 'Send Live Probe'}
            </button>
            <button
              type="button"
              data-testid="hw-bridge-clear-btn"
              onClick={handleClearBridge}
              aria-label="Clear buffered live telemetry for selected node"
              className="p-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {sourceMode === 'imported' && importNotice && (
        <div
          data-testid="hw-import-notice"
          className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-mono text-emerald-800 dark:text-emerald-300"
        >
          {importNotice}
        </div>
      )}

      {sourceMode === 'live_bridge' && bridgeStatus.error && (
        <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-rose-50 dark:bg-rose-950/40 text-xs font-mono text-rose-700 dark:text-rose-300">
          Bridge connection warning: {bridgeStatus.error}
        </div>
      )}

      {/* Customizable Thermal & VRAM Alert Thresholds + Audio/Desktop Alert Controls */}
      <div
        data-testid="hw-alert-controls"
        className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 text-xs"
      >
        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 font-mono text-[11px] text-slate-600 dark:text-slate-300">
            <span>Thermal Alert</span>
            <input
              type="range"
              min={55}
              max={98}
              step={1}
              data-testid="hw-thermal-threshold-slider"
              aria-label="Thermal warning threshold slider in Celsius"
              value={customThermalLimitC}
              onChange={(e) => {
                const next = Math.max(55, Math.min(98, Number(e.target.value) || 80));
                setThermalThresholds((prev) => ({ ...prev, [nodeId]: next }));
                setAcknowledgedBreachKey(null);
              }}
              className="w-24 accent-rose-600"
            />
            <input
              type="number"
              min={55}
              max={98}
              data-testid="hw-thermal-threshold-input"
              aria-label="Thermal warning threshold in Celsius"
              value={customThermalLimitC}
              onChange={(e) => {
                const next = Math.max(55, Math.min(98, Number(e.target.value) || 80));
                setThermalThresholds((prev) => ({ ...prev, [nodeId]: next }));
                setAcknowledgedBreachKey(null);
              }}
              className="w-14 px-1.5 py-0.5 text-xs font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
            <span className="text-slate-400">°C</span>
          </label>

          <label className="inline-flex items-center gap-2 font-mono text-[11px] text-slate-600 dark:text-slate-300">
            <span>VRAM Alert</span>
            <input
              type="number"
              min={60}
              max={98}
              data-testid="hw-vram-threshold-input"
              aria-label="VRAM utilization alert threshold percent"
              value={customVramLimitPct}
              onChange={(e) => {
                const next = Math.max(60, Math.min(98, Number(e.target.value) || 90));
                setVramThresholds((prev) => ({ ...prev, [nodeId]: next }));
                setAcknowledgedBreachKey(null);
              }}
              className="w-14 px-1.5 py-0.5 text-xs font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            />
            <span className="text-slate-400">%</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="hw-alert-audio-toggle"
            aria-pressed={audioAlertsEnabled}
            onClick={() => setAudioAlertsEnabled((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium rounded-md border whitespace-nowrap ${
              audioAlertsEnabled
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                : 'border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400'
            }`}
          >
            {audioAlertsEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{audioAlertsEnabled ? 'Audio On' : 'Audio Muted'}</span>
          </button>

          <button
            type="button"
            data-testid="hw-alert-desktop-toggle"
            aria-pressed={desktopNotifyEnabled}
            onClick={() => void handleToggleDesktopNotify()}
            className={`inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium rounded-md border whitespace-nowrap ${
              desktopNotifyEnabled
                ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {desktopNotifyEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
            <span>{desktopNotifyEnabled ? 'Desktop Alerts On' : 'Desktop Alerts'}</span>
          </button>

          <button
            type="button"
            data-testid="hw-alert-test-btn"
            onClick={handleTriggerTestAlert}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/70 whitespace-nowrap"
          >
            <AlertTriangle className="w-3 h-3" />
            <span>Test Alert</span>
          </button>
        </div>
      </div>

      {desktopNotifyNote && (
        <div className="px-4 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-[11px] font-mono text-slate-500 dark:text-slate-400">
          {desktopNotifyNote}
        </div>
      )}

      {/* Visual Thermal / VRAM Threshold Breach Alert Banner */}
      {showVisualAlertBanner && (
        <div
          role="alert"
          data-testid="hw-alert-banner"
          className="px-4 py-2.5 border-b border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2 text-rose-800 dark:text-rose-200 font-medium">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span className="font-mono">
              {hasLiveBreach && latest ? (
                <>
                  THRESHOLD BREACH ({spec.shortLabel}):{' '}
                  {isCustomThermalBreached && (
                    <span>
                      Temp {latest.temperatureC.toFixed(1)} °C exceeds custom {customThermalLimitC} °C limit (+
                      {(latest.temperatureC - customThermalLimitC).toFixed(1)} °C)
                    </span>
                  )}
                  {isCustomThermalBreached && isCustomVramBreached && ' · '}
                  {isCustomVramBreached && latest.vramUtilizationPct !== null && (
                    <span>
                      VRAM {latest.vramUtilizationPct.toFixed(1)}% exceeds {customVramLimitPct}% cap
                    </span>
                  )}
                </>
              ) : (
                <>
                  ALERT TEST FIRED ({manualTestAlertAt}) · {spec.shortLabel} armed at {customThermalLimitC} °C /{' '}
                  {customVramLimitPct}% VRAM ({audioAlertsEnabled ? 'Web Audio chime played' : 'Audio muted'})
                </>
              )}
            </span>
          </div>
          <button
            type="button"
            data-testid="hw-alert-ack-btn"
            onClick={() => {
              setManualTestAlertAt(null);
              if (activeBreachKey) setAcknowledgedBreachKey(activeBreachKey);
            }}
            className="px-2.5 py-1 text-[11px] font-medium rounded border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950 whitespace-nowrap"
          >
            Acknowledge
          </button>
        </div>
      )}

      {/* 3 Instrument Panels or Honest Empty State */}
      {latest ? (
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
          {/* 1. Local VRAM / Unified Memory */}
          <div className="p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-400">
                <Cpu className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                {spec.memoryArchitecture === 'UNIFIED_APPLE_SILICON'
                  ? 'Unified GPU Pool'
                  : spec.vramTotalGb > 0
                  ? 'Local VRAM'
                  : 'Host RAM (No GPU VRAM)'}
              </span>
              <span
                data-testid="hw-profiler-vram"
                className={`font-mono tabular-nums font-semibold whitespace-nowrap ${
                  isCustomVramBreached
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {latest.vramUsedGb !== null
                  ? `${latest.vramUsedGb.toFixed(2)} / ${latest.vramTotalGb.toFixed(1)} GB (${latest.vramUtilizationPct?.toFixed(1)}%)`
                  : `N/A · Host ${latest.unifiedMemUsedGb.toFixed(1)} / ${spec.unifiedRamTotalGb} GB`}
              </span>
            </div>
            <Sparkline
              values={vramSeries}
              max={spec.vramTotalGb > 0 ? spec.vramTotalGb : spec.unifiedRamTotalGb}
              strokeClass={
                isCustomVramBreached
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-blue-600 dark:text-blue-400'
              }
              thresholdValue={
                spec.vramTotalGb > 0 ? spec.vramTotalGb * (customVramLimitPct / 100) : undefined
              }
            />
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500">
              <span>KV Cache: {latest.kvCacheGb.toFixed(2)} GB</span>
              <span>Host Pool: {latest.unifiedMemUsedGb.toFixed(1)} / {spec.unifiedRamTotalGb} GB</span>
            </div>
          </div>

          {/* 2. Memory Bandwidth & Token Throughput */}
          <div className="p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-400">
                <Gauge className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                {spec.memoryArchitecture === 'UNIFIED_APPLE_SILICON'
                  ? 'Unified Mem Bandwidth'
                  : 'Memory Bandwidth'}
              </span>
              <span
                data-testid="hw-profiler-bandwidth"
                className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap"
              >
                {latest.memoryBandwidthGbSec.toFixed(1)} / {latest.peakBandwidthGbSec} GB/s ({latest.bandwidthUtilizationPct.toFixed(0)}%)
              </span>
            </div>
            <Sparkline
              values={bwSeries}
              max={latest.peakBandwidthGbSec}
              strokeClass="text-emerald-600 dark:text-emerald-400"
            />
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500">
              <span>Throughput: {latest.decodeTokSec.toFixed(1)} tok/s</span>
              <span>Power: {latest.powerWatts.toFixed(1)} / {latest.powerCapWatts} W</span>
            </div>
          </div>

          {/* 3. Thermal & Clock Throttle Monitor */}
          <div className="p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-400">
                <Flame
                  className={`w-3.5 h-3.5 ${
                    latest.thermalThrottleActive || isCustomThermalBreached
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                />
                Thermal &amp; Throttles
              </span>
              <span
                data-testid="hw-profiler-thermal"
                className={`font-mono tabular-nums font-semibold whitespace-nowrap ${
                  latest.thermalThrottleActive || isCustomThermalBreached
                    ? 'text-rose-700 dark:text-rose-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {latest.temperatureC.toFixed(1)} °C ·{' '}
                {latest.thermalThrottleActive
                  ? `THROTTLED -${latest.clockThrottlePct.toFixed(1)}%`
                  : isCustomThermalBreached
                  ? `ALERT >= ${customThermalLimitC}°C`
                  : 'NOMINAL'}
              </span>
            </div>
            <Sparkline
              values={tempSeries}
              max={100}
              strokeClass={
                latest.thermalThrottleActive || isCustomThermalBreached
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-amber-600 dark:text-amber-400'
              }
              thresholdValue={customThermalLimitC}
            />
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500">
              <span>
                Clock: {latest.effectiveClockMhz} / {latest.baseClockMhz} MHz
              </span>
              <span>Alert: {customThermalLimitC} °C (HW {latest.thermalThrottleTempC} °C)</span>
            </div>
          </div>
        </div>
      ) : (
        <div
          data-testid="hw-profiler-empty-state"
          className="px-6 py-8 text-center space-y-2 bg-slate-50/40 dark:bg-slate-950/30"
        >
          <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {sourceMode === 'live_bridge'
              ? `Waiting for live HTTP telemetry on ${spec.shortLabel}`
              : 'No hardware telemetry log loaded yet'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
            {sourceMode === 'live_bridge'
              ? 'Run one of the local collector scripts targeting POST /api/telemetry/ingest, or click "Send Live Probe" above to verify the full Express bridge round-trip.'
              : 'Upload an nvidia-smi CSV, Apple Silicon powermetrics JSONL, or generic telemetry CSV file—or load one of the built-in sample traces above.'}
          </p>
        </div>
      )}

      {/* Copy-Paste Local Collector Scripts Drawer */}
      {showCollectors && (
        <div
          data-testid="hw-collectors-drawer"
          className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'rtx5070_nvidia_smi', label: 'RTX 5070 (nvidia-smi)' },
                  { id: 'm5_powermetrics', label: 'Apple M5 (powermetrics)' },
                  { id: 'hp_slim_cpu', label: 'HP Slim CPU (/proc)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`hw-collector-tab-${item.id}`}
                  onClick={() => setCollectorTarget(item.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap ${
                    collectorTarget === item.id
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyCollector}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                {copiedScript ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedScript ? 'Copied' : 'Copy Script'}
              </button>
              <button
                type="button"
                onClick={handleDownloadCollector}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download {activeCollector.filename}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
            <span>
              {activeCollector.title} · {activeCollector.osLabel}
            </span>
            <span>Run: {activeCollector.runCommand}</span>
          </div>

          <pre className="p-3 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[11px] font-mono text-slate-800 dark:text-slate-200 overflow-x-auto max-h-56 leading-relaxed">
            <code>{activeCollector.code}</code>
          </pre>
        </div>
      )}

      {/* Diagnostic Footer Strip */}
      <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <div className="flex flex-wrap items-center gap-3">
          <span>
            <span className="text-slate-500">Diagnosis: </span>
            <strong
              data-testid="hw-profiler-bottleneck"
              className={latest ? bottleneckTone[latest.bottleneck] : 'text-slate-500'}
            >
              {latest ? latest.bottleneck : 'AWAITING_TELEMETRY'}
            </strong>
          </span>
          <span className="text-slate-500">|</span>
          <span className="text-slate-600 dark:text-slate-400">{spec.coolingProfile}</span>
        </div>
        <span className="text-slate-500">
          {sourceMode === 'live_bridge'
            ? `Live HTTP Bridge (${bridgeStatus.lastIngestAt ? `last ingest ${bridgeStatus.lastIngestAt.slice(11, 19)}Z` : 'ready'})`
            : sourceMode === 'imported'
            ? `Imported local hardware log (${importedHistory.length} frames)`
            : 'Simulated hardware profile · switch to Import Log or Live Bridge for host telemetry'}
        </span>
      </div>
    </section>
  );
};
