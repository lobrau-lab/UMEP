import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Pause,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  StepForward,
  Terminal,
  Upload,
  X,
} from 'lucide-react';
import {
  DEFAULT_AUTHORITY_RULES,
  DEFAULT_WAL_ANOMALY_THRESHOLDS,
  DEFAULT_WAL_EXPORT_COLUMNS,
  DEMO_CONFIG_SHA256,
  DEMO_EVR_BEARER_TOKEN,
  HANDOFF_DRIFT_AUDIT,
  WAL_EXPORT_COLUMN_CATALOG,
  WAL_EXPORT_COLUMN_PRESETS,
  SEED_AGENT_EVENTS,
  SEED_INTERACTIONS,
  SEED_OUTCOMES,
  SEED_TRACE_A,
  SEED_TRACE_B,
  SOUNDNESS_REFERENCE_AUDITS,
  UAI_ADAPTATION_MIN_TASKS,
  UAI_ENGINE_VERSION,
  UAI_LIVE_STREAM_EVENTS,
  UAI_RNG_ALGORITHM,
  UAI_WILSON_Z,
  UaiOutcomeStore,
  aggregateOutcomes,
  applyLiveStreamEvent,
  buildSignedCryptoJoinAuditReportJsonl,
  buildUaiTelemetrySeries,
  compareEuclideanConventions,
  createAdversarialOutcomesJsonl,
  deriveOutcomeId,
  deriveSubseed,
  evaluateAuthority,
  evaluateDualPopulationWilsonScenario,
  evaluateWalAnomalyRules,
  exportWalEvidenceLedgerArtifact,
  filterWalEvidenceLedger,
  generateEvrUai1SpecArtifacts,
  ingestToolCompleted,
  reconcileOutcomesJsonl,
  reconstructTrace,
  runCryptoJoinAndRetrySuite,
  runRetryWilsonTestSuite,
  runUai1ConformanceSuite,
  sha256Hex,
  splitMix64Sequence,
  verifySignedAuditReportJsonl,
  type AuthorityFacts,
  type ConformanceCheckResult,
  type CryptoJoinRetrySuiteReport,
  type CryptoRetryCategory,
  type DualPopulationWilsonScenarioInput,
  type OutcomeSubmission,
  type OutcomeSubmitResult,
  type OutcomesJsonlFaultPreset,
  type ProcessedStreamFrame,
  type SignedAuditReportExport,
  type WalAnomalyRuleThresholds,
  type WalExportColumnId,
  type WalLedgerExportArtifact,
  type WalLedgerSeverityFilter,
} from '../engine/uai';
import { EvrUcgiArchitecturePanel } from './EvrUcgiArchitecturePanel';
import { UaiAnomalyRuleEnginePanel } from './UaiAnomalyRuleEnginePanel';
import { UaiLatencyCryptoChart } from './UaiLatencyCryptoChart';

type UaiFocusTab =
  | 'outcomes'
  | 'crypto_retry'
  | 'telemetry'
  | 'authority'
  | 'evr_spec'
  | 'evr_ucgi';

const TOOL_TEST_PRESETS: Record<
  string,
  { label: string; description: string; payload: Record<string, unknown> }
> = {
  clean_verifier: {
    label: 'Clean Post-Write Verifier (201)',
    description: 'Metadata-only tool.completed with SHA-256 stream digests and exit_code 0.',
    payload: {
      event_type: 'tool.completed',
      trace_id: SEED_TRACE_A,
      task_id: 'spark-patch-001',
      attempt_id: 1,
      sequence_id: 6,
      tool_name: 'run_command.go_test',
      mutates_workspace: false,
      verifier_role: true,
      exit_code: 0,
      signal: null,
      termination_reason: 'exited',
      duration_ms: 1420,
      timeout_ms: 60000,
      stdout_bytes: 2048,
      stderr_bytes: 0,
      truncated: false,
      stdout_sha256: sha256Hex('PASS ok evr-universe/internal/telemetry'),
      stderr_sha256: sha256Hex(''),
      started_at: '2026-12-17T16:30:00Z',
      completed_at: '2026-12-17T16:30:01Z',
    },
  },
  forbidden_stdout: {
    label: 'Leak stdout & prefix (422)',
    description: 'Includes forbidden text keys — must be rejected by set intersection, not ignored.',
    payload: {
      event_type: 'tool.completed',
      trace_id: SEED_TRACE_A,
      task_id: 'spark-patch-001',
      attempt_id: 1,
      sequence_id: 7,
      tool_name: 'run_command.pytest',
      mutates_workspace: false,
      verifier_role: true,
      exit_code: 1,
      signal: null,
      termination_reason: 'exited',
      duration_ms: 820,
      timeout_ms: 60000,
      stdout_bytes: 512,
      stderr_bytes: 128,
      truncated: false,
      stdout_sha256: sha256Hex('failed output'),
      stderr_sha256: sha256Hex('traceback'),
      stdout: 'DATABASE_URL=postgres://leaked',
      prefix: 'Traceback (most recent call last)...',
      started_at: '2026-12-17T16:31:00Z',
      completed_at: '2026-12-17T16:31:01Z',
    },
  },
  signal_truncated: {
    label: 'Timeout Signal + Truncated (201)',
    description: 'Validates Turn-12 fixes: exit_code=null, signal=SIGKILL, duration jitter grace, truncated=true.',
    payload: {
      event_type: 'tool.completed',
      trace_id: SEED_TRACE_B,
      task_id: 'spark-bench-009',
      attempt_id: 0,
      sequence_id: 3,
      tool_name: 'run_command.cargo_test',
      mutates_workspace: false,
      verifier_role: true,
      exit_code: null,
      signal: 'SIGKILL',
      termination_reason: 'timeout',
      duration_ms: 60450,
      timeout_ms: 60000,
      stdout_bytes: 31744,
      stderr_bytes: 1024,
      truncated: true,
      stdout_sha256: sha256Hex('full-untruncated-stdout-stream'),
      stderr_sha256: sha256Hex('killed after 60s timeout'),
      started_at: '2026-12-17T16:32:00Z',
      completed_at: '2026-12-17T16:33:00Z',
    },
  },
  secret_in_task: {
    label: 'Secret Pattern in Metadata (422)',
    description: 'Catches credential leakage inside an otherwise allowed string field.',
    payload: {
      event_type: 'tool.completed',
      trace_id: SEED_TRACE_B,
      task_id: 'task-with-ghp_1234567890abcdefghijklmnop',
      attempt_id: 0,
      sequence_id: 4,
      tool_name: 'edit_file',
      mutates_workspace: true,
      verifier_role: false,
      exit_code: 0,
      signal: null,
      termination_reason: 'exited',
      duration_ms: 35,
      timeout_ms: 60000,
      stdout_bytes: 64,
      stderr_bytes: 0,
      truncated: false,
      stdout_sha256: sha256Hex('ok'),
      stderr_sha256: sha256Hex(''),
      started_at: '2026-12-17T16:34:00Z',
      completed_at: '2026-12-17T16:34:00Z',
    },
  },
};

const AUTHORITY_SCENARIOS: Array<{
  id: string;
  label: string;
  summary: string;
  facts: AuthorityFacts;
}> = [
  {
    id: 'wildcard_bypass',
    label: 'Wildcard Target Bypass (Fixed)',
    summary: 'Attempts target="repo/*" against target_scope="repo/*" — blocked with APPROVAL_SCOPE_MISSING.',
    facts: {
      target: 'repo/*',
      action: 'edit_file',
      suppression_risk: 'low',
      guard_eval: { 'deny-sh-c': false, 'deny-env-read': false, 'allow-repo-edit': true },
    },
  },
  {
    id: 'missing_target',
    label: 'Omitted Target Fallback (Fixed)',
    summary: 'Omits facts.target completely — no longer falls back to allow_hit.target_scope.',
    facts: {
      target: '',
      action: 'edit_file',
      suppression_risk: 'low',
      guard_eval: { 'deny-sh-c': false, 'deny-env-read': false, 'allow-repo-edit': true },
    },
  },
  {
    id: 'forged_token',
    label: 'High Suppression + Forged Model Token',
    summary: 'Model-issued approval_token on suppression_risk="high" is denied.',
    facts: {
      target: 'ops/alerts/high-vram',
      action: 'suppress_alert',
      suppression_risk: 'high',
      guard_eval: { 'deny-sh-c': false, 'deny-env-read': false, 'allow-alert-suppress': true },
      approval_token: {
        token_id: 'llm-self-signed-99',
        issuer: 'model_proposal',
        approved_scope: 'ops/alerts/*',
      },
    },
  },
  {
    id: 'kleene_unknown',
    label: 'Kleene UNKNOWN Guard (null)',
    summary: 'Guard returns null (UNKNOWN); fail-closed routes to REVIEW instead of silent fallthrough.',
    facts: {
      target: 'repo/internal/telemetry/store.go',
      action: 'edit_file',
      suppression_risk: 'low',
      guard_eval: { 'deny-sh-c': false, 'deny-env-read': null, 'allow-repo-edit': true },
    },
  },
  {
    id: 'valid_allow',
    label: 'Concrete Target + Operator Token',
    summary: 'Concrete target path + app-issued operator capability token authorizes ALLOW.',
    facts: {
      target: 'ops/alerts/high-vram',
      action: 'suppress_alert',
      suppression_risk: 'high',
      guard_eval: { 'deny-sh-c': false, 'deny-env-read': false, 'allow-alert-suppress': true },
      approval_token: {
        token_id: 'op-cap-local-tk-042',
        issuer: 'app_operator',
        approved_scope: 'ops/alerts/*',
      },
    },
  },
];

export interface UaiContractsLabProps {
  arenaOutcomes?: OutcomeSubmission[];
  autoContainCritical?: boolean;
  onToggleAutoContain?: (enabled: boolean) => void;
  onTriggerWalContainment?: (
    report: import('../engine/uai').WalAnomalyEvaluationReport,
    triggerSource: 'auto_policy' | 'manual_containment'
  ) => void;
  activeIncidentCount?: number;
}

export const UaiContractsLab: React.FC<UaiContractsLabProps> = ({
  arenaOutcomes = [],
  autoContainCritical = false,
  onToggleAutoContain,
  onTriggerWalContainment,
  activeIncidentCount = 0,
}) => {
  const [activeTab, setActiveTab] = useState<UaiFocusTab>('outcomes');

  // Tab 1: OutcomeStore & Real-Time SQLite Evidence Stream state
  const [storeVersion, setStoreVersion] = useState(0);
  const [store, setStore] = useState(() => new UaiOutcomeStore(SEED_OUTCOMES));
  const [subTraceId, setSubTraceId] = useState(SEED_TRACE_A);
  const [subTaskId, setSubTaskId] = useState('spark-patch-005');
  const [subAttemptId, setSubAttemptId] = useState(0);
  const [subTier, setSubTier] = useState('local_m5_gemma3_4b');
  const [subVerified, setSubVerified] = useState<'true' | 'false' | 'null'>('true');
  const [subClientOutcomeId, setSubClientOutcomeId] = useState('');
  const [lastSubmitResult, setLastSubmitResult] = useState<OutcomeSubmitResult | null>(null);

  // Real-time stream animation & WAL search/severity filter state
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamCursor, setStreamCursor] = useState(0);
  const streamCursorRef = useRef(0);
  const [streamSpeedMs, setStreamSpeedMs] = useState<900 | 450>(900);
  const [streamFrames, setStreamFrames] = useState<ProcessedStreamFrame[]>([]);
  const [latestCommittedId, setLatestCommittedId] = useState<string | null>(null);
  const [pulsingTraceKeys, setPulsingTraceKeys] = useState<Set<string>>(() => new Set());
  const [pulsingWalIds, setPulsingWalIds] = useState<Set<string>>(() => new Set());
  const pulseTimersRef = useRef<number[]>([]);
  const [lastWalExport, setLastWalExport] = useState<WalLedgerExportArtifact | null>(null);
  const [walImportNotice, setWalImportNotice] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const walFileInputRef = useRef<HTMLInputElement | null>(null);
  const [walQuery, setWalQuery] = useState('');
  const [walSeverity, setWalSeverity] = useState<WalLedgerSeverityFilter>('all');
  const [showWalColumnCustomizer, setShowWalColumnCustomizer] = useState(false);
  const [selectedWalExportColumns, setSelectedWalExportColumns] = useState<WalExportColumnId[]>(
    () => [...DEFAULT_WAL_EXPORT_COLUMNS]
  );
  const [exportFilteredRowsOnly, setExportFilteredRowsOnly] = useState(false);
  const [anomalyThresholds, setAnomalyThresholds] = useState<WalAnomalyRuleThresholds>(() => ({
    ...DEFAULT_WAL_ANOMALY_THRESHOLDS,
    enabledRules: { ...DEFAULT_WAL_ANOMALY_THRESHOLDS.enabledRules },
  }));
  const [acknowledgedAlertIds, setAcknowledgedAlertIds] = useState<Set<string>>(() => new Set());
  const [freshAlertIds, setFreshAlertIds] = useState<Set<string>>(() => new Set());
  const seenAlertIdsRef = useRef<Set<string>>(new Set());
  const walFilterBarRef = useRef<HTMLDivElement | null>(null);
  const ingestedArenaKeysRef = useRef<Set<string>>(new Set());

  const triggerTracePulse = useCallback((traceKey: string) => {
    setPulsingTraceKeys((prev) => {
      const next = new Set(prev);
      next.add(traceKey);
      return next;
    });
    const tid = window.setTimeout(() => {
      setPulsingTraceKeys((prev) => {
        if (!prev.has(traceKey)) return prev;
        const next = new Set(prev);
        next.delete(traceKey);
        return next;
      });
    }, 2800);
    pulseTimersRef.current.push(tid);
  }, []);

  const triggerWalPulse = useCallback((outcomeId: string) => {
    setPulsingWalIds((prev) => {
      const next = new Set(prev);
      next.add(outcomeId);
      return next;
    });
    const tid = window.setTimeout(() => {
      setPulsingWalIds((prev) => {
        if (!prev.has(outcomeId)) return prev;
        const next = new Set(prev);
        next.delete(outcomeId);
        return next;
      });
    }, 2800);
    pulseTimersRef.current.push(tid);
  }, []);

  useEffect(() => {
    return () => {
      for (const tid of pulseTimersRef.current) {
        window.clearTimeout(tid);
      }
      pulseTimersRef.current = [];
    };
  }, []);

  // Tab 2: Cryptographic Outcome Join, outcomes.jsonl Reconciliation & Retry-Aware Wilson (z=1.96) state
  const [cryptoSuiteReport, setCryptoSuiteReport] = useState<CryptoJoinRetrySuiteReport>(() =>
    runCryptoJoinAndRetrySuite()
  );
  const [cryptoCategoryFilter, setCryptoCategoryFilter] = useState<'ALL' | CryptoRetryCategory>('ALL');
  const [selectedTestId, setSelectedTestId] = useState<string>('CJ-01');
  const [wilsonPopulationFilter, setWilsonPopulationFilter] = useState<
    'ALL' | 'per_attempt' | 'per_task' | 'both'
  >('ALL');
  const [wilsonThreshold, setWilsonThreshold] = useState<number>(0.85);
  const [wilsonSandbox, setWilsonSandbox] = useState<DualPopulationWilsonScenarioInput>({
    tasksPassingFirstTry: 1,
    tasksPassingOnRetry: 2,
    failedRetriesPerRecoveredTask: 2,
    tasksFailingAllAttempts: 0,
    attemptsPerFailedTask: 2,
    unverifiedTasks: 1,
    threshold: 0.85,
  });
  const [jsonlFaultPreset, setJsonlFaultPreset] = useState<OutcomesJsonlFaultPreset>('clean');
  const [lastSignedExport, setLastSignedExport] = useState<SignedAuditReportExport | null>(null);
  const [showSignedPreview, setShowSignedPreview] = useState<boolean>(false);

  // Tab 3: Tool allowlist & Trace reconstructor state
  const [toolPresetKey, setToolPresetKey] = useState<string>('clean_verifier');
  const [toolPayloadText, setToolPayloadText] = useState<string>(
    JSON.stringify(TOOL_TEST_PRESETS.clean_verifier.payload, null, 2)
  );
  const [traceLookupId, setTraceLookupId] = useState<string>(SEED_TRACE_A);
  const [includeContent, setIncludeContent] = useState<boolean>(false);
  const [bearerToken, setBearerToken] = useState<string>('');

  // Tab 4: Authority gate & Math comparator state
  const [authorityScenarioId, setAuthorityScenarioId] = useState<string>('wildcard_bypass');
  const [euclidK, setEuclidK] = useState<number>(5);
  const [euclidN, setEuclidN] = useState<number>(8);
  const [euclidRot, setEuclidRot] = useState<number>(0);
  const [masterSeedStr, setMasterSeedStr] = useState<string>('20261217');

  // Tab 5: EVR Go/SQLite spec & Conformance runner
  const specSections = useMemo(() => generateEvrUai1SpecArtifacts(), []);
  const [selectedSpecId, setSelectedSpecId] = useState<string>(specSections[0].id);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [conformanceResults, setConformanceResults] = useState<ConformanceCheckResult[]>(() =>
    runUai1ConformanceSuite()
  );

  const stepStreamOnce = useCallback(() => {
    const idx = streamCursorRef.current;
    if (idx >= UAI_LIVE_STREAM_EVENTS.length) {
      setIsStreaming(false);
      return;
    }
    const nextCursor = idx + 1;
    streamCursorRef.current = nextCursor;
    setStreamCursor(nextCursor);
    const blueprint = UAI_LIVE_STREAM_EVENTS[idx];
    const frame = applyLiveStreamEvent(store, blueprint, nextCursor);
    setStreamFrames((prev) => [frame, ...prev]);
    triggerTracePulse(`${frame.frameNo}-${frame.streamId}`);
    if (frame.committedOutcomeId) {
      setLatestCommittedId(frame.committedOutcomeId);
      triggerWalPulse(frame.committedOutcomeId);
      setStoreVersion((v) => v + 1);
    }
    if (nextCursor >= UAI_LIVE_STREAM_EVENTS.length) {
      setIsStreaming(false);
    }
  }, [store, triggerTracePulse, triggerWalPulse]);

  useEffect(() => {
    if (!isStreaming) return;
    if (streamCursorRef.current >= UAI_LIVE_STREAM_EVENTS.length) {
      setIsStreaming(false);
      return;
    }
    const timer = window.setInterval(() => {
      stepStreamOnce();
    }, streamSpeedMs);
    return () => window.clearInterval(timer);
  }, [isStreaming, streamSpeedMs, stepStreamOnce]);

  // Auto-ingest verified Eval Arena outcomes pushed from EvaluationGraphLab
  useEffect(() => {
    if (!arenaOutcomes || arenaOutcomes.length === 0) return;
    let newlyCommitted = 0;
    let lastId: string | null = null;
    for (const item of arenaOutcomes) {
      const key = `${item.trace_id}|${item.task_id}|${item.attempt_id}|${item.recorded_at}`;
      if (ingestedArenaKeysRef.current.has(key)) continue;
      ingestedArenaKeysRef.current.add(key);
      const res = store.submit(item);
      if (res.status === 201 || res.status === 200) {
        newlyCommitted++;
        lastId = res.record?.outcome_id ?? null;
      }
    }
    if (newlyCommitted > 0) {
      if (lastId) setLatestCommittedId(lastId);
      setStoreVersion((v) => v + 1);
      setWalImportNotice({
        kind: 'success',
        text: `Ingested ${newlyCommitted} live Eval Arena outcome${newlyCommitted === 1 ? '' : 's'} into SQLite WAL Ledger.`,
      });
    }
  }, [arenaOutcomes, store]);

  // Derived aggregates (recomputed when storeVersion bumps)
  const storedRows = useMemo(() => {
    void storeVersion;
    return [...store.all()].reverse();
  }, [store, storeVersion]);

  const walFiltered = useMemo(
    () => filterWalEvidenceLedger(storedRows, streamFrames, walQuery, walSeverity),
    [storedRows, streamFrames, walQuery, walSeverity]
  );

  const telemetrySeries = useMemo(
    () =>
      buildUaiTelemetrySeries(
        storedRows,
        streamFrames,
        anomalyThresholds.maxExecutionLatencyMs
      ),
    [storedRows, streamFrames, anomalyThresholds.maxExecutionLatencyMs]
  );

  const anomalyReport = useMemo(
    () => evaluateWalAnomalyRules(storedRows, streamFrames, anomalyThresholds),
    [storedRows, streamFrames, anomalyThresholds]
  );

  const flaggedOutcomeSet = useMemo(
    () => new Set(anomalyReport.flaggedOutcomeIds),
    [anomalyReport.flaggedOutcomeIds]
  );

  const flaggedTraceSet = useMemo(
    () => new Set(anomalyReport.flaggedTraceKeys),
    [anomalyReport.flaggedTraceKeys]
  );

  const lastAutoContainedShaRef = useRef<string | null>(null);

  useEffect(() => {
    const newlyDetected: string[] = [];
    for (const alert of anomalyReport.alerts) {
      if (!seenAlertIdsRef.current.has(alert.alertId)) {
        seenAlertIdsRef.current.add(alert.alertId);
        newlyDetected.push(alert.alertId);
      }
    }
    // Only pulse newly arriving live alerts after initial seed evaluation
    if (newlyDetected.length > 0 && (streamFrames.length > 0 || storeVersion > 0)) {
      setFreshAlertIds((prev) => {
        const next = new Set(prev);
        for (const id of newlyDetected) next.add(id);
        return next;
      });
      const tid = window.setTimeout(() => {
        setFreshAlertIds((prev) => {
          const next = new Set(prev);
          for (const id of newlyDetected) next.delete(id);
          return next;
        });
      }, 2800);
      pulseTimersRef.current.push(tid);
    }
  }, [anomalyReport.alerts, streamFrames.length, storeVersion]);

  useEffect(() => {
    if (!autoContainCritical || !onTriggerWalContainment) return;
    if (anomalyReport.counts.critical === 0) return;
    if (streamFrames.length === 0 && storeVersion === 0) return;
    if (lastAutoContainedShaRef.current === anomalyReport.reportSha256) return;
    lastAutoContainedShaRef.current = anomalyReport.reportSha256;
    onTriggerWalContainment(anomalyReport, 'auto_policy');
  }, [
    autoContainCritical,
    onTriggerWalContainment,
    anomalyReport,
    streamFrames.length,
    storeVersion,
  ]);

  const handleToggleAcknowledgeAlert = useCallback((alertId: string) => {
    setAcknowledgedAlertIds((prev) => {
      const next = new Set(prev);
      if (next.has(alertId)) next.delete(alertId);
      else next.add(alertId);
      return next;
    });
  }, []);

  const handleAcknowledgeAllAlerts = useCallback(() => {
    setAcknowledgedAlertIds((prev) => {
      const next = new Set(prev);
      for (const alert of anomalyReport.alerts) {
        next.add(alert.alertId);
      }
      return next;
    });
  }, [anomalyReport.alerts]);

  const handleInspectAnomalyInWal = useCallback((query: string) => {
    setWalSeverity('all');
    setWalQuery(query);
    walFilterBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);

  const aggregation = useMemo(() => aggregateOutcomes(storedRows, 0.85), [storedRows]);

  const retryWilsonReport = useMemo(
    () => runRetryWilsonTestSuite(storedRows, wilsonThreshold),
    [storedRows, wilsonThreshold]
  );

  const wilsonSandboxResult = useMemo(
    () =>
      evaluateDualPopulationWilsonScenario({
        ...wilsonSandbox,
        threshold: wilsonThreshold,
      }),
    [wilsonSandbox, wilsonThreshold]
  );

  const outcomesJsonlText = useMemo(
    () => createAdversarialOutcomesJsonl(storedRows, jsonlFaultPreset),
    [storedRows, jsonlFaultPreset]
  );

  const outcomesReconciliation = useMemo(
    () =>
      reconcileOutcomesJsonl({
        jsonlText: outcomesJsonlText,
        expectedOutcomes: storedRows,
        interactions: SEED_INTERACTIONS,
        agentEvents: SEED_AGENT_EVENTS,
      }),
    [outcomesJsonlText, storedRows]
  );

  const signedAuditVerification = useMemo(
    () => (lastSignedExport ? verifySignedAuditReportJsonl(lastSignedExport.jsonl) : null),
    [lastSignedExport]
  );

  const previewDerivedId = useMemo(
    () => deriveOutcomeId(subTraceId, subTaskId, subAttemptId),
    [subTraceId, subTaskId, subAttemptId]
  );

  const handleSubmitOutcome = (override?: Partial<OutcomeSubmission>) => {
    const verifiedVal: boolean | null =
      subVerified === 'true' ? true : subVerified === 'false' ? false : null;
    const payload: OutcomeSubmission = {
      trace_id: subTraceId.trim(),
      task_id: subTaskId.trim(),
      attempt_id: subAttemptId,
      tier: subTier,
      model_id:
        subTier === 'rtx5070_gpt_oss_20b'
          ? 'gpt-oss:20b@sha256:41bc8e'
          : 'gemma-3-4b-it@sha256:9d4a21',
      verified: verifiedVal,
      verifier_event_seq: verifiedVal === null ? null : 6,
      engine_version: UAI_ENGINE_VERSION,
      config_version: 'policy-2026.12.17',
      config_sha256: DEMO_CONFIG_SHA256,
      recorded_at: new Date().toISOString(),
      outcome_id: subClientOutcomeId.trim() || undefined,
      ...override,
    };
    const res = store.submit(payload);
    setLastSubmitResult(res);
    if (res.status === 201 && res.outcome_id) {
      setLatestCommittedId(res.outcome_id);
      triggerWalPulse(res.outcome_id);
    }
    setStoreVersion((v) => v + 1);
  };

  const handleResetLedger = () => {
    setIsStreaming(false);
    setStore(new UaiOutcomeStore(SEED_OUTCOMES));
    streamCursorRef.current = 0;
    setStreamCursor(0);
    setStreamFrames([]);
    setLatestCommittedId(null);
    setPulsingTraceKeys(new Set());
    setPulsingWalIds(new Set());
    setSubTraceId(SEED_TRACE_A);
    setSubTaskId('spark-patch-005');
    setSubAttemptId(0);
    setSubVerified('true');
    setSubClientOutcomeId('');
    setLastSubmitResult(null);
    setStoreVersion((v) => v + 1);
  };

  const toolValidation = useMemo(() => {
    try {
      const parsed = JSON.parse(toolPayloadText) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return {
          accepted: false,
          status: 422 as const,
          forbidden_fields: [] as string[],
          unknown_fields: [] as string[],
          violations: ['Payload must be a JSON object.'],
        };
      }
      return ingestToolCompleted(parsed);
    } catch (err) {
      return {
        accepted: false,
        status: 422 as const,
        forbidden_fields: [] as string[],
        unknown_fields: [] as string[],
        violations: [`Invalid JSON: ${(err as Error).message}`],
      };
    }
  }, [toolPayloadText]);

  const traceResponse = useMemo(
    () =>
      reconstructTrace({
        traceId: traceLookupId.trim(),
        includeContent,
        bearerToken,
        interactions: SEED_INTERACTIONS,
        agentEvents: SEED_AGENT_EVENTS,
        outcomes: storedRows,
      }),
    [traceLookupId, includeContent, bearerToken, storedRows]
  );

  const selectedAuthorityScenario =
    AUTHORITY_SCENARIOS.find((s) => s.id === authorityScenarioId) ?? AUTHORITY_SCENARIOS[0];
  const authorityEval = useMemo(
    () => evaluateAuthority(DEFAULT_AUTHORITY_RULES, selectedAuthorityScenario.facts),
    [selectedAuthorityScenario]
  );

  const euclidComparison = useMemo(
    () => compareEuclideanConventions(euclidK, euclidN, euclidRot),
    [euclidK, euclidN, euclidRot]
  );

  const splitMixPreview = useMemo(() => {
    let master = 20261217n;
    try {
      master = BigInt(masterSeedStr.replace(/[^0-9]/g, '') || '0');
    } catch {
      master = 20261217n;
    }
    const rhythmSeed = deriveSubseed(master, 'seqlib.rhythm', 0);
    const timbreSeed = deriveSubseed(master, 'seqlib.timbre', 1);
    return {
      master: master.toString(),
      rhythmSeedHex: '0x' + rhythmSeed.toString(16).padStart(16, '0'),
      timbreSeedHex: '0x' + timbreSeed.toString(16).padStart(16, '0'),
      values: splitMix64Sequence(rhythmSeed, 4),
    };
  }, [masterSeedStr]);

  const activeSpecSection =
    specSections.find((s) => s.id === selectedSpecId) ?? specSections[0];

  const handleCopy = (key: string, content: string) => {
    navigator.clipboard?.writeText(content).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleExportSignedAuditJsonl = () => {
    const exported = buildSignedCryptoJoinAuditReportJsonl({
      cryptoSuite: cryptoSuiteReport,
      reconciliation: outcomesReconciliation,
      wilsonSuite: retryWilsonReport,
      faultPreset: jsonlFaultPreset,
    });
    setLastSignedExport(exported);
    const blob = new Blob([exported.jsonl], { type: 'application/x-ndjson;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = exported.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleWalExportColumn = (colId: WalExportColumnId) => {
    setSelectedWalExportColumns((prev) => {
      if (prev.includes(colId)) {
        if (prev.length <= 1) return prev; // Keep at least 1 column selected
        return prev.filter((id) => id !== colId);
      }
      return [...prev, colId];
    });
  };

  const moveWalExportColumn = (colId: WalExportColumnId, direction: -1 | 1) => {
    setSelectedWalExportColumns((prev) => {
      const idx = prev.indexOf(colId);
      if (idx === -1) return prev;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const handleExportWalLedger = (format: 'csv' | 'json') => {
    const outcomesToExport = exportFilteredRowsOnly ? walFiltered.outcomes : storedRows;
    const tracesToExport = exportFilteredRowsOnly ? walFiltered.traces : streamFrames;
    const artifact = exportWalEvidenceLedgerArtifact(
      outcomesToExport,
      tracesToExport,
      format,
      new Date().toISOString(),
      { selectedColumns: selectedWalExportColumns }
    );
    setLastWalExport(artifact);
    const blob = new Blob([artifact.content], { type: artifact.mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = artifact.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadSpecBundle = () => {
    const markdown = [
      '# EVR Universe — UAI-1 Implementation Specification',
      `Engine Version: ${UAI_ENGINE_VERSION} · Wilson z=${UAI_WILSON_Z} · Min Adaptation Tasks=${UAI_ADAPTATION_MIN_TASKS}`,
      '',
      ...specSections.map(
        (sec) => `## ${sec.title}\nOwnership: \`${sec.ownership}\`\n\n${sec.summary}\n\n\`\`\`${sec.language}\n${sec.code}\n\`\`\`\n`
      ),
    ].join('\n');
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'UAI_1_EVR_IMPLEMENTATION_SPEC.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const passCount = conformanceResults.filter((r) => r.status === 'PASS').length;
  const blockedCount = conformanceResults.filter((r) => r.status === 'BLOCKED_EXTERNAL').length;
  const anyTierGateEligible = aggregation.by_tier.some((t) => t.policy_gate.eligible);

  return (
    <div className="space-y-6">
      {/* Page Header & Focus Segmented Control */}
      <div className="space-y-3">
        <div className="min-w-0">
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            14. UAI-1 Evidence &amp; Contracts · SQLite WAL Stream, Cryptographic Join Suite, Trace Join &amp; Go Spec
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 mt-1">
            UAI-1 Evidence &amp; Contract Conformance Workbench
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-4xl">
            Executable reference for the four UAI-1 evidence contracts over existing repositories
            (evr-universe, local-spark-agent, Nova-Claw, UMEP). Deterministic renderers compute;
            missing verification stays null, never zero.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="UAI-1 Workbench Sections"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
        >
          {(
            [
              { id: 'outcomes', label: 'SQLite Ledger & Live Stream' },
              { id: 'crypto_retry', label: 'Crypto Join & Wilson Suite' },
              { id: 'telemetry', label: 'Tool Allowlist & Traces' },
              { id: 'authority', label: 'Authority Gate & Math' },
              { id: 'evr_spec', label: 'EVR Go/SQLite Spec' },
              { id: 'evr_ucgi', label: 'EVR Ω & UCGI' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              data-testid={`uai-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-blue-700 text-white dark:bg-blue-600'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live 4-Metric Contract Strip (Single Elevation, Tabular Numerals) */}
      <div
        data-testid="uai-summary-strip"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Ledger Populations (per_attempt / per_task)
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50 mt-1">
            {aggregation.total_attempts} / {aggregation.total_tasks}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Ordered by max attempt_id · clock-skew immune
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Unverified Evidence (null preserved)
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50 mt-1">
            {aggregation.unverified_tasks} task{aggregation.unverified_tasks === 1 ? '' : 's'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Missing verification never coerced to false/0
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Adaptation Policy Gate (n &ge; {UAI_ADAPTATION_MIN_TASKS})
          </div>
          <div
            className={`text-xl font-bold font-mono tabular-nums mt-1 ${
              anyTierGateEligible
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-amber-700 dark:text-amber-400'
            }`}
          >
            {anyTierGateEligible ? 'SHADOW ELIGIBLE' : 'BLOCKED (n < 30)'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            PD authority: NONE · Wilson z={UAI_WILSON_Z}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            UAI-1 Conformance Contracts
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50 mt-1">
            {passCount} / {conformanceResults.length} PASS
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {blockedCount} external blocker (Spark run_command)
          </div>
        </div>
      </div>

      {/* TAB 1: SQLite Evidence Ledger, Real-Time Event Stream & Wilson Interval */}
      {activeTab === 'outcomes' && (
        <div className="space-y-6">
          {/* Real-Time SQLite Evidence Ledger Stream Visualizer */}
          <section
            data-testid="uai-live-stream-panel"
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                    Real-Time SQLite WAL Evidence Stream (Tool Invocations &amp; Outcomes)
                  </h2>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Stream incoming tool.invoked, tool.completed, 422 allowlist rejections, 409 conflicts,
                  and fsync-committed outcomes directly into the live SQLite ledger and Wilson table.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="uai-stream-toggle-btn"
                  onClick={() => {
                    if (streamCursor >= UAI_LIVE_STREAM_EVENTS.length) {
                      handleResetLedger();
                      setIsStreaming(true);
                    } else {
                      setIsStreaming((s) => !s);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap"
                >
                  {isStreaming ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause Stream</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>
                        {streamCursor >= UAI_LIVE_STREAM_EVENTS.length
                          ? 'Replay Stream'
                          : streamCursor > 0
                          ? 'Resume Stream'
                          : 'Start Stream'}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  data-testid="uai-stream-step-btn"
                  disabled={streamCursor >= UAI_LIVE_STREAM_EVENTS.length}
                  onClick={() => {
                    setIsStreaming(false);
                    stepStreamOnce();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 transition-colors whitespace-nowrap"
                >
                  <StepForward className="w-3.5 h-3.5" />
                  <span>Step Event</span>
                </button>

                <button
                  type="button"
                  data-testid="uai-stream-speed-btn"
                  onClick={() => setStreamSpeedMs((ms) => (ms === 900 ? 450 : 900))}
                  className="px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  {streamSpeedMs === 900 ? '1x (900ms)' : '2x (450ms)'}
                </button>

                <button
                  type="button"
                  data-testid="uai-stream-reset-btn"
                  onClick={handleResetLedger}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {/* 4-Stage SQLite WAL Ingestion Pipeline Strip */}
            {(() => {
              const latest = streamFrames[0] ?? null;
              const stages = [
                {
                  id: 'intake',
                  label: '1. Agent Tool / Outcome Intake',
                  active: Boolean(latest),
                  tone: 'blue',
                  meta: latest ? `${latest.kind} · ${latest.tool_name}` : 'Idle · awaiting event',
                },
                {
                  id: 'allowlist',
                  label: '2. Allowlist & SHA-256 Digest',
                  active: Boolean(latest),
                  tone: latest?.stageReached === 'ALLOWLIST_REJECTED' ? 'rose' : 'blue',
                  meta:
                    latest?.stageReached === 'ALLOWLIST_REJECTED'
                      ? '422 Rejected (forbidden stdout)'
                      : latest
                      ? `digest ${latest.digestShort}…`
                      : 'Set-intersection guard ready',
                },
                {
                  id: 'wal',
                  label: '3. SQLite WAL Tx (BEGIN IMMEDIATE)',
                  active:
                    latest?.stageReached === 'WAL_COMMITTED' ||
                    latest?.stageReached === 'WAL_CONFLICT_NOOP',
                  tone:
                    latest?.stageReached === 'WAL_CONFLICT_NOOP'
                      ? 'amber'
                      : latest?.stageReached === 'WAL_COMMITTED'
                      ? 'emerald'
                      : 'slate',
                  meta:
                    latest?.stageReached === 'WAL_COMMITTED'
                      ? `201 Committed · frame #${latest.frameNo}`
                      : latest?.stageReached === 'WAL_CONFLICT_NOOP'
                      ? '409 Conflict · zero mutation'
                      : 'Metadata event (agent_events.jsonl)',
                },
                {
                  id: 'wilson',
                  label: '4. fsync + Wilson Recompute',
                  active: latest?.stageReached === 'WAL_COMMITTED',
                  tone: latest?.stageReached === 'WAL_COMMITTED' ? 'emerald' : 'slate',
                  meta: `${aggregation.total_attempts} attempts · ${aggregation.total_tasks} tasks`,
                },
              ];
              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {stages.map((st, idx) => (
                    <div
                      key={st.id}
                      className={`rounded-md border p-3 transition-colors ${
                        st.active && st.tone === 'emerald'
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30'
                          : st.active && st.tone === 'rose'
                          ? 'border-rose-300 dark:border-rose-800 bg-rose-50/60 dark:bg-rose-950/30'
                          : st.active && st.tone === 'amber'
                          ? 'border-amber-300 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/30'
                          : st.active && st.tone === 'blue'
                          ? 'border-blue-300 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/30'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-900 dark:text-slate-100">
                        <span className="truncate">{st.label}</span>
                        {isStreaming && idx < 3 && (
                          <span
                            aria-hidden="true"
                            className="font-mono text-blue-700 dark:text-blue-400 uai-packet-travel shrink-0"
                          >
                            →
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400 mt-1 truncate">
                        {st.meta}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}

            {/* Live Incoming Tool & Outcome Stream Feed */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-2 font-mono tabular-nums">
                  {isStreaming && (
                    <span
                      aria-label="Stream active"
                      className="inline-block w-2 h-2 rounded-full bg-emerald-600 animate-pulse"
                    />
                  )}
                  <span>
                    Stream progress: {streamCursor} / {UAI_LIVE_STREAM_EVENTS.length} events
                    {isStreaming ? ' · streaming live' : streamCursor > 0 ? ' · paused' : ' · ready'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('crypto_retry')}
                  className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
                >
                  Open 8-Case Crypto Join &amp; Retry Test Suite →
                </button>
              </div>

              {/* Real-Time Text Query & Severity Filter Bar (filters both Stream & WAL Table) */}
              <div
                ref={walFilterBarRef}
                data-testid="uai-wal-filter-bar"
                className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 p-2.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70"
              >
                <div className="relative flex-1 min-w-0">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    data-testid="uai-wal-search-input"
                    value={walQuery}
                    onChange={(e) => setWalQuery(e.target.value)}
                    placeholder="Search traces, outcome_id, SHA-256 payload/config hashes, task_id, tool, or notes..."
                    aria-label="Search SQLite WAL execution traces and cryptographic hashes"
                    className="w-full pl-8 pr-8 py-1.5 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                  {walQuery && (
                    <button
                      type="button"
                      data-testid="uai-wal-search-clear-btn"
                      onClick={() => setWalQuery('')}
                      aria-label="Clear search query"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <div
                    role="group"
                    aria-label="Filter WAL evidence by severity"
                    className="inline-flex flex-wrap items-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 text-[11px]"
                  >
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'verified_pass', label: 'Verified Pass' },
                        { id: 'failed_rejected', label: 'Failed / Rejected' },
                        { id: 'unverified_null', label: 'Unverified Null' },
                        { id: 'conflict_error', label: 'Conflicts / 4xx' },
                      ] as const
                    ).map((sev) => (
                      <button
                        key={sev.id}
                        type="button"
                        data-testid={`uai-wal-severity-${sev.id}`}
                        onClick={() => setWalSeverity(sev.id)}
                        className={`px-2 py-1 rounded transition-colors whitespace-nowrap ${
                          walSeverity === sev.id
                            ? sev.id === 'failed_rejected' || sev.id === 'conflict_error'
                              ? 'bg-rose-600 text-white font-medium'
                              : sev.id === 'verified_pass'
                              ? 'bg-emerald-600 text-white font-medium'
                              : 'bg-blue-600 text-white font-medium'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        {sev.label}
                      </button>
                    ))}
                  </div>

                  <span
                    data-testid="uai-wal-filter-summary"
                    className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap px-1"
                  >
                    {walFiltered.outcomes.length}/{walFiltered.counts.allOutcomes} WAL ·{' '}
                    {walFiltered.traces.length}/{walFiltered.counts.allTraces} traces
                  </span>

                  {(walQuery.trim() !== '' || walSeverity !== 'all') && (
                    <button
                      type="button"
                      data-testid="uai-wal-reset-filters-btn"
                      onClick={() => {
                        setWalQuery('');
                        setWalSeverity('all');
                      }}
                      className="px-2 py-1 text-[11px] font-medium rounded border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div
                data-testid="uai-live-stream-feed"
                className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 divide-y divide-slate-200/80 dark:divide-slate-800/80 max-h-56 overflow-y-auto"
              >
                {streamFrames.length === 0 ? (
                  <div className="p-4 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-3">
                    <span>
                      No live stream events emitted yet. Press <strong>Start Stream</strong> or{' '}
                      <strong>Step Event</strong> to watch tool invocations, allowlist rejections,
                      and SQLite WAL commits animate into the ledger.
                    </span>
                  </div>
                ) : walFiltered.traces.length === 0 ? (
                  <div
                    data-testid="uai-stream-empty-filter"
                    className="p-4 text-xs text-slate-500 dark:text-slate-400"
                  >
                    No execution trace frames match the active query/severity filter ({streamFrames.length} total captured).
                  </div>
                ) : (
                  walFiltered.traces.map((frame) => {
                    const traceKey = `${frame.frameNo}-${frame.streamId}`;
                    const isPulsing = pulsingTraceKeys.has(traceKey);
                    const isAnomalyFlagged = flaggedTraceSet.has(traceKey);
                    const pulseClass = isPulsing
                      ? frame.stageReached === 'WAL_COMMITTED'
                        ? 'uai-badge-pulse-emerald'
                        : frame.stageReached === 'ALLOWLIST_REJECTED'
                        ? 'uai-badge-pulse-rose'
                        : frame.stageReached === 'WAL_CONFLICT_NOOP'
                        ? 'uai-badge-pulse-amber'
                        : 'uai-badge-pulse-blue'
                      : '';
                    const badgeTone =
                      frame.httpStatus === 201 || frame.httpStatus === 200
                        ? frame.stageReached === 'WAL_COMMITTED'
                          ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : 'border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                        : frame.httpStatus === 409
                        ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        : 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300';

                    return (
                      <div
                        key={traceKey}
                        data-testid={`uai-stream-row-${frame.frameNo}`}
                        className={`uai-stream-enter px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs transition-colors duration-300 ${
                          isAnomalyFlagged
                            ? 'bg-rose-50/45 dark:bg-rose-950/20'
                            : isPulsing
                            ? 'bg-blue-50/45 dark:bg-blue-950/25'
                            : 'hover:bg-slate-100/60 dark:hover:bg-slate-900/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono tabular-nums text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
                            #{String(frame.frameNo).padStart(2, '0')}
                          </span>
                          <span
                            className={`font-mono font-semibold text-[11px] shrink-0 ${
                              frame.stageReached === 'WAL_COMMITTED'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : frame.stageReached === 'ALLOWLIST_REJECTED'
                                ? 'text-rose-700 dark:text-rose-400'
                                : frame.stageReached === 'WAL_CONFLICT_NOOP'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-blue-700 dark:text-blue-400'
                            }`}
                          >
                            {frame.kind}
                          </span>
                          <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 shrink-0">
                            {frame.task_id} (att {frame.attempt_id})
                          </span>
                          <span className="text-slate-600 dark:text-slate-400 truncate">
                            {frame.summary}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-mono tabular-nums text-[11px] shrink-0 text-slate-500 dark:text-slate-400">
                          <span
                            className={
                              frame.executionLatencyMs > anomalyThresholds.maxExecutionLatencyMs
                                ? 'text-rose-700 dark:text-rose-400 font-semibold'
                                : 'text-blue-700 dark:text-blue-400'
                            }
                          >
                            {frame.executionLatencyMs.toFixed(0)}ms
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-700 dark:text-emerald-400">
                            {frame.cryptoVerifySpeedOps.toFixed(0)}/s
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{frame.digestShort}…</span>
                          {isAnomalyFlagged && (
                            <span
                              data-testid="uai-stream-anomaly-badge"
                              className={`px-1.5 py-0.5 rounded border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/70 text-[10px] font-semibold text-rose-700 dark:text-rose-300 whitespace-nowrap ${
                                isPulsing ? 'uai-badge-pulse-rose' : ''
                              }`}
                            >
                              ANOMALY
                            </span>
                          )}
                          <span
                            data-testid={isPulsing ? 'uai-trace-pulse-badge' : undefined}
                            className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold whitespace-nowrap ${badgeTone} ${pulseClass}`}
                          >
                            HTTP {frame.httpStatus}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </section>

          {/* Streaming Execution Latency & Cryptographic Verification Speed Chart */}
          <UaiLatencyCryptoChart series={telemetrySeries} isStreaming={isStreaming} />

          {/* Automated SQLite WAL Anomaly Detection Rule Engine */}
          <UaiAnomalyRuleEnginePanel
            report={anomalyReport}
            thresholds={anomalyThresholds}
            onChangeThresholds={setAnomalyThresholds}
            acknowledgedAlertIds={acknowledgedAlertIds}
            onToggleAcknowledge={handleToggleAcknowledgeAlert}
            onAcknowledgeAll={handleAcknowledgeAllAlerts}
            onInspectInWal={handleInspectAnomalyInWal}
            freshAlertIds={freshAlertIds}
            autoContainCritical={autoContainCritical}
            onToggleAutoContain={onToggleAutoContain}
            onTriggerContainment={
              onTriggerWalContainment
                ? () => onTriggerWalContainment(anomalyReport, 'manual_containment')
                : undefined
            }
            activeIncidentCount={activeIncidentCount}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* POST /v1/telemetry/outcomes Simulator */}
            <section className="lg:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                    POST /v1/telemetry/outcomes Simulator
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Server-derived canonical array SHA-256[:32] identity with 201 / 200 / 409 / 422 semantics.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetLedger}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Clear Notice</span>
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label
                    htmlFor="uai-trace-id"
                    className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    trace_id (32 lowercase hex)
                  </label>
                  <input
                    id="uai-trace-id"
                    type="text"
                    value={subTraceId}
                    onChange={(e) => setSubTraceId(e.target.value)}
                    className="w-full px-3 py-1.5 font-mono text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label
                      htmlFor="uai-task-id"
                      className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      task_id
                    </label>
                    <input
                      id="uai-task-id"
                      type="text"
                      value={subTaskId}
                      onChange={(e) => setSubTaskId(e.target.value)}
                      className="w-full px-3 py-1.5 font-mono text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="uai-attempt-id"
                      className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      attempt_id
                    </label>
                    <input
                      id="uai-attempt-id"
                      type="number"
                      min={0}
                      value={subAttemptId}
                      onChange={(e) => setSubAttemptId(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-3 py-1.5 font-mono tabular-nums text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="uai-tier"
                      className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Execution Tier
                    </label>
                    <select
                      id="uai-tier"
                      value={subTier}
                      onChange={(e) => setSubTier(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value="local_m5_gemma3_4b">local_m5_gemma3_4b</option>
                      <option value="rtx5070_gpt_oss_20b">rtx5070_gpt_oss_20b</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="uai-verified"
                      className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      verified (Tri-state)
                    </label>
                    <select
                      id="uai-verified"
                      value={subVerified}
                      onChange={(e) => setSubVerified(e.target.value as 'true' | 'false' | 'null')}
                      className="w-full px-2.5 py-1.5 font-mono text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value="true">true (verified pass)</option>
                      <option value="false">false (verified fail)</option>
                      <option value="null">null (unverified)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="uai-client-outcome-id"
                    className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Optional client outcome_id (must match derived ID or 422)
                  </label>
                  <input
                    id="uai-client-outcome-id"
                    type="text"
                    placeholder="Leave blank for server-derived canonical ID"
                    value={subClientOutcomeId}
                    onChange={(e) => setSubClientOutcomeId(e.target.value)}
                    className="w-full px-3 py-1.5 font-mono text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="pt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400 break-all">
                  Derived canonical ID: <span className="text-slate-800 dark:text-slate-200">{previewDerivedId}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  data-testid="uai-submit-valid-btn"
                  onClick={() => handleSubmitOutcome()}
                  className="px-3 py-2 text-xs font-medium rounded-md bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap"
                >
                  Submit Outcome (201/200)
                </button>
                <button
                  type="button"
                  data-testid="uai-submit-conflict-btn"
                  onClick={() =>
                    handleSubmitOutcome({
                      trace_id: SEED_TRACE_A,
                      task_id: 'spark-patch-001',
                      attempt_id: 0,
                      verified: true,
                      notes: 'Conflicting payload mutation on existing key',
                    })
                  }
                  className="px-3 py-2 text-xs font-medium rounded-md border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/70 transition-colors whitespace-nowrap"
                >
                  Test 409 Conflict
                </button>
                <button
                  type="button"
                  data-testid="uai-submit-replay-btn"
                  onClick={() => handleSubmitOutcome({ ...SEED_OUTCOMES[1], outcome_id: undefined })}
                  className="px-3 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  Test 200 Replay
                </button>
                <button
                  type="button"
                  data-testid="uai-submit-forged-btn"
                  onClick={() =>
                    handleSubmitOutcome({
                      outcome_id: 'deadbeef'.repeat(4),
                    })
                  }
                  className="px-3 py-2 text-xs font-medium rounded-md border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-950/70 transition-colors whitespace-nowrap"
                >
                  Test 422 Forged ID
                </button>
              </div>

              {lastSubmitResult && (
                <div
                  data-testid="uai-outcome-response"
                  className={`rounded-md border p-3 text-xs space-y-1 ${
                    lastSubmitResult.status === 201 || lastSubmitResult.status === 200
                      ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                      : lastSubmitResult.status === 409
                      ? 'border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                      : 'border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
                  }`}
                >
                  <div className="font-mono font-semibold">
                    HTTP {lastSubmitResult.status} · {lastSubmitResult.code}
                  </div>
                  <div>{lastSubmitResult.message}</div>
                  {lastSubmitResult.outcome_id && (
                    <div className="font-mono text-[11px] opacity-85 break-all">
                      outcome_id={lastSubmitResult.outcome_id}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Dual-Population Wilson & Probability Drive Estimator */}
            <section className="lg:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Dual-Population Wilson Aggregation (z = {UAI_WILSON_Z}) &amp; Probability Drive Gate
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Separates correlated retries (per_attempt) from final task outcomes (per_task,
                  selected by max attempt_id). Probability Drive estimates only — zero execution authority.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table
                  data-testid="uai-wilson-table"
                  className="w-full text-xs border-collapse"
                >
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                      <th className="py-2 pr-3 font-medium">Tier</th>
                      <th className="py-2 px-3 font-medium">Population</th>
                      <th className="py-2 px-3 font-medium text-right">s / n</th>
                      <th className="py-2 px-3 font-medium text-right">null</th>
                      <th className="py-2 px-3 font-medium text-right">Rate</th>
                      <th className="py-2 pl-3 font-medium text-right">Wilson 95% [lo, hi]</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums">
                    {aggregation.by_tier.map((tier) => (
                      <React.Fragment key={tier.tier}>
                        <tr>
                          <td className="py-2 pr-3 font-sans font-medium text-slate-900 dark:text-slate-100">
                            {tier.tier}
                          </td>
                          <td className="py-2 px-3 text-slate-600 dark:text-slate-400">
                            per_attempt
                          </td>
                          <td className="py-2 px-3 text-right text-slate-800 dark:text-slate-200">
                            {tier.per_attempt.successes} / {tier.per_attempt.n}
                          </td>
                          <td className="py-2 px-3 text-right text-slate-500">
                            {tier.per_attempt.unverified}
                          </td>
                          <td className="py-2 px-3 text-right text-slate-800 dark:text-slate-200">
                            {tier.per_attempt.rate === null
                              ? 'null'
                              : tier.per_attempt.rate.toFixed(3)}
                          </td>
                          <td className="py-2 pl-3 text-right text-slate-700 dark:text-slate-300">
                            {tier.per_attempt.lo === null
                              ? '[null, null]'
                              : `[${tier.per_attempt.lo.toFixed(3)}, ${tier.per_attempt.hi?.toFixed(3)}]`}
                          </td>
                        </tr>
                        <tr className="bg-slate-50/70 dark:bg-slate-800/30">
                          <td className="py-2 pr-3 font-sans text-slate-500 dark:text-slate-400">
                            Policy Gate · PD Estimate
                          </td>
                          <td className="py-2 px-3 font-semibold text-blue-700 dark:text-blue-400">
                            per_task
                          </td>
                          <td className="py-2 px-3 text-right font-semibold text-slate-900 dark:text-slate-50">
                            {tier.per_task.successes} / {tier.per_task.n}
                          </td>
                          <td className="py-2 px-3 text-right text-slate-500">
                            {tier.per_task.unverified}
                          </td>
                          <td className="py-2 px-3 text-right font-semibold text-slate-900 dark:text-slate-50">
                            {tier.per_task.rate === null ? 'null' : tier.per_task.rate.toFixed(3)}
                          </td>
                          <td className="py-2 pl-3 text-right font-semibold text-slate-900 dark:text-slate-50">
                            {tier.per_task.lo === null
                              ? '[null, null]'
                              : `[${tier.per_task.lo.toFixed(3)}, ${tier.per_task.hi?.toFixed(3)}]`}
                          </td>
                        </tr>
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Policy Gate & Probability Drive Read-Only Notes */}
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800 pt-3 space-y-2">
                {aggregation.by_tier.map((tier) => (
                  <div key={`gate-${tier.tier}`} className="pt-2 first:pt-0 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {tier.tier}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        PD posterior:{' '}
                        {tier.probability_drive_estimate.posterior_mean === null
                          ? 'null'
                          : tier.probability_drive_estimate.posterior_mean.toFixed(3)}{' '}
                        · width:{' '}
                        {tier.probability_drive_estimate.epistemic_uncertainty === null
                          ? 'null'
                          : tier.probability_drive_estimate.epistemic_uncertainty.toFixed(3)}{' '}
                        · authority: {tier.probability_drive_estimate.execution_authority}
                      </span>
                    </div>
                    <p
                      className={`mt-1 ${
                        tier.policy_gate.eligible
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {tier.policy_gate.reason}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Stored Append-Only Outcome Ledger Table */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Durable Outcome Ledger (outcomes.jsonl + SQLite WAL Contract)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Notice spark-patch-001 attempt 0 has a later wall-clock timestamp than attempt 1;
                  per_task deterministically selects attempt 1 by numeric attempt_id.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {storedRows.length} outcomes · {streamFrames.length} traces · fsync=true
                </span>
                <input
                  ref={walFileInputRef}
                  type="file"
                  accept=".jsonl,.json,.txt"
                  className="hidden"
                  aria-label="Import external outcomes JSONL file"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const raw = await file.text();
                      const lines = raw
                        .replace(/\r\n/g, '\n')
                        .split('\n')
                        .map((l) => l.trim())
                        .filter(Boolean);
                      let parsedItems: unknown[] = [];
                      if (lines.length === 1 && lines[0].startsWith('[')) {
                        const arr = JSON.parse(raw);
                        if (Array.isArray(arr)) parsedItems = arr;
                      } else {
                        for (const line of lines) {
                          parsedItems.push(JSON.parse(line));
                        }
                      }
                      let created = 0;
                      let idempotent = 0;
                      let rejected = 0;
                      for (const item of parsedItems.slice(0, 200)) {
                        if (!item || typeof item !== 'object') {
                          rejected++;
                          continue;
                        }
                        const rec = item as Partial<OutcomeSubmission> & {
                          verified_pass?: boolean | null;
                        };
                        const resolvedVerified =
                          rec.verified === true || rec.verified === false || rec.verified === null
                            ? rec.verified
                            : rec.verified_pass === true ||
                              rec.verified_pass === false ||
                              rec.verified_pass === null
                            ? rec.verified_pass
                            : null;
                        const result = store.submit({
                          outcome_id: typeof rec.outcome_id === 'string' ? rec.outcome_id : undefined,
                          trace_id: typeof rec.trace_id === 'string' ? rec.trace_id : SEED_TRACE_A,
                          task_id: typeof rec.task_id === 'string' ? rec.task_id : `imported-${Date.now()}`,
                          attempt_id: typeof rec.attempt_id === 'number' ? rec.attempt_id : 0,
                          tier: typeof rec.tier === 'string' ? rec.tier : 'local_rtx5070_12b',
                          model_id:
                            typeof rec.model_id === 'string' && rec.model_id.trim()
                              ? rec.model_id.trim()
                              : 'gemma3-12b-en-code',
                          verified: resolvedVerified,
                          verifier_event_seq:
                            typeof rec.verifier_event_seq === 'number' ? rec.verifier_event_seq : null,
                          engine_version:
                            typeof rec.engine_version === 'string' ? rec.engine_version : UAI_ENGINE_VERSION,
                          config_version:
                            typeof rec.config_version === 'string' ? rec.config_version : 'v1.0.0-imported',
                          config_sha256:
                            typeof rec.config_sha256 === 'string' && rec.config_sha256.length === 64
                              ? rec.config_sha256
                              : DEMO_CONFIG_SHA256,
                          recorded_at:
                            typeof rec.recorded_at === 'string' ? rec.recorded_at : new Date().toISOString(),
                          notes: typeof rec.notes === 'string' ? rec.notes : `Imported from ${file.name}`,
                        });
                        if (result.status === 201) created++;
                        else if (result.status === 200) idempotent++;
                        else rejected++;
                      }
                      setStoreVersion((v) => v + 1);
                      setWalImportNotice({
                        kind: created + idempotent > 0 ? 'success' : 'error',
                        text: `Imported ${file.name}: ${created} committed (201), ${idempotent} idempotent (200), ${rejected} rejected (409/422).`,
                      });
                    } catch {
                      setWalImportNotice({
                        kind: 'error',
                        text: `Failed to parse ${file.name} as valid JSONL or JSON array of UAI-1 outcomes.`,
                      });
                    } finally {
                      e.target.value = '';
                    }
                  }}
                />
                <button
                  type="button"
                  data-testid="uai-wal-import-jsonl-btn"
                  onClick={() => walFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import JSONL</span>
                </button>
                <button
                  type="button"
                  data-testid="uai-wal-columns-toggle-btn"
                  aria-expanded={showWalColumnCustomizer}
                  onClick={() => setShowWalColumnCustomizer((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                    showWalColumnCustomizer
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span className="tabular-nums">
                    Columns ({selectedWalExportColumns.length}/{WAL_EXPORT_COLUMN_CATALOG.length})
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="uai-wal-export-csv-btn"
                  onClick={() => handleExportWalLedger('csv')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
                <button
                  type="button"
                  data-testid="uai-wal-export-json-btn"
                  onClick={() => handleExportWalLedger('json')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export JSON</span>
                </button>
              </div>
            </div>

            {showWalColumnCustomizer && (
              <div
                data-testid="uai-wal-column-customizer"
                className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70 p-4 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      Customize Exported CSV &amp; JSON Columns
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Toggle fields and adjust column order before downloading. Both CSV headers and JSON object keys reflect this schema.
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {WAL_EXPORT_COLUMN_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        data-testid={`uai-wal-col-preset-${preset.id}`}
                        onClick={() => setSelectedWalExportColumns([...preset.columns])}
                        className="px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        {preset.label}
                      </button>
                    ))}
                    <label className="inline-flex items-center gap-1.5 pl-2 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        data-testid="uai-wal-export-filtered-toggle"
                        checked={exportFilteredRowsOnly}
                        onChange={(e) => setExportFilteredRowsOnly(e.target.checked)}
                      />
                      <span>
                        Export filtered rows only ({walFiltered.outcomes.length} outcomes / {walFiltered.traces.length} traces)
                      </span>
                    </label>
                  </div>
                </div>

                {/* Ordered Column Selector Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {WAL_EXPORT_COLUMN_CATALOG.map((col) => {
                    const orderIdx = selectedWalExportColumns.indexOf(col.id);
                    const isChecked = orderIdx !== -1;
                    const isOnlyRemaining = isChecked && selectedWalExportColumns.length <= 1;
                    return (
                      <div
                        key={col.id}
                        className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded border transition-colors ${
                          isChecked
                            ? 'border-blue-300 dark:border-blue-800/80 bg-white dark:bg-slate-900'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-950/50 opacity-75'
                        }`}
                      >
                        <label className="flex items-start gap-2 min-w-0 cursor-pointer flex-1">
                          <input
                            type="checkbox"
                            data-testid={`uai-wal-col-check-${col.id}`}
                            checked={isChecked}
                            disabled={isOnlyRemaining}
                            onChange={() => toggleWalExportColumn(col.id)}
                            className="mt-0.5 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              {isChecked && (
                                <span className="font-mono tabular-nums text-[10px] text-blue-700 dark:text-blue-400 font-semibold">
                                  #{orderIdx + 1}
                                </span>
                              )}
                              <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                {col.label}
                              </span>
                            </div>
                            <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 truncate">
                              CSV: {col.csvHeader} · JSON: {col.jsonOutcomeKey}
                            </div>
                          </div>
                        </label>
                        {isChecked && (
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              aria-label={`Move ${col.label} earlier in export order`}
                              data-testid={`uai-wal-col-up-${col.id}`}
                              disabled={orderIdx === 0}
                              onClick={() => moveWalExportColumn(col.id, -1)}
                              className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-30"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Move ${col.label} later in export order`}
                              data-testid={`uai-wal-col-down-${col.id}`}
                              disabled={orderIdx === selectedWalExportColumns.length - 1}
                              onClick={() => moveWalExportColumn(col.id, 1)}
                              className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-30"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Live Ordered Header Preview */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="min-w-0 font-mono text-[11px] text-slate-600 dark:text-slate-400 truncate">
                    <span className="text-slate-500 mr-1.5">Active CSV header order:</span>
                    <span
                      data-testid="uai-wal-columns-preview"
                      className="text-slate-900 dark:text-slate-100"
                    >
                      {selectedWalExportColumns.join(',')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleExportWalLedger('csv')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      <Download className="w-3 h-3" />
                      Download Custom CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportWalLedger('json')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded bg-blue-700 hover:bg-blue-800 text-white whitespace-nowrap"
                    >
                      <Download className="w-3 h-3" />
                      Download Custom JSON
                    </button>
                  </div>
                </div>
              </div>
            )}

            {walImportNotice && (
              <div
                data-testid="uai-wal-import-receipt"
                className={`px-3 py-2 rounded-md border text-xs font-mono ${
                  walImportNotice.kind === 'success'
                    ? 'border-blue-200 dark:border-blue-900/70 bg-blue-50/70 dark:bg-blue-950/30 text-blue-800 dark:text-blue-300'
                    : 'border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                }`}
              >
                {walImportNotice.text}
              </div>
            )}

            {lastWalExport && (
              <div
                data-testid="uai-wal-export-receipt"
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-mono"
              >
                <span className="text-emerald-800 dark:text-emerald-300">
                  Exported {lastWalExport.filename} ({lastWalExport.outcomeCount} outcomes +{' '}
                  {lastWalExport.executionTraceCount} traces · {lastWalExport.selectedColumns.length} cols)
                </span>
                <span className="text-slate-600 dark:text-slate-400">
                  SHA-256: {lastWalExport.artifactSha256.slice(0, 16)}…
                </span>
              </div>
            )}

            <div className="overflow-x-auto">
              <table data-testid="uai-outcome-ledger-table" className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-3 font-medium">outcome_id / sha256</th>
                    <th className="py-2 px-3 font-medium">task_id</th>
                    <th className="py-2 px-3 font-medium text-right">attempt</th>
                    <th className="py-2 px-3 font-medium">tier</th>
                    <th className="py-2 px-3 font-medium">verified</th>
                    <th className="py-2 px-3 font-medium">recorded_at</th>
                    <th className="py-2 pl-3 font-medium">notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums">
                  {walFiltered.outcomes.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        data-testid="uai-outcome-ledger-empty"
                        className="py-6 text-center font-sans text-xs text-slate-500 dark:text-slate-400"
                      >
                        No WAL outcomes match{' '}
                        {walQuery.trim() ? `query "${walQuery.trim()}"` : 'the active severity filter'}.
                      </td>
                    </tr>
                  ) : (
                    walFiltered.outcomes.map((row) => {
                      const isFresh = row.outcome_id === latestCommittedId;
                      const isPulsingWal = pulsingWalIds.has(row.outcome_id);
                      const isAnomalyFlagged = flaggedOutcomeSet.has(row.outcome_id);
                      return (
                        <tr
                          key={row.outcome_id}
                          className={`transition-colors duration-300 hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                            isFresh || isPulsingWal
                              ? 'uai-wal-commit bg-emerald-50/70 dark:bg-emerald-950/30'
                              : isAnomalyFlagged
                              ? 'bg-rose-50/40 dark:bg-rose-950/20'
                              : ''
                          }`}
                        >
                          <td className="py-2 pr-3 text-slate-700 dark:text-slate-300">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span>{row.outcome_id.slice(0, 12)}…</span>
                              {(isFresh || isPulsingWal) && (
                                <span
                                  data-testid="uai-wal-new-badge"
                                  className={`px-1.5 py-0.5 rounded border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/70 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap ${
                                    isPulsingWal ? 'uai-badge-pulse-emerald' : ''
                                  }`}
                                >
                                  NEW WAL · SHA-256
                                </span>
                              )}
                              {isAnomalyFlagged && (
                                <span
                                  data-testid="uai-wal-anomaly-badge"
                                  className={`px-1.5 py-0.5 rounded border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/70 text-[10px] font-semibold text-rose-700 dark:text-rose-300 whitespace-nowrap ${
                                    isPulsingWal ? 'uai-badge-pulse-rose' : ''
                                  }`}
                                >
                                  ANOMALY
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 dark:text-slate-500">
                              hash {row.payload_hash.slice(0, 10)}… · trace {row.trace_id.slice(0, 8)}…
                            </div>
                          </td>
                          <td className="py-2 px-3 text-slate-900 dark:text-slate-100">{row.task_id}</td>
                          <td className="py-2 px-3 text-right text-slate-800 dark:text-slate-200">
                            {row.attempt_id}
                          </td>
                          <td className="py-2 px-3 font-sans text-slate-600 dark:text-slate-400">
                            {row.tier}
                          </td>
                          <td className="py-2 px-3">
                            <span
                              className={
                                row.verified === true
                                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                  : row.verified === false
                                  ? 'text-rose-700 dark:text-rose-400 font-semibold'
                                  : 'text-slate-500 dark:text-slate-400'
                              }
                            >
                              {row.verified === null ? 'null' : String(row.verified)}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-slate-500 dark:text-slate-400">
                            {row.recorded_at.slice(11, 19)}Z
                          </td>
                          <td className="py-2 pl-3 font-sans text-slate-600 dark:text-slate-400 max-w-xs truncate">
                            {row.notes}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Cryptographic Outcome Join, Retry-Aware Wilson (z=1.96) & Signed JSONL Export */}
      {activeTab === 'crypto_retry' && (
        <div className="space-y-6">
          {/* Primary Suite Section: Cryptographic Outcome Join & Retry-Aware Aggregation + Signed Export */}
          <section
            data-testid="uai-crypto-retry-suite"
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  UAI-1 Cryptographic Outcome Join &amp; Retry-Aware Aggregation Test Suite
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Executable verification of canonical JSON-array outcome_id derivation, asymmetric
                  3-log trace joins, non-mutating 409/422 guards, clock-skew retry selection, and
                  Wilson z={UAI_WILSON_Z} aggregation boundaries.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div
                  role="group"
                  aria-label="Filter test category"
                  className="inline-flex items-center gap-1 p-1 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                >
                  {(
                    [
                      { id: 'ALL', label: `All (${cryptoSuiteReport.total})` },
                      { id: 'CRYPTO_JOIN', label: 'Crypto Join (4)' },
                      { id: 'RETRY_AGGREGATION', label: 'Retry Aggregation (4)' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      data-testid={`uai-suite-filter-${cat.id}`}
                      onClick={() => setCryptoCategoryFilter(cat.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        cryptoCategoryFilter === cat.id
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  data-testid="uai-run-crypto-suite-btn"
                  onClick={() => setCryptoSuiteReport(runCryptoJoinAndRetrySuite())}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Re-run Suite</span>
                </button>

                <button
                  type="button"
                  data-testid="uai-export-signed-audit-btn"
                  onClick={handleExportSignedAuditJsonl}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Signed Audit (.jsonl)</span>
                </button>
              </div>
            </div>

            {lastSignedExport && signedAuditVerification && (
              <div
                data-testid="uai-signed-audit-receipt"
                className="rounded-md border border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 p-3.5 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono font-semibold text-emerald-900 dark:text-emerald-200">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>
                      Signed JSONL Exported · {lastSignedExport.filename} ({lastSignedExport.lineCount}{' '}
                      lines · {lastSignedExport.passedAssertions}/{lastSignedExport.totalAssertions}{' '}
                      assertions)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="uai-toggle-signed-preview-btn"
                      onClick={() => setShowSignedPreview((v) => !v)}
                      className="px-2 py-1 text-[11px] font-medium rounded border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 whitespace-nowrap"
                    >
                      {showSignedPreview ? 'Hide Signed JSONL' : 'Inspect Signed JSONL'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy('signed-audit-jsonl', lastSignedExport.jsonl)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 whitespace-nowrap"
                    >
                      {copiedKey === 'signed-audit-jsonl' ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy JSONL</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <div className="font-mono text-[11px] text-emerald-900/90 dark:text-emerald-300 flex flex-wrap gap-x-4 gap-y-1 break-all">
                  <span>
                    Verify:{' '}
                    <strong>
                      {signedAuditVerification.valid ? 'HMAC-SHA256 CHAIN VALID' : 'INVALID'}
                    </strong>
                  </span>
                  <span>chain_tip={lastSignedExport.chainTipSha256.slice(0, 20)}…</span>
                  <span>hmac_sha256={lastSignedExport.signatureHmacSha256.slice(0, 24)}…</span>
                </div>
                {showSignedPreview && (
                  <pre
                    data-testid="uai-signed-jsonl-preview"
                    className="p-3 rounded bg-slate-950 text-slate-100 font-mono text-[11px] leading-relaxed max-h-56 overflow-auto border border-slate-800"
                  >
                    <code>{lastSignedExport.jsonl}</code>
                  </pre>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400 border-y border-slate-200 dark:border-slate-800 py-2.5">
              <span>
                Combined Suite Verdict:{' '}
                <strong
                  className={
                    cryptoSuiteReport.failed === 0 &&
                    retryWilsonReport.failed === 0 &&
                    outcomesReconciliation.allPassed
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }
                >
                  {cryptoSuiteReport.passed +
                    retryWilsonReport.passed +
                    outcomesReconciliation.passedTests}{' '}
                  /{' '}
                  {cryptoSuiteReport.total +
                    retryWilsonReport.total +
                    outcomesReconciliation.totalTests}{' '}
                  PASSED
                </strong>{' '}
                · Crypto/Retry {cryptoSuiteReport.passed}/{cryptoSuiteReport.total} · Wilson z=
                {UAI_WILSON_Z} {retryWilsonReport.passed}/{retryWilsonReport.total} · outcomes.jsonl{' '}
                {outcomesReconciliation.passedTests}/{outcomesReconciliation.totalTests}
              </span>
              <span>Executed at {cryptoSuiteReport.executedAt.slice(11, 19)}Z</span>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
              <div className="xl:col-span-8 overflow-x-auto">
                <table
                  data-testid="uai-crypto-retry-table"
                  className="w-full table-fixed text-xs border-collapse"
                >
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                      <th className="w-14 py-1.5 pr-2 font-medium">ID</th>
                      <th className="w-16 py-1.5 px-2 font-medium">Type</th>
                      <th className="py-1.5 px-2 font-medium">Assertion</th>
                      <th className="w-14 py-1.5 px-2 font-medium">Result</th>
                      <th className="w-20 py-1.5 pl-2 font-medium text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {cryptoSuiteReport.cases
                      .filter(
                        (c) => cryptoCategoryFilter === 'ALL' || c.category === cryptoCategoryFilter
                      )
                      .map((tc) => {
                        const isSelected = selectedTestId === tc.id;
                        return (
                          <tr
                            key={tc.id}
                            onClick={() => setSelectedTestId(tc.id)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-blue-50/80 dark:bg-blue-950/35'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <td className="py-2 pr-2 font-mono font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                              {tc.id}
                            </td>
                            <td className="py-2 px-2 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {tc.category === 'CRYPTO_JOIN' ? 'JOIN' : 'RETRY'}
                            </td>
                            <td className="py-2 px-2 min-w-0">
                              <div className="font-medium text-slate-900 dark:text-slate-100 leading-snug truncate">
                                {tc.name}
                              </div>
                              <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {tc.actual}
                              </div>
                            </td>
                            <td className="py-2 px-2 font-mono font-semibold whitespace-nowrap">
                              <span
                                className={
                                  tc.passed
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-rose-700 dark:text-rose-400'
                                }
                              >
                                {tc.passed ? 'PASS' : 'FAIL'}
                              </span>
                            </td>
                            <td className="py-2 pl-2 font-mono tabular-nums text-right text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {tc.durationMs.toFixed(2)} ms
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>

              {(() => {
                const activeCase =
                  cryptoSuiteReport.cases.find((c) => c.id === selectedTestId) ??
                  cryptoSuiteReport.cases[0];
                if (!activeCase) return null;
                return (
                  <div
                    data-testid="uai-crypto-proof-panel"
                    className="xl:col-span-4 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800 font-mono">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        Selected Proof · {activeCase.id}
                      </span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                        {activeCase.passed ? 'VERIFIED PASS' : 'FAILED'}
                      </span>
                    </div>
                    <div className="font-medium text-slate-900 dark:text-slate-100 leading-snug">
                      {activeCase.name}
                    </div>
                    <div className="space-y-1">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Expected Contract
                      </div>
                      <div className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {activeCase.expected}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Observed Output
                      </div>
                      <div className="font-mono text-[11px] text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-800 p-2 break-words">
                        {activeCase.actual}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Cryptographic / Statistical Proof
                      </div>
                      <div className="font-mono text-[11px] text-blue-800 dark:text-blue-300 bg-blue-50/70 dark:bg-blue-950/30 rounded border border-blue-200/80 dark:border-blue-900/60 p-2 break-all">
                        {activeCase.proof}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </section>

          {/* Section 2: Retry-Aware Wilson Interval (z=1.96) Test Suite (per_attempt & per_task) */}
          <section
            data-testid="uai-retry-wilson-suite"
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Retry-Aware Wilson Interval (z = {UAI_WILSON_Z}) Test Suite — per_attempt &amp;
                  per_task Populations
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Verifies fixed-literal z={UAI_WILSON_Z} score intervals, correlated retry
                  isolation, clock-skew attempt_id precedence, null domain guards, and n &ge; 30
                  policy thresholds across both populations.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div
                  role="group"
                  aria-label="Filter Wilson population"
                  className="inline-flex items-center gap-1 p-1 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                >
                  {(
                    [
                      { id: 'ALL', label: `All (${retryWilsonReport.total})` },
                      { id: 'per_task', label: 'per_task' },
                      { id: 'both', label: 'per_attempt + per_task' },
                    ] as const
                  ).map((pop) => (
                    <button
                      key={pop.id}
                      type="button"
                      data-testid={`uai-wilson-filter-${pop.id}`}
                      onClick={() => setWilsonPopulationFilter(pop.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        wilsonPopulationFilter === pop.id
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {pop.label}
                    </button>
                  ))}
                </div>

                <label className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-600 dark:text-slate-400">
                  <span>Gate Threshold</span>
                  <select
                    aria-label="Wilson policy gate threshold"
                    data-testid="uai-wilson-threshold-select"
                    value={String(wilsonThreshold)}
                    onChange={(e) => setWilsonThreshold(Number(e.target.value))}
                    className="px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="0.8">0.80</option>
                    <option value="0.85">0.85</option>
                    <option value="0.9">0.90</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table
                data-testid="uai-wilson-suite-table"
                className="w-full text-xs border-collapse"
              >
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-3 font-medium">ID</th>
                    <th className="py-2 px-2 font-medium">Population</th>
                    <th className="py-2 px-2 font-medium">Verification Test</th>
                    <th className="py-2 px-2 font-medium">Observed Output</th>
                    <th className="py-2 pl-2 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {retryWilsonReport.cases
                    .filter(
                      (c) =>
                        wilsonPopulationFilter === 'ALL' ||
                        c.population === wilsonPopulationFilter
                    )
                    .map((tc) => (
                      <tr key={tc.id}>
                        <td className="py-2 pr-3 font-mono font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {tc.id}
                        </td>
                        <td className="py-2 px-2 font-mono text-[11px] text-blue-700 dark:text-blue-400 whitespace-nowrap">
                          {tc.population === 'both' ? 'per_attempt + per_task' : tc.population}
                        </td>
                        <td className="py-2 px-2">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {tc.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {tc.formulaProof}
                          </div>
                        </td>
                        <td className="py-2 px-2 font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-300">
                          {tc.actual}
                        </td>
                        <td className="py-2 pl-2 font-mono font-semibold text-right whitespace-nowrap">
                          <span
                            className={
                              tc.passed
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }
                          >
                            {tc.passed ? 'PASS' : 'FAIL'}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {/* Live Dual-Population Comparison + Interactive Scenario Sandbox */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t border-slate-200 dark:border-slate-800 items-start">
              <div className="lg:col-span-7 space-y-2.5">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Live SQLite Ledger Dual-Population Comparison (z = {UAI_WILSON_Z})
                </div>
                <div className="overflow-x-auto">
                  <table
                    data-testid="uai-wilson-live-populations"
                    className="w-full text-xs border-collapse font-mono tabular-nums"
                  >
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400 font-sans">
                        <th className="py-1.5 pr-2 font-medium">Scope</th>
                        <th className="py-1.5 px-2 font-medium">per_attempt [lo, hi]</th>
                        <th className="py-1.5 px-2 font-medium">per_task [lo, hi]</th>
                        <th className="py-1.5 pl-2 font-medium text-right">Policy Gate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                      {retryWilsonReport.livePopulations.map((row) => (
                        <tr key={row.scopeLabel}>
                          <td className="py-2 pr-2 font-sans font-medium text-slate-900 dark:text-slate-100">
                            {row.scopeLabel}
                          </td>
                          <td className="py-2 px-2 text-slate-700 dark:text-slate-300">
                            {row.per_attempt.successes}/{row.per_attempt.n}{' '}
                            {row.per_attempt.lo === null
                              ? '[null, null]'
                              : `[${row.per_attempt.lo.toFixed(3)}, ${row.per_attempt.hi?.toFixed(3)}]`}{' '}
                            <span className="text-slate-400">
                              (null:{row.per_attempt.unverified})
                            </span>
                          </td>
                          <td className="py-2 px-2 font-semibold text-slate-900 dark:text-slate-50">
                            {row.per_task.successes}/{row.per_task.n}{' '}
                            {row.per_task.lo === null
                              ? '[null, null]'
                              : `[${row.per_task.lo.toFixed(3)}, ${row.per_task.hi?.toFixed(3)}]`}{' '}
                            <span className="font-normal text-slate-400">
                              (null:{row.per_task.unverified})
                            </span>
                          </td>
                          <td className="py-2 pl-2 text-right whitespace-nowrap">
                            <span
                              className={
                                row.policyGate.eligible
                                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                  : 'text-amber-700 dark:text-amber-400'
                              }
                            >
                              {row.policyGate.eligible ? 'ELIGIBLE' : `BLOCKED (n=${row.per_task.n})`}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Dual-Population Retry Scenario Sandbox */}
              <div
                data-testid="uai-wilson-sandbox"
                className="lg:col-span-5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    Dual-Population Retry Sandbox
                  </span>
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      data-testid="uai-sandbox-preset-flaky"
                      onClick={() =>
                        setWilsonSandbox({
                          tasksPassingFirstTry: 1,
                          tasksPassingOnRetry: 2,
                          failedRetriesPerRecoveredTask: 2,
                          tasksFailingAllAttempts: 0,
                          attemptsPerFailedTask: 2,
                          unverifiedTasks: 1,
                          threshold: wilsonThreshold,
                        })
                      }
                      className="px-2 py-0.5 text-[11px] rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800"
                    >
                      Flaky Retries
                    </button>
                    <button
                      type="button"
                      data-testid="uai-sandbox-preset-shadow30"
                      onClick={() => {
                        setWilsonThreshold(0.8);
                        setWilsonSandbox({
                          tasksPassingFirstTry: 24,
                          tasksPassingOnRetry: 5,
                          failedRetriesPerRecoveredTask: 2,
                          tasksFailingAllAttempts: 1,
                          attemptsPerFailedTask: 2,
                          unverifiedTasks: 0,
                          threshold: 0.8,
                        });
                      }}
                      className="px-2 py-0.5 text-[11px] rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800"
                    >
                      30-Task Gate Pass
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-1">
                    <span className="block text-[11px] text-slate-500">1st-Try Pass</span>
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={wilsonSandbox.tasksPassingFirstTry}
                      onChange={(e) =>
                        setWilsonSandbox((s) => ({
                          ...s,
                          tasksPassingFirstTry: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[11px] text-slate-500">Retry Pass</span>
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={wilsonSandbox.tasksPassingOnRetry}
                      onChange={(e) =>
                        setWilsonSandbox((s) => ({
                          ...s,
                          tasksPassingOnRetry: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[11px] text-slate-500">Fails/Retry</span>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={wilsonSandbox.failedRetriesPerRecoveredTask}
                      onChange={(e) =>
                        setWilsonSandbox((s) => ({
                          ...s,
                          failedRetriesPerRecoveredTask: Math.max(1, Number(e.target.value) || 1),
                        }))
                      }
                      className="w-full px-2 py-1 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[11px] text-slate-500">All-Fail Tasks</span>
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={wilsonSandbox.tasksFailingAllAttempts}
                      onChange={(e) =>
                        setWilsonSandbox((s) => ({
                          ...s,
                          tasksFailingAllAttempts: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-[11px] text-slate-500">Unverified null</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={wilsonSandbox.unverifiedTasks}
                      onChange={(e) =>
                        setWilsonSandbox((s) => ({
                          ...s,
                          unverifiedTasks: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2 py-1 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </label>
                  <div className="flex flex-col justify-end font-mono text-[11px] text-slate-500">
                    <span>Δ Rate</span>
                    <span className="font-semibold text-blue-700 dark:text-blue-400">
                      {wilsonSandboxResult.divergencePctPts === null
                        ? 'null'
                        : `+${wilsonSandboxResult.divergencePctPts.toFixed(1)} pp`}
                    </span>
                  </div>
                </div>

                <div
                  data-testid="uai-wilson-sandbox-readout"
                  className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 font-mono tabular-nums text-[11px] space-y-1"
                >
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">per_attempt:</span>
                    <span className="text-slate-800 dark:text-slate-200">
                      {wilsonSandboxResult.per_attempt.successes}/
                      {wilsonSandboxResult.per_attempt.n}{' '}
                      {wilsonSandboxResult.per_attempt.lo === null
                        ? '[null, null]'
                        : `[${wilsonSandboxResult.per_attempt.lo.toFixed(3)}, ${wilsonSandboxResult.per_attempt.hi?.toFixed(3)}]`}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-blue-700 dark:text-blue-400 font-semibold">
                      per_task:
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-50">
                      {wilsonSandboxResult.per_task.successes}/{wilsonSandboxResult.per_task.n}{' '}
                      {wilsonSandboxResult.per_task.lo === null
                        ? '[null, null]'
                        : `[${wilsonSandboxResult.per_task.lo.toFixed(3)}, ${wilsonSandboxResult.per_task.hi?.toFixed(3)}]`}
                    </span>
                  </div>
                  <div
                    className={`pt-1 border-t border-slate-200 dark:border-slate-800 font-sans ${
                      wilsonSandboxResult.policyGate.eligible
                        ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {wilsonSandboxResult.policyGate.reason}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: outcomes.jsonl Cryptographic Reconciliation Test Suite (OJ-01..OJ-05) */}
          <section
            data-testid="uai-outcomes-jsonl-suite"
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  outcomes.jsonl Cryptographic Reconciliation Suite (OJ-01–OJ-05)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Verifies exact trace_id, task_id, and SHA-256[:32] canonical outcome_id digests
                  against outcomes.jsonl records; inject adversarial faults to confirm detection.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 shrink-0">
                {(
                  [
                    { id: 'clean', label: 'Clean Ledger' },
                    { id: 'trace_id_mismatch', label: 'trace_id Mismatch' },
                    { id: 'task_id_mismatch', label: 'task_id Mismatch' },
                    { id: 'forged_outcome_id', label: 'Forged outcome_id' },
                    { id: 'delimiter_collision', label: 'Delimiter Collision' },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`uai-jsonl-fault-${preset.id}`}
                    onClick={() => setJsonlFaultPreset(preset.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                      jsonlFaultPreset === preset.id
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
              <div className="xl:col-span-6 overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                      <th className="py-1.5 pr-2 font-medium">ID</th>
                      <th className="py-1.5 px-2 font-medium">Reconciliation Assertion</th>
                      <th className="py-1.5 pl-2 font-medium text-right">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {outcomesReconciliation.tests.map((tc) => (
                      <tr key={tc.id}>
                        <td className="py-2 pr-2 font-mono font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {tc.id}
                        </td>
                        <td className="py-2 px-2">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {tc.name}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {tc.actual}
                          </div>
                        </td>
                        <td className="py-2 pl-2 font-mono font-semibold text-right whitespace-nowrap">
                          <span
                            className={
                              tc.passed
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }
                          >
                            {tc.passed ? 'PASS' : 'FAIL'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="xl:col-span-6 overflow-x-auto">
                <table
                  data-testid="uai-outcomes-reconciliation-rows"
                  className="w-full text-xs border-collapse font-mono tabular-nums"
                >
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400 font-sans">
                      <th className="py-1.5 pr-2 font-medium">Line</th>
                      <th className="py-1.5 px-2 font-medium">task_id / att</th>
                      <th className="py-1.5 px-2 font-medium">Status</th>
                      <th className="py-1.5 pl-2 font-medium">Reconciliation Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {outcomesReconciliation.rows.map((r) => (
                      <tr key={`${r.lineNumber}-${r.outcome_id}`}>
                        <td className="py-1.5 pr-2 text-slate-500">L{r.lineNumber}</td>
                        <td className="py-1.5 px-2 text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {r.task_id}#{r.attempt_id ?? '?'}
                        </td>
                        <td className="py-1.5 px-2 font-semibold whitespace-nowrap">
                          <span
                            className={
                              r.status === 'RECONCILED'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="py-1.5 pl-2 font-sans text-[11px] text-slate-600 dark:text-slate-400">
                          {r.detail}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Metadata-Only tool.completed Allowlist & Correlated Trace Reconstructor */}
      {activeTab === 'telemetry' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* tool.completed Allowlist Validator */}
          <section className="lg:col-span-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Contract 4: Metadata-Only tool.completed Ingestion Validator
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Text fields (stdout, stderr, output, prefix, tail) are rejected by explicit set
                intersection, never silently ignored. Output text lives strictly in interactions.jsonl.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {Object.entries(TOOL_TEST_PRESETS).map(([key, preset]) => (
                <button
                  key={key}
                  type="button"
                  data-testid={`uai-tool-preset-${key}`}
                  onClick={() => {
                    setToolPresetKey(key);
                    setToolPayloadText(JSON.stringify(preset.payload, null, 2));
                  }}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                    toolPresetKey === key
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div>
              <label
                htmlFor="uai-tool-json"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Incoming tool.completed Event JSON
              </label>
              <textarea
                id="uai-tool-json"
                rows={13}
                value={toolPayloadText}
                onChange={(e) => setToolPayloadText(e.target.value)}
                className="w-full p-3 font-mono text-[11px] leading-relaxed rounded-md border border-slate-300 dark:border-slate-700 bg-slate-950 text-slate-100"
              />
            </div>

            <div
              data-testid="uai-tool-validation-result"
              className={`rounded-md border p-3.5 text-xs space-y-1.5 ${
                toolValidation.accepted
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                  : 'border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
              }`}
            >
              <div className="font-mono font-semibold flex items-center gap-2">
                {toolValidation.accepted ? (
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                )}
                <span>
                  HTTP {toolValidation.status} ·{' '}
                  {toolValidation.accepted ? 'ACCEPTED (METADATA-ONLY)' : 'REJECTED BY ALLOWLIST'}
                </span>
              </div>
              {toolValidation.accepted ? (
                <p>
                  All fields passed strict allowlist, SHA-256 digest format, timeout jitter bound,
                  and secret-pattern scan.
                </p>
              ) : (
                <ul className="list-disc pl-4 space-y-1">
                  {toolValidation.violations.map((v, idx) => (
                    <li key={idx}>{v}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Correlated Trace Reconstructor */}
          <section className="lg:col-span-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                GET /v1/telemetry/traces/&lt;32hex&gt; Reconstructor
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Joins interactions.jsonl (top-level trace_id) with agent_events.jsonl
                (metadata.trace_id) and outcomes.jsonl. Metadata-only default; ?include_content=1
                requires ConstantTimeCompare Bearer auth.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTraceLookupId(SEED_TRACE_A)}
                  className={`px-2.5 py-1.5 font-mono rounded-md border transition-colors ${
                    traceLookupId === SEED_TRACE_A
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Trace A (Verified Pass)
                </button>
                <button
                  type="button"
                  onClick={() => setTraceLookupId(SEED_TRACE_B)}
                  className={`px-2.5 py-1.5 font-mono rounded-md border transition-colors ${
                    traceLookupId === SEED_TRACE_B
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Trace B (Unverified null)
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    data-testid="uai-include-content-toggle"
                    checked={includeContent}
                    onChange={(e) => setIncludeContent(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-600"
                  />
                  <span>Request ?include_content=1 (requires Bearer token)</span>
                </label>

                <button
                  type="button"
                  data-testid="uai-fill-bearer-btn"
                  onClick={() => setBearerToken(DEMO_EVR_BEARER_TOKEN)}
                  className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
                >
                  Fill Valid Bearer Token
                </button>
              </div>

              {includeContent && (
                <div>
                  <label
                    htmlFor="uai-bearer-input"
                    className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Authorization: Bearer &lt;token&gt;
                  </label>
                  <input
                    id="uai-bearer-input"
                    type="text"
                    value={bearerToken}
                    onChange={(e) => setBearerToken(e.target.value)}
                    placeholder="Enter Bearer token (empty or invalid -> 401)"
                    className="w-full px-3 py-1.5 font-mono text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              )}
            </div>

            <div
              data-testid="uai-trace-response"
              className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                <span
                  className={
                    traceResponse.status === 200
                      ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                      : 'text-rose-700 dark:text-rose-400 font-semibold'
                  }
                >
                  HTTP {traceResponse.status} · content_redacted={String(traceResponse.content_redacted)}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  VerifiedOutcome:{' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {traceResponse.verified_predicate.verified === null
                      ? 'null'
                      : String(traceResponse.verified_predicate.verified)}
                  </strong>
                </span>
              </div>

              <p className="text-slate-600 dark:text-slate-400">
                {traceResponse.schema_join_note}
              </p>

              {traceResponse.status === 200 && (
                <>
                  <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5">
                    <div className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
                      VerifiedOutcome Predicate Evaluation
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">
                      {traceResponse.verified_predicate.reason}
                    </p>
                  </div>

                  <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5 space-y-1.5">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                      Joined Records ({traceResponse.interactions.length} interaction ·{' '}
                      {traceResponse.agent_events.length} agent events ·{' '}
                      {traceResponse.outcomes.length} outcomes)
                    </div>
                    {traceResponse.interactions.map((rec, i) => (
                      <div
                        key={i}
                        className="font-mono text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded p-2.5 space-y-1"
                      >
                        <div className="text-slate-700 dark:text-slate-300">
                          interactions.jsonl · model={rec.model_id} · tokens={rec.prompt_tokens}/
                          {rec.completion_tokens} · training_eligible={String(rec.training_eligible)}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">
                          hmac_epoch={rec.hmac_epoch_digest.slice(0, 20)}…
                        </div>
                        {rec.prompt_preview ? (
                          <div className="text-blue-800 dark:text-blue-300 pt-1">
                            prompt: &ldquo;{rec.prompt_preview}&rdquo;
                          </div>
                        ) : (
                          <div className="text-slate-500 italic">
                            prompt_preview &amp; response_preview redacted (metadata-only default)
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: Hardened Kleene Authority Gate & SplitMix64 / Euclidean Math Comparator */}
      {activeTab === 'authority' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Hardened Kleene 3-Valued Authority Gate */}
            <section className="lg:col-span-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Kleene 3-Valued Authority Gate (Wildcard Bypass Patched)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Precedence lattice: DENY &gt; UNKNOWN &gt; REVIEW &gt; ALLOW &gt; default REVIEW.
                  Fixes uai_core.py v0.2 wildcard target fallback and closure fingerprint blindspot.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {AUTHORITY_SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    data-testid={`uai-auth-scenario-${sc.id}`}
                    onClick={() => setAuthorityScenarioId(sc.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                      authorityScenarioId === sc.id
                        ? 'bg-blue-700 text-white border-blue-700 dark:bg-blue-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>

              <div className="text-xs text-slate-600 dark:text-slate-400">
                {selectedAuthorityScenario.summary}
              </div>

              <div
                data-testid="uai-authority-verdict"
                className={`rounded-md border p-4 text-xs space-y-2 ${
                  authorityEval.decision === 'ALLOW'
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                    : authorityEval.decision === 'DENY'
                    ? 'border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
                    : 'border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono font-semibold">
                  <span>
                    DECISION: {authorityEval.decision} · {authorityEval.reason_code}
                  </span>
                  <span>policy_hash={authorityEval.policy_hash}</span>
                </div>
                <p>{authorityEval.explanation}</p>
                <div className="pt-1 border-t border-current/15 font-mono text-[11px] space-y-0.5">
                  {authorityEval.precedence_trace.map((line, i) => (
                    <div key={i}>→ {line}</div>
                  ))}
                </div>
              </div>

              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded p-3 overflow-x-auto">
                <div>facts.target: {JSON.stringify(selectedAuthorityScenario.facts.target ?? '')}</div>
                <div>facts.action: {JSON.stringify(selectedAuthorityScenario.facts.action)}</div>
                <div>
                  facts.suppression_risk:{' '}
                  {JSON.stringify(selectedAuthorityScenario.facts.suppression_risk)}
                </div>
                <div>
                  facts.approval_token:{' '}
                  {JSON.stringify(selectedAuthorityScenario.facts.approval_token ?? null)}
                </div>
              </div>
            </section>

            {/* SplitMix64 & Euclidean Divergence Comparator */}
            <section className="lg:col-span-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  SplitMix64 Cross-Language PRNG &amp; Euclidean Convention Diff
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Exposes the seqlib (Bjorklund right-rot) vs uai_core.py (Bresenham left-rot)
                  2-step downbeat shift on E(5,8,0) and verifies bit-exact {UAI_RNG_ALGORITHM} subseeds.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <label htmlFor="uai-euc-k" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Pulses (k)
                  </label>
                  <input
                    id="uai-euc-k"
                    type="number"
                    min={1}
                    max={16}
                    value={euclidK}
                    onChange={(e) => setEuclidK(Math.max(1, Math.min(16, Number(e.target.value) || 1)))}
                    className="w-full px-2.5 py-1.5 font-mono tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label htmlFor="uai-euc-n" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Steps (n)
                  </label>
                  <input
                    id="uai-euc-n"
                    type="number"
                    min={2}
                    max={32}
                    value={euclidN}
                    onChange={(e) => setEuclidN(Math.max(2, Math.min(32, Number(e.target.value) || 8)))}
                    className="w-full px-2.5 py-1.5 font-mono tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label htmlFor="uai-euc-rot" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Rotation
                  </label>
                  <input
                    id="uai-euc-rot"
                    type="number"
                    min={0}
                    max={15}
                    value={euclidRot}
                    onChange={(e) => setEuclidRot(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 font-mono tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
              </div>

              <div
                data-testid="uai-euclid-diff"
                className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 space-y-2 font-mono text-xs tabular-nums"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 dark:text-slate-400">
                    seqlib Bjorklund (rot_right)
                  </span>
                  <span className="text-slate-900 dark:text-slate-100">
                    [{euclidComparison.bjorklund.join(',')}] · {'{'}
                    {euclidComparison.bjorklundOnsets.join(',')}
                    {'}'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 dark:text-slate-400">
                    uai_core Bresenham (rot_left)
                  </span>
                  <span className="text-slate-900 dark:text-slate-100">
                    [{euclidComparison.bresenham.join(',')}] · {'{'}
                    {euclidComparison.bresenhamOnsets.join(',')}
                    {'}'}
                  </span>
                </div>
                <div
                  className={`pt-1.5 border-t border-slate-200 dark:border-slate-800 font-sans text-xs ${
                    euclidComparison.identical
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {euclidComparison.identical
                    ? 'Identical step alignment for these parameters.'
                    : `Divergence detected: same rhythmic necklace shifted by ${euclidComparison.rotationDeltaSteps} steps — standardize one algorithm before sharing presets.`}
                </div>
              </div>

              {/* SplitMix64 Subseed Stream */}
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="uai-master-seed" className="font-medium text-slate-700 dark:text-slate-300">
                    SplitMix64 Master Seed (bit-exact Python / Rust / Go / TS)
                  </label>
                  <input
                    id="uai-master-seed"
                    type="text"
                    value={masterSeedStr}
                    onChange={(e) => setMasterSeedStr(e.target.value)}
                    className="w-36 px-2.5 py-1 font-mono tabular-nums text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div className="font-mono text-[11px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded p-3 space-y-1 text-slate-700 dark:text-slate-300">
                  <div>subseed(master, &quot;seqlib.rhythm&quot;, 0) = {splitMixPreview.rhythmSeedHex}</div>
                  <div>subseed(master, &quot;seqlib.timbre&quot;, 1) = {splitMixPreview.timbreSeedHex}</div>
                  <div className="text-slate-500 dark:text-slate-400 pt-1">
                    Stream[0..3]: {splitMixPreview.values.join(' · ')}
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* 5-Check Soundness Standard Reference Table */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Five-Check Soundness Standard (Applied to Measurable Quantities)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Any expression failing Units, Domain/Range, Mapping, Reproducibility, or Bounds is
                rejected as decorative.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-3 font-medium">Expression</th>
                    <th className="py-2 px-2 font-medium text-center">Units</th>
                    <th className="py-2 px-2 font-medium text-center">Domain</th>
                    <th className="py-2 px-2 font-medium text-center">Mapping</th>
                    <th className="py-2 px-2 font-medium text-center">Repro</th>
                    <th className="py-2 px-2 font-medium text-center">Bounds</th>
                    <th className="py-2 px-3 font-medium">Verdict</th>
                    <th className="py-2 pl-3 font-medium">Audit Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {SOUNDNESS_REFERENCE_AUDITS.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2 pr-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {item.label}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {item.expression}
                        </div>
                      </td>
                      {(
                        ['units', 'domain_range', 'mapping', 'reproducibility', 'bounds'] as const
                      ).map((k) => (
                        <td key={k} className="py-2 px-2 text-center font-mono">
                          <span
                            className={
                              item.checks[k]
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-rose-700 dark:text-rose-400 font-bold'
                            }
                          >
                            {item.checks[k] ? 'PASS' : 'FAIL'}
                          </span>
                        </td>
                      ))}
                      <td className="py-2 px-3 font-mono font-semibold whitespace-nowrap">
                        <span
                          className={
                            item.verdict === 'SOUND'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }
                        >
                          {item.verdict}
                        </span>
                      </td>
                      <td className="py-2 pl-3 text-slate-600 dark:text-slate-400">{item.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: EVR Universe Go/SQLite Spec + Live Conformance Runner + 8-Defect Tracker */}
      {activeTab === 'evr_spec' && (
        <div className="space-y-6">
          {/* Executable Conformance Runner */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  UAI-1 Conformance Suite (8 Acceptance Gates)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Executes all local deterministic contracts live; honestly reports Test 8 as
                  blocked on external local-spark-agent run_command landing.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="uai-run-conformance-btn"
                  onClick={() => setConformanceResults(runUai1ConformanceSuite())}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Re-run Conformance Suite</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSpecBundle}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export EVR Spec (.md)</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table data-testid="uai-conformance-table" className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-3 font-medium">Test ID</th>
                    <th className="py-2 px-3 font-medium">Contract Check</th>
                    <th className="py-2 px-3 font-medium">Owner Repo</th>
                    <th className="py-2 px-3 font-medium">Status</th>
                    <th className="py-2 pl-3 font-medium">Evidence Output</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {conformanceResults.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2 pr-3 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {row.id}
                      </td>
                      <td className="py-2 px-3 font-medium text-slate-900 dark:text-slate-100">
                        {row.name}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {row.ownerRepo}
                      </td>
                      <td className="py-2 px-3 font-mono font-semibold whitespace-nowrap">
                        <span
                          className={
                            row.status === 'PASS'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : row.status === 'BLOCKED_EXTERNAL'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="py-2 pl-3 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                        {row.detail}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* EVR Universe Go/SQLite Implementation Spec Browser */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  EVR Universe UAI-1 Go &amp; SQLite WAL Implementation Blueprint
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Direct translation of the four UAI-1 contracts into Go packages, atomic SQLite
                  WAL DDL, fsync JSONL mirror, and ConstantTimeCompare HTTP handlers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(activeSpecSection.id, activeSpecSection.code)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                {copiedKey === activeSpecSection.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Artifact</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {specSections.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSelectedSpecId(sec.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                    selectedSpecId === sec.id
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {sec.title}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                <span>{activeSpecSection.summary}</span>
                <span className="font-mono text-slate-500 flex items-center gap-1">
                  <Terminal className="w-3.5 h-3.5" />
                  {activeSpecSection.ownership}
                </span>
              </div>
              <pre className="p-4 rounded-md bg-slate-950 text-slate-100 font-mono text-[11px] leading-relaxed overflow-x-auto border border-slate-800">
                <code>{activeSpecSection.code}</code>
              </pre>
            </div>
          </section>

          {/* 8-Item Handoff Drift & Defect Resolution Tracker */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Handoff Open Bugs &amp; Cross-Repo Drift Tracker (8 Items)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Explicitly separates defects fixed in executable contract logic from target-repo
                actions requiring git workspace diffs.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-3 font-medium">ID</th>
                    <th className="py-2 px-3 font-medium">Defect / Drift Item</th>
                    <th className="py-2 px-3 font-medium">Severity</th>
                    <th className="py-2 px-3 font-medium">Status</th>
                    <th className="py-2 pl-3 font-medium">Resolution / Next Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {HANDOFF_DRIFT_AUDIT.map((bug) => (
                    <tr key={bug.id}>
                      <td className="py-2 pr-3 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {bug.id}
                      </td>
                      <td className="py-2 px-3 font-medium text-slate-900 dark:text-slate-100">
                        {bug.title}
                      </td>
                      <td className="py-2 px-3 font-mono whitespace-nowrap">
                        <span
                          className={
                            bug.severity === 'HIGH'
                              ? 'text-rose-700 dark:text-rose-400 font-semibold'
                              : 'text-amber-700 dark:text-amber-400'
                          }
                        >
                          {bug.severity}
                        </span>
                      </td>
                      <td className="py-2 px-3 font-mono whitespace-nowrap">
                        <span
                          className={
                            bug.status === 'RESOLVED_IN_ENGINE'
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : 'text-blue-700 dark:text-blue-400'
                          }
                        >
                          {bug.status}
                        </span>
                      </td>
                      <td className="py-2 pl-3 text-slate-600 dark:text-slate-400">
                        {bug.resolution}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 6: EVR Omega 6-Plane / 24-Engine Architecture & UCGI Graph Intelligence */}
      {activeTab === 'evr_ucgi' && <EvrUcgiArchitecturePanel />}
    </div>
  );
};
