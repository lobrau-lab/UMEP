import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity } from 'lucide-react';
import type { UaiTelemetryPoint, UaiTelemetrySeries } from '../engine/uai';

export interface UaiLatencyCryptoChartProps {
  series: UaiTelemetrySeries;
  isStreaming: boolean;
}

type CryptoAxisMode = 'speed_ops' | 'verify_ms';
type WindowMode = 'all' | 'recent_10';

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: UaiTelemetryPoint }>;
}

const TelemetryTooltip: React.FC<ChartTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  const statusTone =
    pt.httpStatus === 201 || pt.httpStatus === 200
      ? 'text-emerald-700 dark:text-emerald-400'
      : pt.httpStatus === 409
      ? 'text-amber-700 dark:text-amber-400'
      : 'text-rose-700 dark:text-rose-400';

  return (
    <div className="rounded-md border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-3 py-2.5 shadow-sm text-xs space-y-1.5 min-w-[230px]">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-1">
        <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
          {pt.label} · {pt.eventKind}
        </span>
        <span className={`font-mono font-semibold tabular-nums ${statusTone}`}>
          HTTP {pt.httpStatus}
        </span>
      </div>
      <div className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
        {pt.taskId} (att {pt.attemptId}) · {pt.stageReached}
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 pt-0.5 font-mono tabular-nums text-[11px]">
        <span className="text-slate-500 dark:text-slate-400">Exec Latency</span>
        <span className="text-right font-semibold text-blue-700 dark:text-blue-400">
          {pt.executionLatencyMs.toFixed(1)} ms
        </span>
        <span className="text-slate-500 dark:text-slate-400">Crypto Speed</span>
        <span className="text-right font-semibold text-emerald-700 dark:text-emerald-400">
          {pt.cryptoVerifySpeedOps.toFixed(1)} verif/s
        </span>
        <span className="text-slate-500 dark:text-slate-400">SHA-256 Verify</span>
        <span className="text-right text-slate-800 dark:text-slate-200">
          {pt.cryptoVerifyMs.toFixed(2)} ms
        </span>
        <span className="text-slate-500 dark:text-slate-400">Digest</span>
        <span className="text-right text-slate-600 dark:text-slate-300">{pt.digestShort}…</span>
      </div>
    </div>
  );
};

export const UaiLatencyCryptoChart: React.FC<UaiLatencyCryptoChartProps> = ({
  series,
  isStreaming,
}) => {
  const [cryptoAxisMode, setCryptoAxisMode] = useState<CryptoAxisMode>('speed_ops');
  const [windowMode, setWindowMode] = useState<WindowMode>('all');
  const [showSlaLine, setShowSlaLine] = useState<boolean>(true);

  const visiblePoints = useMemo(() => {
    if (windowMode === 'recent_10' && series.points.length > 10) {
      return series.points.slice(-10);
    }
    return series.points;
  }, [series.points, windowMode]);

  const { summary } = series;

  return (
    <section
      data-testid="uai-telemetry-chart-panel"
      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
    >
      {/* Header & Interactive Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Execution Latency &amp; Cryptographic Verification Speed Stream
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time dual-axis telemetry plotting tool/WAL execution latency (ms) against SHA-256
            canonical digest verification throughput ({cryptoAxisMode === 'speed_ops' ? 'verif/s' : 'ms'}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Right-axis metric toggle */}
          <div
            role="group"
            aria-label="Cryptographic verification axis metric"
            className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5 text-[11px]"
          >
            <button
              type="button"
              data-testid="uai-chart-mode-speed"
              onClick={() => setCryptoAxisMode('speed_ops')}
              className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap shrink-0 ${
                cryptoAxisMode === 'speed_ops'
                  ? 'bg-emerald-600 text-white font-medium'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Verify Speed (verif/s)
            </button>
            <button
              type="button"
              data-testid="uai-chart-mode-ms"
              onClick={() => setCryptoAxisMode('verify_ms')}
              className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap shrink-0 ${
                cryptoAxisMode === 'verify_ms'
                  ? 'bg-emerald-600 text-white font-medium'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Verify Duration (ms)
            </button>
          </div>

          {/* Window toggle */}
          <div
            role="group"
            aria-label="Telemetry timeline window"
            className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5 text-[11px]"
          >
            <button
              type="button"
              data-testid="uai-chart-window-all"
              onClick={() => setWindowMode('all')}
              className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap shrink-0 ${
                windowMode === 'all'
                  ? 'bg-blue-700 text-white font-medium'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              All ({summary.pointCount})
            </button>
            <button
              type="button"
              data-testid="uai-chart-window-recent"
              onClick={() => setWindowMode('recent_10')}
              className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap shrink-0 ${
                windowMode === 'recent_10'
                  ? 'bg-blue-700 text-white font-medium'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Last 10
            </button>
          </div>

          <button
            type="button"
            data-testid="uai-chart-sla-toggle"
            aria-pressed={showSlaLine}
            onClick={() => setShowSlaLine((v) => !v)}
            className={`px-2.5 py-1.5 text-[11px] font-mono tabular-nums rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              showSlaLine
                ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            SLA {summary.slaThresholdMs}ms {showSlaLine ? 'On' : 'Off'}
          </button>
        </div>
      </div>

      {/* Inline 4-Metric Telemetry Strip */}
      <div
        data-testid="uai-telemetry-kpi-strip"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1 border-t border-slate-100 dark:border-slate-800/80"
      >
        <div className="pt-2">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Latest / Avg Exec Latency
          </div>
          <div className="text-base font-bold font-mono tabular-nums text-blue-700 dark:text-blue-400 mt-0.5">
            {summary.latestExecutionLatencyMs.toFixed(1)} ms{' '}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              / {summary.avgExecutionLatencyMs.toFixed(1)} ms
            </span>
          </div>
        </div>

        <div className="pt-2">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            P95 Latency · SLA Breaches
          </div>
          <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
            {summary.p95ExecutionLatencyMs.toFixed(1)} ms{' '}
            <span
              className={`text-xs font-normal ${
                summary.slaBreachCount > 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              · {summary.slaBreachCount} &gt; {summary.slaThresholdMs}ms
            </span>
          </div>
        </div>

        <div className="pt-2">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Latest / Avg Crypto Speed
          </div>
          <div className="text-base font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
            {summary.latestCryptoVerifySpeedOps.toFixed(0)} verif/s{' '}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              / {summary.avgCryptoVerifySpeedOps.toFixed(0)} avg
            </span>
          </div>
        </div>

        <div className="pt-2">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Avg SHA-256 Verify · Samples
          </div>
          <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
            {summary.avgCryptoVerifyMs.toFixed(2)} ms{' '}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              · {summary.pointCount} pts ({summary.liveFrameCount} live)
            </span>
          </div>
        </div>
      </div>

      {/* Streaming Recharts Dual-Axis Line Graph */}
      <div
        data-testid="uai-telemetry-chart-canvas"
        className="w-full h-[260px] pt-1"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={visiblePoints}
            margin={{ top: 10, right: 16, left: 4, bottom: 4 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(148, 163, 184, 0.24)"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: '#64748b', fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={{ stroke: 'rgba(148, 163, 184, 0.35)' }}
              tickLine={false}
            />
            <YAxis
              yAxisId="latency"
              orientation="left"
              tick={{ fontSize: 11, fill: '#2563eb', fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={false}
              tickLine={false}
              width={56}
              tickFormatter={(v: number) => `${v}ms`}
            />
            <YAxis
              yAxisId="crypto"
              orientation="right"
              tick={{ fontSize: 11, fill: '#059669', fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={false}
              tickLine={false}
              width={66}
              tickFormatter={(v: number) =>
                cryptoAxisMode === 'speed_ops' ? `${Math.round(v)}/s` : `${v.toFixed(1)}ms`
              }
            />
            <Tooltip content={<TelemetryTooltip />} />
            {showSlaLine && (
              <ReferenceLine
                yAxisId="latency"
                y={summary.slaThresholdMs}
                stroke="#d97706"
                strokeDasharray="4 4"
                strokeWidth={1.25}
                label={{
                  value: `SLA ${summary.slaThresholdMs}ms`,
                  position: 'insideTopRight',
                  fill: '#d97706',
                  fontSize: 10,
                  fontFamily: 'JetBrains Mono, monospace',
                }}
              />
            )}
            <Line
              yAxisId="latency"
              type="monotone"
              dataKey="executionLatencyMs"
              name="Execution Latency (ms)"
              stroke="#2563eb"
              strokeWidth={2.25}
              dot={{ r: 3.5, strokeWidth: 1.5, fill: '#ffffff', stroke: '#2563eb' }}
              activeDot={{ r: 5.5, fill: '#2563eb', stroke: '#ffffff', strokeWidth: 2 }}
              isAnimationActive={true}
              animationDuration={280}
              animationEasing="ease-out"
            />
            <Line
              yAxisId="crypto"
              type="monotone"
              dataKey={cryptoAxisMode === 'speed_ops' ? 'cryptoVerifySpeedOps' : 'cryptoVerifyMs'}
              name={
                cryptoAxisMode === 'speed_ops'
                  ? 'Crypto Verify Speed (verif/s)'
                  : 'Crypto Verify Duration (ms)'
              }
              stroke="#059669"
              strokeWidth={2.25}
              strokeDasharray={cryptoAxisMode === 'verify_ms' ? '5 3' : undefined}
              dot={{ r: 3.5, strokeWidth: 1.5, fill: '#ffffff', stroke: '#059669' }}
              activeDot={{ r: 5.5, fill: '#059669', stroke: '#ffffff', strokeWidth: 2 }}
              isAnimationActive={true}
              animationDuration={280}
              animationEasing="ease-out"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Quiet Legend & Deterministic Series Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800/80">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 bg-blue-600" aria-hidden="true" />
            <span>Execution Latency (ms, left axis)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 h-0.5 bg-emerald-600" aria-hidden="true" />
            <span>
              {cryptoAxisMode === 'speed_ops'
                ? 'SHA-256 Verification Speed (verif/s, right axis)'
                : 'SHA-256 Verification Duration (ms, right axis)'}
            </span>
          </span>
          {isStreaming && (
            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
              · streaming live updates
            </span>
          )}
        </div>
        <span>series sha256: {summary.telemetrySha256.slice(0, 14)}…</span>
      </div>
    </section>
  );
};
