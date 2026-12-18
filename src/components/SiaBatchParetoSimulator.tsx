import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Layers,
  Play,
  RotateCcw,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import {
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  DEFAULT_SIA_PARETO_CONSTRAINTS,
  HARDWARE_WORKLOAD_LABELS,
  SIA_BATCH_HARDWARE_PROFILES,
  SIA_PARETO_CONSTRAINT_PRESETS,
  runSiaBatchParetoSimulation,
  type HardwareExecutionWorkload,
  type SiaBatchProfileId,
  type SiaBatchTargetResult,
  type SiaParetoConstraints,
} from '../engine/sia';

import type { AppliedFoundryPreset } from '../engine/closedLoop';

type ChartAxisMode = 'latency_vs_throughput' | 'energy_vs_throughput';

const ALL_PROFILE_IDS: SiaBatchProfileId[] = SIA_BATCH_HARDWARE_PROFILES.map((p) => p.id);

export interface SiaBatchParetoSimulatorProps {
  appliedFoundryPreset?: AppliedFoundryPreset | null;
}

export const SiaBatchParetoSimulator: React.FC<SiaBatchParetoSimulatorProps> = ({
  appliedFoundryPreset = null,
}) => {
  const [selectedIds, setSelectedIds] = useState<SiaBatchProfileId[]>(ALL_PROFILE_IDS);
  const [workload, setWorkload] = useState<HardwareExecutionWorkload>(
    () => appliedFoundryPreset?.siaWorkload ?? 'decode_int4_awq'
  );
  const [modelFootprintGb, setModelFootprintGb] = useState<number>(
    () => appliedFoundryPreset?.siaModelFootprintGb ?? 7.4
  );
  const [soakTicks, setSoakTicks] = useState<number>(12);
  const [seed, setSeed] = useState<number>(42);
  const [constraints, setConstraints] = useState<SiaParetoConstraints>(() =>
    appliedFoundryPreset
      ? { ...appliedFoundryPreset.siaConstraints }
      : { ...DEFAULT_SIA_PARETO_CONSTRAINTS }
  );
  const [chartMode, setChartMode] = useState<ChartAxisMode>('latency_vs_throughput');
  const [runCounter, setRunCounter] = useState<number>(1);
  const [exportReceipt, setExportReceipt] = useState<string | null>(null);
  const lastPresetHashRef = useRef<string | null>(appliedFoundryPreset?.presetSha256 ?? null);

  useEffect(() => {
    if (
      !appliedFoundryPreset ||
      appliedFoundryPreset.presetSha256 === lastPresetHashRef.current
    ) {
      return;
    }
    lastPresetHashRef.current = appliedFoundryPreset.presetSha256;
    setWorkload(appliedFoundryPreset.siaWorkload);
    setModelFootprintGb(appliedFoundryPreset.siaModelFootprintGb);
    setConstraints({ ...appliedFoundryPreset.siaConstraints });
  }, [appliedFoundryPreset]);

  const simResult = useMemo(
    () =>
      runSiaBatchParetoSimulation({
        targetProfileIds: selectedIds,
        workload,
        modelFootprintGb,
        soakTicks,
        constraints,
        seed,
      }),
    [selectedIds, workload, modelFootprintGb, soakTicks, constraints, seed]
  );

  const toggleProfile = (id: SiaBatchProfileId) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev; // Keep at least 1 hardware target selected
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  const handleRunBatchSweep = () => {
    setRunCounter((c) => c + 1);
    setSoakTicks((prev) => (prev >= 24 ? 8 : prev + 4));
    setSeed((s) => s + 1);
  };

  const handleReset = () => {
    setSelectedIds(ALL_PROFILE_IDS);
    setWorkload('decode_int4_awq');
    setModelFootprintGb(7.4);
    setSoakTicks(12);
    setSeed(42);
    setConstraints({ ...DEFAULT_SIA_PARETO_CONSTRAINTS });
    setRunCounter(1);
    setExportReceipt(null);
  };

  const handleExportReport = (format: 'json' | 'csv') => {
    let content = '';
    let mime = 'application/json;charset=utf-8';
    const shortHash = simResult.simulationSha256.slice(0, 8);
    let filename = `sia_batch_pareto_${shortHash}.json`;

    if (format === 'json') {
      content = JSON.stringify(
        {
          schema_version: 'SIA-F1-BATCH-PARETO-SIM-v1',
          generated_at: new Date().toISOString(),
          ...simResult,
        },
        null,
        2
      );
    } else {
      mime = 'text/csv;charset=utf-8';
      filename = `sia_batch_pareto_${shortHash}.csv`;
      const headers = [
        'profile_id',
        'profile_name',
        'pareto_status',
        'accuracy_pct',
        'latency_ms',
        'throughput_tok_s',
        'memory_required_gb',
        'safe_pool_gb',
        'energy_j_per_1k',
        'temp_c',
        'throttle_pct',
        'reliability_pct',
        'cost_usd_per_1m',
        'violations',
      ];
      const rows = simResult.results.map((r) =>
        [
          r.profileId,
          `"${r.profileName.replace(/"/g, '""')}"`,
          r.paretoStatus,
          r.accuracyPct,
          r.latencyMs,
          r.throughputTokSec,
          r.memoryRequiredGb,
          r.safeMemoryPoolGb,
          r.energyJoulesPer1k,
          r.temperatureC,
          r.thermalThrottlePct,
          r.reliabilityPct,
          r.costUsdPer1M,
          `"${r.violations.join('; ').replace(/"/g, '""')}"`,
        ].join(',')
      );
      content = [headers.join(','), ...rows].join('\n') + '\n';
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    setExportReceipt(
      `Exported ${filename} (${simResult.targetsEvaluated} targets · ${simResult.paretoOptimalCount} Pareto-optimal · SHA-256 ${shortHash}…)`
    );
  };

  const chartPoints = useMemo(
    () =>
      simResult.results.map((r) => ({
        ...r,
        x: chartMode === 'latency_vs_throughput' ? r.latencyMs : r.energyJoulesPer1k,
        y: r.throughputTokSec,
        z: Math.max(80, Math.round(r.memoryRequiredGb * 18)),
      })),
    [simResult.results, chartMode]
  );

  const statusColorHex = (status: SiaBatchTargetResult['paretoStatus']): string => {
    if (status === 'PARETO_OPTIMAL') return '#10b981';
    if (status === 'DOMINATED_FEASIBLE') return '#0ea5e9';
    return '#f43f5e';
  };

  const statusTextClass = (status: SiaBatchTargetResult['paretoStatus']): string => {
    if (status === 'PARETO_OPTIMAL') return 'text-emerald-700 dark:text-emerald-400 font-semibold';
    if (status === 'DOMINATED_FEASIBLE') return 'text-sky-700 dark:text-sky-400 font-semibold';
    return 'text-rose-700 dark:text-rose-400 font-semibold';
  };

  const statusLabel = (status: SiaBatchTargetResult['paretoStatus']): string => {
    if (status === 'PARETO_OPTIMAL') return 'PARETO OPTIMAL';
    if (status === 'DOMINATED_FEASIBLE') return 'DOMINATED (FEASIBLE)';
    return 'VIOLATED';
  };

  return (
    <div data-testid="sia-batch-pareto-simulator" className="space-y-5">
      {/* Configuration & Multi-Target Hardware Selector */}
      <section className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Multi-Target Hardware Batch Simulator vs Pareto Optimization Constraints
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Simultaneously evaluates selected hardware profiles under sustained thermal soak against all 7 SIA-F1 Pareto objectives (Accuracy, Latency, Throughput, Memory, Energy, Reliability, Cost).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="sia-batch-run-btn"
              onClick={handleRunBatchSweep}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Run Soak Sweep (+4s)</span>
            </button>
            <button
              type="button"
              data-testid="sia-batch-export-csv-btn"
              onClick={() => handleExportReport('csv')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              data-testid="sia-batch-export-json-btn"
              onClick={() => handleExportReport('json')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>JSON</span>
            </button>
            <button
              type="button"
              data-testid="sia-batch-reset-btn"
              onClick={handleReset}
              aria-label="Reset batch simulation parameters"
              className="p-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Target Profile Multi-Selector */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              Hardware Target Profiles ({selectedIds.length} of {SIA_BATCH_HARDWARE_PROFILES.length} selected)
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="sia-batch-select-all"
                onClick={() => setSelectedIds(ALL_PROFILE_IDS)}
                className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                All 6 Profiles
              </button>
              <button
                type="button"
                data-testid="sia-batch-select-local"
                onClick={() => setSelectedIds(['rtx5070', 'm5_unified', 'hp_slim'])}
                className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                Core Local Fleet (3)
              </button>
              <button
                type="button"
                data-testid="sia-batch-select-highvram"
                onClick={() => setSelectedIds(['rtx5090_workstation', 'm4_max_64g', 'gcp_burst_l40s'])}
                className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                High-VRAM Tier (3)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {SIA_BATCH_HARDWARE_PROFILES.map((prof) => {
              const checked = selectedIds.includes(prof.id);
              const onlyLeft = checked && selectedIds.length <= 1;
              return (
                <label
                  key={prof.id}
                  className={`flex items-start gap-2.5 p-3 rounded-md border text-xs cursor-pointer transition-colors ${
                    checked
                      ? 'border-blue-500/80 dark:border-blue-600/80 bg-blue-50/40 dark:bg-blue-950/25'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 opacity-70 hover:opacity-100'
                  }`}
                >
                  <input
                    type="checkbox"
                    data-testid={`sia-batch-target-${prof.id}`}
                    checked={checked}
                    disabled={onlyLeft}
                    onChange={() => toggleProfile(prof.id)}
                    className="mt-0.5 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {prof.name}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                      {prof.safeMemoryPoolGb}G safe · {prof.peakBandwidthGbSec} GB/s · {prof.powerCapWatts} W
                      {prof.costUsdPer1M > 0 ? ` · $${prof.costUsdPer1M.toFixed(2)}/1M` : ' · $0/1M'}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {prof.runtimeStack}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Workload & Pareto Optimization Constraint Bounds */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
              <span>Workload &amp; Pareto Optimization Constraints</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {SIA_PARETO_CONSTRAINT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`sia-batch-preset-${preset.id}`}
                  onClick={() => setConstraints({ ...preset.constraints })}
                  className="px-2.5 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 text-xs">
            <label className="block col-span-2 sm:col-span-2 lg:col-span-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Workload</span>
              <select
                data-testid="sia-batch-workload-select"
                value={workload}
                onChange={(e) => setWorkload(e.target.value as HardwareExecutionWorkload)}
                className="mt-1 w-full px-2.5 py-1.5 font-mono text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                {(Object.keys(HARDWARE_WORKLOAD_LABELS) as HardwareExecutionWorkload[]).map((wk) => (
                  <option key={wk} value={wk}>
                    {HARDWARE_WORKLOAD_LABELS[wk].label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Model Footprint (GB)</span>
              <input
                type="number"
                step={0.5}
                min={2}
                max={42}
                data-testid="sia-batch-footprint-input"
                value={modelFootprintGb}
                onChange={(e) => setModelFootprintGb(Math.max(2, Math.min(42, Number(e.target.value) || 7.4)))}
                className="mt-1 w-full px-2.5 py-1.5 font-mono tabular-nums text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Thermal Soak (sec)</span>
              <input
                type="number"
                min={0}
                max={60}
                data-testid="sia-batch-soak-input"
                value={soakTicks}
                onChange={(e) => setSoakTicks(Math.max(0, Math.min(60, Number(e.target.value) || 0)))}
                className="mt-1 w-full px-2.5 py-1.5 font-mono tabular-nums text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Max Latency (ms)</span>
              <input
                type="number"
                step={1}
                min={5}
                max={500}
                data-testid="sia-batch-max-latency-input"
                value={constraints.maxLatencyMs}
                onChange={(e) =>
                  setConstraints((c) => ({ ...c, maxLatencyMs: Math.max(5, Number(e.target.value) || 45) }))
                }
                className="mt-1 w-full px-2.5 py-1.5 font-mono tabular-nums text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Min Throughput (tok/s)</span>
              <input
                type="number"
                step={5}
                min={1}
                max={300}
                data-testid="sia-batch-min-tok-input"
                value={constraints.minThroughputTokSec}
                onChange={(e) =>
                  setConstraints((c) => ({ ...c, minThroughputTokSec: Math.max(1, Number(e.target.value) || 40) }))
                }
                className="mt-1 w-full px-2.5 py-1.5 font-mono tabular-nums text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Max Memory Cap (GB)</span>
              <input
                type="number"
                step={1}
                min={4}
                max={64}
                data-testid="sia-batch-max-mem-input"
                value={constraints.maxMemoryGb}
                onChange={(e) =>
                  setConstraints((c) => ({ ...c, maxMemoryGb: Math.max(4, Number(e.target.value) || 24) }))
                }
                className="mt-1 w-full px-2.5 py-1.5 font-mono tabular-nums text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Max Energy (J/1k)</span>
              <input
                type="number"
                step={100}
                min={150}
                max={6000}
                data-testid="sia-batch-max-energy-input"
                value={constraints.maxEnergyJoulesPer1k}
                onChange={(e) =>
                  setConstraints((c) => ({
                    ...c,
                    maxEnergyJoulesPer1k: Math.max(150, Number(e.target.value) || 2600),
                  }))
                }
                className="mt-1 w-full px-2.5 py-1.5 font-mono tabular-nums text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Max Temp (°C)</span>
              <input
                type="number"
                step={1}
                min={55}
                max={99}
                data-testid="sia-batch-max-temp-input"
                value={constraints.maxTempC}
                onChange={(e) =>
                  setConstraints((c) => ({ ...c, maxTempC: Math.max(55, Number(e.target.value) || 88) }))
                }
                className="mt-1 w-full px-2.5 py-1.5 font-mono tabular-nums text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Max Cost ($/1M tok)</span>
              <input
                type="number"
                step={0.05}
                min={0}
                max={2}
                data-testid="sia-batch-max-cost-input"
                value={constraints.maxCostUsdPer1M}
                onChange={(e) =>
                  setConstraints((c) => ({ ...c, maxCostUsdPer1M: Math.max(0, Number(e.target.value) || 0) }))
                }
                className="mt-1 w-full px-2.5 py-1.5 font-mono tabular-nums text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Min Accuracy (%)</span>
              <input
                type="number"
                step={0.1}
                min={80}
                max={95}
                data-testid="sia-batch-min-acc-input"
                value={constraints.minAccuracyPct}
                onChange={(e) =>
                  setConstraints((c) => ({ ...c, minAccuracyPct: Math.max(80, Number(e.target.value) || 90) }))
                }
                className="mt-1 w-full px-2.5 py-1.5 font-mono tabular-nums text-xs rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>
        </div>

        {exportReceipt && (
          <div
            data-testid="sia-batch-export-receipt"
            className="px-3 py-2 rounded-md border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-mono text-emerald-800 dark:text-emerald-300"
          >
            {exportReceipt}
          </div>
        )}
      </section>

      {/* 4-Metric Batch Summary Strip */}
      <div
        data-testid="sia-batch-summary-strip"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Targets Simulated</div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50 mt-1">
            {simResult.targetsEvaluated} · Run #{runCounter}
          </div>
          <div className="text-[11px] font-mono text-slate-500 mt-1">
            Soak T+{simResult.soakTicks}s · {simResult.modelFootprintGb.toFixed(1)} GB footprint
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Constraint Pass / Violated</div>
          <div className="text-xl font-bold font-mono tabular-nums mt-1">
            <span className="text-emerald-700 dark:text-emerald-400">{simResult.feasibleCount} pass</span>
            <span className="text-slate-400 mx-1.5">/</span>
            <span className="text-rose-700 dark:text-rose-400">{simResult.violatedCount} fail</span>
          </div>
          <div className="text-[11px] font-mono text-slate-500 mt-1">
            Pre-load OOM, thermal, energy &amp; latency gated
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Pareto-Optimal Frontier</div>
          <div
            data-testid="sia-batch-pareto-count"
            className="text-xl font-bold font-mono tabular-nums text-blue-700 dark:text-blue-400 mt-1"
          >
            {simResult.paretoOptimalCount} non-dominated
          </div>
          <div className="text-[11px] font-mono text-slate-500 mt-1">
            Exact 7-objective dominance check
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Top Recommended Target</div>
          <div
            data-testid="sia-batch-winner"
            className="text-sm font-bold text-slate-900 dark:text-slate-50 mt-1.5 truncate"
            title={simResult.recommendedProfileName}
          >
            {simResult.recommendedProfileName}
          </div>
          <div className="text-[11px] font-mono text-slate-500 mt-1">
            Digest: {simResult.simulationSha256.slice(0, 14)}…
          </div>
        </div>
      </div>

      {/* Interactive 2D Pareto Frontier Plot */}
      <section className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Live Pareto Frontier Projection ({chartMode === 'latency_vs_throughput' ? 'Latency ms vs Throughput tok/s' : 'Energy J/1k vs Throughput tok/s'})
            </h3>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1">
              <span className="text-emerald-700 dark:text-emerald-400">Green: Pareto Optimal</span>
              <span aria-hidden="true">·</span>
              <span className="text-sky-700 dark:text-sky-400">Blue: Dominated Feasible</span>
              <span aria-hidden="true">·</span>
              <span className="text-rose-700 dark:text-rose-400">Red: Constraint Violated</span>
            </div>
          </div>

          <div
            role="group"
            aria-label="Pareto chart axis projection"
            className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5 text-xs"
          >
            <button
              type="button"
              data-testid="sia-batch-axis-latency"
              onClick={() => setChartMode('latency_vs_throughput')}
              className={`px-2.5 py-1 rounded whitespace-nowrap ${
                chartMode === 'latency_vs_throughput'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-medium'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Latency vs Tok/s
            </button>
            <button
              type="button"
              data-testid="sia-batch-axis-energy"
              onClick={() => setChartMode('energy_vs_throughput')}
              className={`px-2.5 py-1 rounded whitespace-nowrap ${
                chartMode === 'energy_vs_throughput'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-medium'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Energy vs Tok/s
            </button>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 12, right: 24, bottom: 18, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
              <XAxis
                type="number"
                dataKey="x"
                name={chartMode === 'latency_vs_throughput' ? 'Latency' : 'Energy'}
                unit={chartMode === 'latency_vs_throughput' ? ' ms' : ' J'}
                tick={{ fontSize: 11, fill: '#94a3b8' }}
              />
              <YAxis
                type="number"
                dataKey="y"
                name="Throughput"
                unit=" tok/s"
                tick={{ fontSize: 11, fill: '#94a3b8' }}
              />
              <ZAxis type="number" dataKey="z" range={[90, 260]} />
              <ReferenceLine
                x={
                  chartMode === 'latency_vs_throughput'
                    ? constraints.maxLatencyMs
                    : constraints.maxEnergyJoulesPer1k
                }
                stroke="#f59e0b"
                strokeDasharray="4 4"
                label={{
                  value:
                    chartMode === 'latency_vs_throughput'
                      ? `Max ${constraints.maxLatencyMs}ms`
                      : `Max ${constraints.maxEnergyJoulesPer1k}J`,
                  position: 'insideTopRight',
                  fill: '#f59e0b',
                  fontSize: 10,
                }}
              />
              <ReferenceLine
                y={constraints.minThroughputTokSec}
                stroke="#38bdf8"
                strokeDasharray="4 4"
                label={{
                  value: `Min ${constraints.minThroughputTokSec} tok/s`,
                  position: 'insideBottomRight',
                  fill: '#38bdf8',
                  fontSize: 10,
                }}
              />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const pt = payload[0].payload as SiaBatchTargetResult;
                  return (
                    <div className="rounded-md border border-slate-700 bg-slate-900/95 px-3 py-2 text-xs text-slate-100 shadow-lg space-y-1">
                      <div className="font-semibold">{pt.profileName}</div>
                      <div className="font-mono text-[11px] text-slate-300">
                        {pt.throughputTokSec} tok/s · {pt.latencyMs} ms · {pt.energyJoulesPer1k} J/1k
                      </div>
                      <div className="font-mono text-[11px] text-slate-400">
                        Mem {pt.memoryRequiredGb}/{pt.safeMemoryPoolGb} GB · Temp {pt.temperatureC} °C · ${pt.costUsdPer1M.toFixed(2)}/1M
                      </div>
                      <div className={`font-mono text-[11px] ${statusTextClass(pt.paretoStatus)}`}>
                        {statusLabel(pt.paretoStatus)}
                      </div>
                    </div>
                  );
                }}
              />
              <Scatter name="Hardware Targets" data={chartPoints}>
                {chartPoints.map((entry) => (
                  <Cell key={entry.profileId} fill={statusColorHex(entry.paretoStatus)} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Full 7-Objective + Thermal Comparison Matrix */}
      <section className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Batch Hardware Evaluation Matrix (All 7 Pareto Objectives + Thermal Guard)
          </h3>
          <span className="text-xs font-mono text-slate-500">
            Sorted: Pareto-Optimal → Dominated Feasible → Violated
          </span>
        </div>

        <div className="overflow-x-auto">
          <table data-testid="sia-batch-results-table" className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-950 text-[11px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-2.5 font-medium">Hardware Target</th>
                <th className="px-3 py-2.5 font-medium whitespace-nowrap">Pareto Verdict</th>
                <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Acc</th>
                <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Latency</th>
                <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Tok/s</th>
                <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Mem / Pool</th>
                <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Energy</th>
                <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Temp</th>
                <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Cost/1M</th>
                <th className="px-4 py-2.5 font-medium">Constraint Audit / Dominance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {simResult.results.map((row) => (
                <tr
                  key={row.profileId}
                  data-testid={`sia-batch-row-${row.profileId}`}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {row.profileName}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {row.runtimeStack}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-mono whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1 ${statusTextClass(row.paretoStatus)}`}>
                      {row.passesConstraints ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      {statusLabel(row.paretoStatus)}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                    {row.accuracyPct.toFixed(1)}%
                  </td>
                  <td
                    className={`px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap ${
                      row.latencyMs > constraints.maxLatencyMs
                        ? 'text-rose-700 dark:text-rose-400 font-semibold'
                        : ''
                    }`}
                  >
                    {row.latencyMs.toFixed(1)} ms
                  </td>
                  <td
                    className={`px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap ${
                      row.throughputTokSec < constraints.minThroughputTokSec
                        ? 'text-rose-700 dark:text-rose-400 font-semibold'
                        : ''
                    }`}
                  >
                    {row.throughputTokSec.toFixed(1)}
                  </td>
                  <td
                    className={`px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap ${
                      row.memoryRequiredGb > row.safeMemoryPoolGb ||
                      row.memoryRequiredGb > constraints.maxMemoryGb
                        ? 'text-rose-700 dark:text-rose-400 font-semibold'
                        : ''
                    }`}
                  >
                    {row.memoryRequiredGb.toFixed(1)} / {row.safeMemoryPoolGb.toFixed(1)}G
                  </td>
                  <td
                    className={`px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap ${
                      row.energyJoulesPer1k > constraints.maxEnergyJoulesPer1k
                        ? 'text-rose-700 dark:text-rose-400 font-semibold'
                        : ''
                    }`}
                  >
                    {row.energyJoulesPer1k} J
                  </td>
                  <td
                    className={`px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap ${
                      row.temperatureC > constraints.maxTempC
                        ? 'text-rose-700 dark:text-rose-400 font-semibold'
                        : row.thermalThrottlePct > 0
                        ? 'text-amber-700 dark:text-amber-400'
                        : ''
                    }`}
                  >
                    {row.temperatureC.toFixed(1)} °C
                    {row.thermalThrottlePct > 0 ? ` (-${row.thermalThrottlePct}%)` : ''}
                  </td>
                  <td
                    className={`px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap ${
                      row.costUsdPer1M > constraints.maxCostUsdPer1M
                        ? 'text-rose-700 dark:text-rose-400 font-semibold'
                        : ''
                    }`}
                  >
                    ${row.costUsdPer1M.toFixed(2)}
                  </td>
                  <td className="px-4 py-2.5 text-[11px] max-w-xs">
                    {row.violations.length > 0 ? (
                      <div className="text-rose-700 dark:text-rose-300 space-y-0.5">
                        {row.violations.map((v) => (
                          <div key={v}>• {v}</div>
                        ))}
                      </div>
                    ) : row.dominatedBy.length > 0 ? (
                      <span className="text-sky-700 dark:text-sky-300">
                        Passes all constraints · dominated by {row.dominatedBy.join(', ')}
                      </span>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-300">
                        Non-dominated Pareto frontier member · Utility {row.compositeUtility.toFixed(1)}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
