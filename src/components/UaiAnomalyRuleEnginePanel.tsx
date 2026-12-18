import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCheck,
  Download,
  Search,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import {
  WAL_ANOMALY_THRESHOLD_PRESETS,
  exportWalAnomalyReportJson,
  type WalAnomalyAlert,
  type WalAnomalyEvaluationReport,
  type WalAnomalyReportExport,
  type WalAnomalyRuleId,
  type WalAnomalyRuleThresholds,
  type WalAnomalySeverity,
} from '../engine/uai';

export interface UaiAnomalyRuleEnginePanelProps {
  report: WalAnomalyEvaluationReport;
  thresholds: WalAnomalyRuleThresholds;
  onChangeThresholds: (next: WalAnomalyRuleThresholds) => void;
  acknowledgedAlertIds: Set<string>;
  onToggleAcknowledge: (alertId: string) => void;
  onAcknowledgeAll: () => void;
  onInspectInWal: (query: string) => void;
  freshAlertIds: Set<string>;
  autoContainCritical?: boolean;
  onToggleAutoContain?: (enabled: boolean) => void;
  onTriggerContainment?: () => void;
  activeIncidentCount?: number;
}

const RULE_METADATA: Array<{ id: WalAnomalyRuleId; label: string; short: string }> = [
  {
    id: 'CRYPTO_VERIFICATION_FAILURE',
    label: 'Crypto Verification Failures',
    short: 'SHA-256 / 409 / 422 / verified=false',
  },
  {
    id: 'HIGH_LATENCY_SPIKE',
    label: 'High-Latency Execution Spikes',
    short: 'Hard ms cap & rolling median multiplier',
  },
  {
    id: 'CRYPTO_SPEED_DEGRADATION',
    label: 'Crypto Verification Speed Drop',
    short: 'verif/s floor & verify duration ceiling',
  },
  {
    id: 'CONSECUTIVE_FAILURE_BURST',
    label: 'Failure Burst Detector',
    short: 'Accumulated verification/4xx failure count',
  },
];

export const UaiAnomalyRuleEnginePanel: React.FC<UaiAnomalyRuleEnginePanelProps> = ({
  report,
  thresholds,
  onChangeThresholds,
  acknowledgedAlertIds,
  onToggleAcknowledge,
  onAcknowledgeAll,
  onInspectInWal,
  freshAlertIds,
  autoContainCritical = false,
  onToggleAutoContain,
  onTriggerContainment,
  activeIncidentCount = 0,
}) => {
  const [showRuleConfig, setShowRuleConfig] = useState(true);
  const [severityFilter, setSeverityFilter] = useState<'ALL' | WalAnomalySeverity>('ALL');
  const [hideAcknowledged, setHideAcknowledged] = useState(false);
  const [lastExport, setLastExport] = useState<WalAnomalyReportExport | null>(null);

  const unacknowledgedCount = useMemo(
    () => report.alerts.filter((a) => !acknowledgedAlertIds.has(a.alertId)).length,
    [report.alerts, acknowledgedAlertIds]
  );

  const visibleAlerts = useMemo(() => {
    return report.alerts.filter((a) => {
      if (severityFilter !== 'ALL' && a.severity !== severityFilter) return false;
      if (hideAcknowledged && acknowledgedAlertIds.has(a.alertId)) return false;
      return true;
    });
  }, [report.alerts, severityFilter, hideAcknowledged, acknowledgedAlertIds]);

  const activePresetId = useMemo(() => {
    for (const preset of WAL_ANOMALY_THRESHOLD_PRESETS) {
      const t = preset.thresholds;
      if (
        t.maxExecutionLatencyMs === thresholds.maxExecutionLatencyMs &&
        t.latencySpikeMultiplier === thresholds.latencySpikeMultiplier &&
        t.minCryptoVerifySpeedOps === thresholds.minCryptoVerifySpeedOps &&
        t.maxCryptoVerifyMs === thresholds.maxCryptoVerifyMs &&
        t.maxConsecutiveFailures === thresholds.maxConsecutiveFailures &&
        t.flagUnverifiedNulls === thresholds.flagUnverifiedNulls
      ) {
        return preset.id;
      }
    }
    return 'custom';
  }, [thresholds]);

  const handleRuleToggle = (ruleId: WalAnomalyRuleId) => {
    onChangeThresholds({
      ...thresholds,
      enabledRules: {
        ...thresholds.enabledRules,
        [ruleId]: !thresholds.enabledRules[ruleId],
      },
    });
  };

  const handleExportJson = () => {
    const artifact = exportWalAnomalyReportJson(report, thresholds, new Date().toISOString());
    setLastExport(artifact);
    const blob = new Blob([artifact.content], { type: artifact.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = artifact.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const severityBadgeClass = (severity: WalAnomalySeverity, isFresh: boolean) => {
    if (severity === 'CRITICAL') {
      return `border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 ${
        isFresh ? 'uai-badge-pulse-rose' : ''
      }`;
    }
    if (severity === 'HIGH') {
      return `border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 ${
        isFresh ? 'uai-badge-pulse-amber' : ''
      }`;
    }
    return `border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 ${
      isFresh ? 'uai-badge-pulse-blue' : ''
    }`;
  };

  const ruleShortTag = (ruleId: WalAnomalyRuleId): string => {
    switch (ruleId) {
      case 'CRYPTO_VERIFICATION_FAILURE':
        return 'CRYPTO_FAIL';
      case 'HIGH_LATENCY_SPIKE':
        return 'LATENCY_SPIKE';
      case 'CRYPTO_SPEED_DEGRADATION':
        return 'VERIFY_SPEED';
      case 'CONSECUTIVE_FAILURE_BURST':
        return 'FAILURE_BURST';
    }
  };

  return (
    <section
      data-testid="uai-anomaly-engine-panel"
      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
    >
      {/* Header & Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Automated WAL Anomaly Detection Rule Engine
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Continuously evaluates SQLite WAL commits and live stream traces for cryptographic
            verification failures, hash collisions, allowlist leaks, and high-latency execution spikes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Anomaly detection threshold presets"
            className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5 text-[11px]"
          >
            {WAL_ANOMALY_THRESHOLD_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                data-testid={`uai-anomaly-preset-${preset.id}`}
                title={preset.description}
                onClick={() =>
                  onChangeThresholds({
                    ...preset.thresholds,
                    enabledRules: { ...preset.thresholds.enabledRules },
                  })
                }
                className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap shrink-0 ${
                  activePresetId === preset.id
                    ? 'bg-blue-700 text-white font-medium'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="uai-anomaly-config-toggle"
            aria-expanded={showRuleConfig}
            onClick={() => setShowRuleConfig((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{showRuleConfig ? 'Hide Rules' : 'Configure Rules'}</span>
          </button>

          <button
            type="button"
            data-testid="uai-anomaly-ack-all-btn"
            disabled={unacknowledgedCount === 0}
            onClick={onAcknowledgeAll}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Ack All</span>
          </button>

          <button
            type="button"
            data-testid="uai-anomaly-export-json-btn"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Alerts JSON</span>
          </button>
        </div>
      </div>

      {/* Closed-Loop Automated Incident Containment Strip */}
      {onTriggerContainment && (
        <div
          data-testid="uai-closed-loop-containment-bar"
          className="px-3.5 py-2.5 rounded-md border border-rose-200/80 dark:border-rose-900/70 bg-rose-50/50 dark:bg-rose-950/25 flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-rose-900 dark:text-rose-200">
              Closed-Loop Incident Response:
            </span>
            {onToggleAutoContain && (
              <label className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-700 dark:text-slate-300 cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  data-testid="uai-auto-contain-toggle"
                  checked={autoContainCritical}
                  onChange={(e) => onToggleAutoContain(e.target.checked)}
                  className="accent-rose-600"
                />
                <span>Auto-quarantine subject &amp; pause Training jobs on CRITICAL alerts</span>
              </label>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {activeIncidentCount > 0 && (
              <span className="font-mono text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                {activeIncidentCount} active incident{activeIncidentCount === 1 ? '' : 's'}
              </span>
            )}
            <button
              type="button"
              data-testid="uai-trigger-containment-btn"
              disabled={report.counts.critical === 0 && report.counts.high === 0}
              onClick={onTriggerContainment}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-rose-700 hover:bg-rose-800 text-white disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>
                Contain Critical Alerts ({report.counts.critical} crit · {report.counts.high} high)
              </span>
            </button>
          </div>
        </div>
      )}

      {/* 4-Metric Anomaly Summary Strip */}
      <div
        data-testid="uai-anomaly-kpi-strip"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1 border-t border-slate-100 dark:border-slate-800/80"
      >
        <div className="pt-2">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Active Unacked / Total Alerts
          </div>
          <div
            className={`text-base font-bold font-mono tabular-nums mt-0.5 ${
              unacknowledgedCount > 0
                ? 'text-rose-700 dark:text-rose-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {unacknowledgedCount}{' '}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              / {report.counts.total} ({report.counts.critical} crit · {report.counts.high} high)
            </span>
          </div>
        </div>

        <div className="pt-2">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Crypto Verification Failures
          </div>
          <div
            className={`text-base font-bold font-mono tabular-nums mt-0.5 ${
              report.counts.cryptoFailures > 0
                ? 'text-rose-700 dark:text-rose-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {report.counts.cryptoFailures}{' '}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              flagged
            </span>
          </div>
        </div>

        <div className="pt-2">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            High-Latency Spikes · Median
          </div>
          <div
            className={`text-base font-bold font-mono tabular-nums mt-0.5 ${
              report.counts.latencySpikes > 0
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {report.counts.latencySpikes}{' '}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              &gt; {thresholds.maxExecutionLatencyMs}ms (med {report.rollingMedianLatencyMs.toFixed(0)}ms)
            </span>
          </div>
        </div>

        <div className="pt-2">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Crypto Speed &amp; Burst Flags
          </div>
          <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
            {report.counts.speedDegradations + report.counts.failureBursts}{' '}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              ({report.counts.speedDegradations} speed · {report.counts.failureBursts} burst)
            </span>
          </div>
        </div>
      </div>

      {/* Custom Alert Threshold Controls & Rule Toggles */}
      {showRuleConfig && (
        <div
          data-testid="uai-anomaly-config-panel"
          className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/70 p-4 space-y-3 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label
                htmlFor="uai-anm-max-latency"
                className="flex items-center justify-between text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                <span>Max Latency Cap (ms)</span>
                <span className="font-mono tabular-nums text-blue-700 dark:text-blue-400">
                  {thresholds.maxExecutionLatencyMs}ms
                </span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="uai-anm-max-latency"
                  data-testid="uai-anm-max-latency-slider"
                  type="range"
                  min={200}
                  max={1800}
                  step={50}
                  value={thresholds.maxExecutionLatencyMs}
                  onChange={(e) =>
                    onChangeThresholds({
                      ...thresholds,
                      maxExecutionLatencyMs: Number(e.target.value),
                    })
                  }
                  className="flex-1 accent-blue-600"
                />
                <input
                  type="number"
                  aria-label="Max execution latency threshold in milliseconds"
                  data-testid="uai-anm-max-latency-input"
                  min={100}
                  max={5000}
                  step={25}
                  value={thresholds.maxExecutionLatencyMs}
                  onChange={(e) => {
                    const val = Math.max(100, Number(e.target.value) || 100);
                    onChangeThresholds({ ...thresholds, maxExecutionLatencyMs: val });
                  }}
                  className="w-16 px-1.5 py-1 font-mono tabular-nums text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="uai-anm-spike-mult"
                className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Spike Multiplier (× median)
              </label>
              <input
                id="uai-anm-spike-mult"
                data-testid="uai-anm-spike-mult-input"
                type="number"
                min={1.1}
                max={6.0}
                step={0.1}
                value={thresholds.latencySpikeMultiplier}
                onChange={(e) => {
                  const val = Math.max(1.1, Number(e.target.value) || 1.1);
                  onChangeThresholds({ ...thresholds, latencySpikeMultiplier: val });
                }}
                className="w-full px-2.5 py-1 font-mono tabular-nums text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="uai-anm-min-speed"
                className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Min Crypto Speed (verif/s)
              </label>
              <input
                id="uai-anm-min-speed"
                data-testid="uai-anm-min-speed-input"
                type="number"
                min={200}
                max={2500}
                step={25}
                value={thresholds.minCryptoVerifySpeedOps}
                onChange={(e) => {
                  const val = Math.max(100, Number(e.target.value) || 100);
                  onChangeThresholds({ ...thresholds, minCryptoVerifySpeedOps: val });
                }}
                className="w-full px-2.5 py-1 font-mono tabular-nums text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="uai-anm-max-verify-ms"
                className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Max SHA-256 Verify (ms)
              </label>
              <input
                id="uai-anm-max-verify-ms"
                data-testid="uai-anm-max-verify-ms-input"
                type="number"
                min={0.3}
                max={5.0}
                step={0.05}
                value={thresholds.maxCryptoVerifyMs}
                onChange={(e) => {
                  const val = Math.max(0.2, Number(e.target.value) || 0.2);
                  onChangeThresholds({ ...thresholds, maxCryptoVerifyMs: val });
                }}
                className="w-full px-2.5 py-1 font-mono tabular-nums text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="uai-anm-burst"
                className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Failure Burst Count
              </label>
              <input
                id="uai-anm-burst"
                data-testid="uai-anm-burst-input"
                type="number"
                min={1}
                max={10}
                step={1}
                value={thresholds.maxConsecutiveFailures}
                onChange={(e) => {
                  const val = Math.max(1, Math.round(Number(e.target.value) || 1));
                  onChangeThresholds({ ...thresholds, maxConsecutiveFailures: val });
                }}
                className="w-full px-2.5 py-1 font-mono tabular-nums text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              {RULE_METADATA.map((rule) => (
                <label
                  key={rule.id}
                  title={rule.short}
                  className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer whitespace-nowrap"
                >
                  <input
                    type="checkbox"
                    data-testid={`uai-anm-rule-toggle-${rule.id}`}
                    checked={thresholds.enabledRules[rule.id]}
                    onChange={() => handleRuleToggle(rule.id)}
                  />
                  <span>{rule.label}</span>
                </label>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                data-testid="uai-anm-flag-nulls-toggle"
                checked={thresholds.flagUnverifiedNulls}
                onChange={(e) =>
                  onChangeThresholds({ ...thresholds, flagUnverifiedNulls: e.target.checked })
                }
              />
              <span>Flag unverified (null) commits</span>
            </label>
          </div>
        </div>
      )}

      {lastExport && (
        <div
          data-testid="uai-anomaly-export-receipt"
          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-mono"
        >
          <span className="text-emerald-800 dark:text-emerald-300">
            Exported {lastExport.filename} ({lastExport.alertCount} anomaly alert
            {lastExport.alertCount === 1 ? '' : 's'})
          </span>
          <span className="text-slate-600 dark:text-slate-400">
            SHA-256: {lastExport.artifactSha256.slice(0, 16)}…
          </span>
        </div>
      )}

      {/* Alert Severity Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter anomaly alerts by severity"
            className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5 text-[11px]"
          >
            {(
              [
                { id: 'ALL', label: `All (${report.counts.total})` },
                { id: 'CRITICAL', label: `Critical (${report.counts.critical})` },
                { id: 'HIGH', label: `High (${report.counts.high})` },
                { id: 'MEDIUM', label: `Medium (${report.counts.medium})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`uai-anm-sev-filter-${opt.id}`}
                onClick={() => setSeverityFilter(opt.id)}
                className={`px-2.5 py-1 rounded transition-colors font-mono tabular-nums whitespace-nowrap shrink-0 ${
                  severityFilter === opt.id
                    ? opt.id === 'CRITICAL'
                      ? 'bg-rose-600 text-white font-medium'
                      : opt.id === 'HIGH'
                      ? 'bg-amber-600 text-white font-medium'
                      : 'bg-blue-700 text-white font-medium'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400 cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              data-testid="uai-anm-hide-acked-toggle"
              checked={hideAcknowledged}
              onChange={(e) => setHideAcknowledged(e.target.checked)}
            />
            <span>Hide acknowledged</span>
          </label>
        </div>

        <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
          Evaluated {report.evaluatedOutcomes} WAL rows · {report.evaluatedTraces} traces · sha256{' '}
          {report.reportSha256.slice(0, 12)}…
        </span>
      </div>

      {/* Automated Flagged Alerts Feed */}
      <div
        data-testid="uai-anomaly-alerts-list"
        className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 divide-y divide-slate-200/80 dark:divide-slate-800/80 max-h-64 overflow-y-auto"
      >
        {visibleAlerts.length === 0 ? (
          <div
            data-testid="uai-anomaly-empty-state"
            className="p-4 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2"
          >
            <span>
              {report.alerts.length === 0
                ? 'Nominal: zero cryptographic verification failures or latency spikes exceed the active alert thresholds.'
                : 'No anomaly alerts match the active severity or acknowledgement filter.'}
            </span>
          </div>
        ) : (
          visibleAlerts.map((alert: WalAnomalyAlert) => {
            const isAcked = acknowledgedAlertIds.has(alert.alertId);
            const isFresh = freshAlertIds.has(alert.alertId) && !isAcked;
            return (
              <div
                key={alert.alertId}
                data-testid={`uai-anomaly-row-${alert.ruleId}`}
                className={`uai-stream-enter px-3.5 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-xs transition-opacity ${
                  isAcked ? 'opacity-55' : ''
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-semibold whitespace-nowrap ${severityBadgeClass(
                        alert.severity,
                        isFresh
                      )}`}
                    >
                      {alert.severity}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      {ruleShortTag(alert.ruleId)}
                    </span>
                    <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                      {alert.title}
                    </span>
                    {isAcked && (
                      <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
                        · ACKED
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400">
                    {alert.reason}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 font-mono tabular-nums text-[11px]">
                  <span className="text-rose-700 dark:text-rose-400 font-semibold whitespace-nowrap">
                    {alert.measuredValue}
                  </span>
                  <span className="text-slate-400" aria-hidden="true">
                    vs
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {alert.thresholdValue}
                  </span>
                  <span className="text-slate-400 hidden sm:inline" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">
                    {alert.digestShort}…
                  </span>
                  <button
                    type="button"
                    data-testid={`uai-anm-inspect-${alert.alertId}`}
                    onClick={() => onInspectInWal(alert.taskId)}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-sans font-medium rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Search className="w-3 h-3" />
                    <span>Inspect</span>
                  </button>
                  <button
                    type="button"
                    data-testid={`uai-anm-ack-${alert.alertId}`}
                    onClick={() => onToggleAcknowledge(alert.alertId)}
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-sans font-medium rounded border whitespace-nowrap ${
                      isAcked
                        ? 'border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40'
                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isAcked ? <Check className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                    <span>{isAcked ? 'Acked' : 'Ack'}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
