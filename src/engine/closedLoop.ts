/**
 * Closed-Loop Automation Engine across EVR-Ω Foundry, Specialization, Training,
 * SIA Workbench, Security Promotion Gates, and SQLite WAL Evidence Ledger.
 *
 * Pure, deterministic state transformations + SHA-256 provenance artifacts.
 */

import type { EngineeringSubject, JobLeaseRecord } from './contracts';
import type { MaximumSmartOptimizationReport } from './evrOmegaFoundry';
import {
  DEFAULT_SIA_PARETO_CONSTRAINTS,
  sha256HexSync,
  type HardwareExecutionWorkload,
  type HardwareProfilerNodeId,
  type SiaParetoConstraints,
} from './sia';
import type {
  HardwarePresetId,
  MonolingualVocabCap,
  SpecializationMode,
  TokenizerAlgorithm,
  TrainingBundleConfig,
  VocabPrunerConfig,
} from './specialization';
import type { WalAnomalyEvaluationReport } from './uai';

export interface AppliedFoundryPreset {
  presetId: string;
  appliedAt: string;
  sourceReportId: string;
  sourceReportSha256: string;
  devicePresetId: string;
  deviceLabel: string;
  candidateId: string;
  candidateName: string;
  paramsBillions: number;
  vocabSize: number;
  predictivePct: number;
  generativePct: number;
  quantization: string;
  memoryArch: string;
  totalRequiredGb: number;
  safeBudgetGb: number;
  estDecodeTokSec: number;
  objectiveScoreJ: number;
  targetContextLength: number;
  strictEnglishOnly: boolean;
  siaTargetNodeId: HardwareProfilerNodeId;
  siaWorkload: HardwareExecutionWorkload;
  siaModelFootprintGb: number;
  siaConstraints: SiaParetoConstraints;
  specializationPrunerPatch: Partial<VocabPrunerConfig>;
  specializationTrainingPatch: Partial<TrainingBundleConfig>;
  recommendedSpecMode: SpecializationMode;
  recommendedHybridCodeRatio: number;
  stagedJobId: string | null;
  presetSha256: string;
}

export interface ClosedLoopIncidentRecord {
  incidentId: string;
  status: 'ACTIVE' | 'RESOLVED';
  severity: 'CRITICAL' | 'HIGH';
  triggeredAt: string;
  resolvedAt: string | null;
  triggerSource: 'auto_policy' | 'manual_containment';
  criticalAlertCount: number;
  highAlertCount: number;
  totalAlertCount: number;
  walReportSha256: string;
  headline: string;
  alertSummaries: Array<{
    alertId: string;
    ruleId: string;
    severity: string;
    title: string;
    measuredValue: string;
    thresholdValue: string;
    taskId: string;
  }>;
  quarantinedSubjectIds: string[];
  quarantinedSubjectNames: string[];
  pausedJobIds: string[];
  pausedJobTitles: string[];
  dossierSha256: string;
}

export interface IncidentContainmentExecution {
  incident: ClosedLoopIncidentRecord;
  updatedJobs: JobLeaseRecord[];
  nextQuarantinedSubjectIds: string[];
  newlyQuarantinedIds: string[];
  newlyPausedJobIds: string[];
}

export interface IncidentResolutionExecution {
  resolvedIncident: ClosedLoopIncidentRecord;
  updatedJobs: JobLeaseRecord[];
  nextQuarantinedSubjectIds: string[];
  resumedJobIds: string[];
  releasedSubjectIds: string[];
}

export interface OptionalCloudSyncArtifact {
  kind: 'firestore_blueprint' | 'postgres_sql';
  filename: string;
  mimeType: string;
  content: string;
  sha256: string;
}

function mapVocabCap(vocabSize: number): MonolingualVocabCap {
  if (vocabSize <= 34000) return 32768;
  if (vocabSize <= 44000) return 40960;
  return 49152;
}

function mapBaseModelId(paramsBillions: number): string {
  if (paramsBillions >= 18) return 'gpt-oss-20b';
  if (paramsBillions >= 10) return 'gemma3-12b';
  if (paramsBillions >= 7) return 'gemma3-4b';
  return 'gemma3-4b';
}

function mapFoundryHardwareToSiaNode(
  presetId: string,
  backend: string
): HardwareProfilerNodeId {
  if (presetId === 'arch_rtx5070' || backend === 'cuda') return 'rtx5070';
  if (presetId === 'apple_m5_air' || backend === 'mlx_metal') return 'm5_unified';
  return 'hp_slim';
}

function mapFoundryHardwareToSpecPreset(
  presetId: string,
  safeBudgetGb: number
): HardwarePresetId {
  if (presetId === 'arch_rtx5070') return 'cuda_rtx5070_12g';
  if (presetId === 'apple_m5_air') return 'mlx_m5_32g';
  if (safeBudgetGb <= 20) return 'capped_20g_pool';
  return 'capped_20g_pool';
}

function mapQuantToSiaWorkload(quantization: string): HardwareExecutionWorkload {
  if (quantization === 'bf16') return 'prefill_8k';
  if (quantization === 'lut4_ane') return 'ane_compile_burst';
  return 'decode_int4_awq';
}

function mapTokenizerAlgo(
  tokenizerType: 'English-BPE' | 'English-WordPiece' | 'Multilingual-Baseline'
): TokenizerAlgorithm {
  return tokenizerType === 'English-WordPiece' ? 'wordpiece' : 'bpe';
}

/**
 * Deterministically maps a Maximum Smart Optimizer report into synchronized
 * Specialization, Training Lab, and SIA Workbench configuration payloads.
 */
export function buildFoundryPresetPropagation(
  report: MaximumSmartOptimizationReport,
  options?: {
    appliedAt?: string;
    stageTrainingJob?: boolean;
    existingJobsCount?: number;
  }
): {
  preset: AppliedFoundryPreset;
  stagedJob: JobLeaseRecord | null;
} | null {
  const rec = report.recommended;
  if (!rec) return null;

  const appliedAt = options?.appliedAt ?? new Date().toISOString();
  const stageTrainingJob = options?.stageTrainingJob ?? true;
  const existingJobsCount = options?.existingJobsCount ?? 0;

  const vocabCap = mapVocabCap(rec.spec.vocabSize);
  const baseModelId = mapBaseModelId(rec.spec.paramsBillions);
  const siaNodeId = mapFoundryHardwareToSiaNode(
    report.hardware.presetId,
    report.hardware.gpu.computeBackend
  );
  const specHwId = mapFoundryHardwareToSpecPreset(
    report.hardware.presetId,
    report.hardware.memory.safelyAllocatableGb
  );
  const hardRamCapGb = Math.max(
    8,
    Math.min(20, Math.round(report.hardware.memory.safelyAllocatableGb + report.hardware.memory.borrowableHeadroomGb * 0.5))
  );
  const loraRank: 16 | 32 | 64 = rec.spec.paramsBillions >= 12 ? 32 : 16;
  const seqLength = Math.max(2048, Math.min(16384, report.weights.targetContextLength));

  const siaConstraints: SiaParetoConstraints = {
    ...DEFAULT_SIA_PARETO_CONSTRAINTS,
    maxLatencyMs: Math.max(20, Math.min(140, Math.round(report.weights.latencyDeadlineMs / 28))),
    maxMemoryGb: Number(Math.max(6, Math.min(32, rec.memoryBreakdown.availableBudgetGb)).toFixed(1)),
    maxTempC: report.hardware.presetId === 'apple_m5_air' ? 80 : 84,
    minAccuracyPct: Math.max(85, Math.min(96, Math.round(rec.qualityScores.compositeIntelligence - 2))),
    maxEnergyJoulesPer1k: Math.max(120, Math.min(600, Math.round(report.weights.maxThermalWatts * 1.4))),
  };

  const specializationPrunerPatch: Partial<VocabPrunerConfig> = {
    baseModelId,
    mode: 'mode_c_hybrid',
    strictEnglishCodeOnly: report.weights.strictEnglishOnly,
    monolingualVocabCap: vocabCap,
    tokenizerAlgorithm: mapTokenizerAlgo(rec.spec.tokenizerType),
    targetHardwareId: specHwId,
    stripCjk: true,
    stripCyrillic: true,
    stripArabicHebrew: true,
    stripIndicDevanagari: true,
    stripOtherMultilingual: true,
    alignMultiple64: true,
  };

  const specializationTrainingPatch: Partial<TrainingBundleConfig> = {
    hardwareId: specHwId,
    method: rec.spec.quantization === 'bf16' ? 'lora' : 'qlora',
    seqLength,
    loraRank,
    loraAlpha: loraRank * 2,
    gradCheckpoint: true,
    hardRamCapEnabled: true,
    hardRamCapGb,
    optimizerMode:
      report.hardware.gpu.computeBackend === 'mlx_metal' ? 'adafactor_zero_state' : 'paged_adamw_8bit',
    offloadStrategy:
      report.hardware.memory.unifiedMemory ? 'none' : 'cpu_paged_offload',
    chunkedCrossEntropy: true,
    hybridCodeRatioPct: rec.spec.generativePct,
  };

  const canonical = JSON.stringify({
    reportSha256: report.reportSha256,
    candidateId: rec.spec.id,
    deviceId: report.hardware.deviceId,
    vocabCap,
    seqLength,
    siaNodeId,
    siaConstraints,
  });
  const presetSha256 = sha256HexSync(`EVR-OMEGA-PRESET-APPLY-v1|${canonical}`);
  const shortTag = presetSha256.slice(0, 6);
  const stagedJobId = stageTrainingJob ? `job-omega-${shortTag}` : null;

  const preset: AppliedFoundryPreset = {
    presetId: `preset-omega-${shortTag}`,
    appliedAt,
    sourceReportId: report.reportId,
    sourceReportSha256: report.reportSha256,
    devicePresetId: report.hardware.presetId,
    deviceLabel: report.hardware.label,
    candidateId: rec.spec.id,
    candidateName: rec.spec.name,
    paramsBillions: rec.spec.paramsBillions,
    vocabSize: rec.spec.vocabSize,
    predictivePct: rec.spec.predictivePct,
    generativePct: rec.spec.generativePct,
    quantization: rec.spec.quantization,
    memoryArch: rec.spec.memoryArch,
    totalRequiredGb: rec.memoryBreakdown.totalRequiredGb,
    safeBudgetGb: rec.memoryBreakdown.availableBudgetGb,
    estDecodeTokSec: rec.performance.estDecodeTokSec,
    objectiveScoreJ: rec.objectiveScoreJ,
    targetContextLength: seqLength,
    strictEnglishOnly: report.weights.strictEnglishOnly,
    siaTargetNodeId: siaNodeId,
    siaWorkload: mapQuantToSiaWorkload(rec.spec.quantization),
    siaModelFootprintGb: Number(Math.max(1.5, rec.memoryBreakdown.weightsGb).toFixed(2)),
    siaConstraints,
    specializationPrunerPatch,
    specializationTrainingPatch,
    recommendedSpecMode: 'mode_c_hybrid',
    recommendedHybridCodeRatio: rec.spec.generativePct,
    stagedJobId,
    presetSha256,
  };

  const stagedJob: JobLeaseRecord | null = stageTrainingJob
    ? {
        jobId: stagedJobId!,
        title: `EVR-Ω Preset · ${rec.spec.name} (${vocabCap.toLocaleString()} vocab · ${hardRamCapGb}G cap)`,
        domain: '04. Training & Fine-Tuning',
        method:
          rec.spec.quantization === 'bf16'
            ? `LoRA BF16 (r=${loraRank})`
            : `QLoRA ${rec.spec.quantization.toUpperCase()} (r=${loraRank})`,
        modelName: `${baseModelId}-omega-${shortTag}`,
        trustTier: 'extensions',
        nodeId:
          report.hardware.presetId === 'arch_rtx5070'
            ? 'arch_rtx5070'
            : report.hardware.presetId === 'apple_m5_air'
            ? 'macos_m5_air'
            : 'hp_slim_cpu',
        leaseId: `lease-omega-${shortTag}`,
        fencingToken: 80 + existingJobsCount + 1,
        outcome: 'PROCESSING',
        currentStep: 15,
        totalSteps: 600,
        loss: 1.84,
        tokensPerSec: Math.round(rec.performance.estDecodeTokSec * 2.1),
        peakMemoryGb: rec.memoryBreakdown.totalRequiredGb,
        telemetryFile: `runs/job-omega-${shortTag}/evr_omega_metrics.jsonl`,
        checkpointStatus: 'verified_staged',
      }
    : null;

  return { preset, stagedJob };
}

/**
 * Executes closed-loop containment when the SQLite WAL Anomaly Rule Engine flags
 * CRITICAL cryptographic failures or severe execution spikes:
 *  1. Quarantines active subject(s) so SecurityPromotionLab blocks promotion
 *  2. Safely checkpoints and pauses (BLOCKED) active PROCESSING / WARMING_UP training leases
 *  3. Logs a deterministic SHA-256 incident record for global visibility and audit export
 */
export function executeWalIncidentContainment(params: {
  report: WalAnomalyEvaluationReport;
  subjects: EngineeringSubject[];
  jobs: JobLeaseRecord[];
  quarantinedSubjectIds: string[];
  triggerSource: 'auto_policy' | 'manual_containment';
  triggeredAt?: string;
}): IncidentContainmentExecution | null {
  const criticalAlerts = params.report.alerts.filter((a) => a.severity === 'CRITICAL');
  const highAlerts = params.report.alerts.filter((a) => a.severity === 'HIGH');
  const actionable = criticalAlerts.length > 0 ? criticalAlerts : highAlerts;
  if (actionable.length === 0) return null;

  const triggeredAt = params.triggeredAt ?? new Date().toISOString();

  // Select target subjects to quarantine: prefer subjects matching running jobs, else first non-quarantined subject
  const activeJobModelNames = new Set(
    params.jobs
      .filter((j) => j.outcome === 'PROCESSING' || j.outcome === 'WARMING_UP')
      .map((j) => j.modelName.toLowerCase())
  );

  const matchedSubjects = params.subjects.filter(
    (s) =>
      activeJobModelNames.has(s.identity.name.toLowerCase()) ||
      s.maturity === 'TRAINING' ||
      s.maturity === 'EVALUATED'
  );
  const candidateSubjects =
    matchedSubjects.length > 0 ? matchedSubjects.slice(0, 2) : params.subjects.slice(0, 1);

  const nextQuarantinedSet = new Set(params.quarantinedSubjectIds);
  const newlyQuarantinedIds: string[] = [];
  for (const subj of candidateSubjects) {
    if (!nextQuarantinedSet.has(subj.id)) {
      nextQuarantinedSet.add(subj.id);
      newlyQuarantinedIds.push(subj.id);
    }
  }

  const quarantinedIds = candidateSubjects.map((s) => s.id);
  const quarantinedNames = candidateSubjects.map((s) => s.identity.name);

  // Pause active PROCESSING / WARMING_UP jobs with safe-point verified checkpoint
  const newlyPausedJobIds: string[] = [];
  const pausedJobTitles: string[] = [];
  const updatedJobs = params.jobs.map((job) => {
    if (job.outcome === 'PROCESSING' || job.outcome === 'WARMING_UP') {
      newlyPausedJobIds.push(job.jobId);
      pausedJobTitles.push(job.title);
      return {
        ...job,
        outcome: 'BLOCKED' as const,
        checkpointStatus: 'verified_staged' as const,
        tokensPerSec: 0,
      };
    }
    return job;
  });

  const alertSummaries = actionable.slice(0, 8).map((a) => ({
    alertId: a.alertId,
    ruleId: a.ruleId,
    severity: a.severity,
    title: a.title,
    measuredValue: a.measuredValue,
    thresholdValue: a.thresholdValue,
    taskId: a.taskId,
  }));

  const canonical = JSON.stringify({
    walReportSha256: params.report.reportSha256,
    triggerSource: params.triggerSource,
    criticalCount: criticalAlerts.length,
    highCount: highAlerts.length,
    quarantinedIds,
    newlyPausedJobIds,
    alertIds: alertSummaries.map((a) => a.alertId),
  });
  const dossierSha256 = sha256HexSync(`UMEP-WAL-INCIDENT-v1|${canonical}`);
  const incidentId = `INC-WAL-${dossierSha256.slice(0, 6).toUpperCase()}`;

  const headline =
    criticalAlerts.length > 0
      ? `${criticalAlerts.length} CRITICAL WAL anomaly alert${criticalAlerts.length === 1 ? '' : 's'} triggered automatic containment`
      : `${highAlerts.length} HIGH WAL anomaly alert${highAlerts.length === 1 ? '' : 's'} escalated to manual containment`;

  const incident: ClosedLoopIncidentRecord = {
    incidentId,
    status: 'ACTIVE',
    severity: criticalAlerts.length > 0 ? 'CRITICAL' : 'HIGH',
    triggeredAt,
    resolvedAt: null,
    triggerSource: params.triggerSource,
    criticalAlertCount: criticalAlerts.length,
    highAlertCount: highAlerts.length,
    totalAlertCount: params.report.counts.total,
    walReportSha256: params.report.reportSha256,
    headline,
    alertSummaries,
    quarantinedSubjectIds: quarantinedIds,
    quarantinedSubjectNames: quarantinedNames,
    pausedJobIds: newlyPausedJobIds,
    pausedJobTitles,
    dossierSha256,
  };

  return {
    incident,
    updatedJobs,
    nextQuarantinedSubjectIds: Array.from(nextQuarantinedSet),
    newlyQuarantinedIds,
    newlyPausedJobIds,
  };
}

/**
 * Resolves an active incident: releases its quarantined subjects and resumes any
 * training jobs that were paused by that incident.
 */
export function resolveWalIncidentContainment(params: {
  incident: ClosedLoopIncidentRecord;
  jobs: JobLeaseRecord[];
  quarantinedSubjectIds: string[];
  otherActiveIncidents: ClosedLoopIncidentRecord[];
  resolvedAt?: string;
}): IncidentResolutionExecution {
  const resolvedAt = params.resolvedAt ?? new Date().toISOString();
  const stillLockedSubjectIds = new Set<string>();
  for (const other of params.otherActiveIncidents) {
    if (other.status === 'ACTIVE' && other.incidentId !== params.incident.incidentId) {
      for (const id of other.quarantinedSubjectIds) {
        stillLockedSubjectIds.add(id);
      }
    }
  }

  const releasedSubjectIds: string[] = [];
  const nextQuarantinedSubjectIds = params.quarantinedSubjectIds.filter((id) => {
    if (params.incident.quarantinedSubjectIds.includes(id) && !stillLockedSubjectIds.has(id)) {
      releasedSubjectIds.push(id);
      return false;
    }
    return true;
  });

  const pausedSet = new Set(params.incident.pausedJobIds);
  const resumedJobIds: string[] = [];
  const updatedJobs = params.jobs.map((job) => {
    if (pausedSet.has(job.jobId) && job.outcome === 'BLOCKED') {
      resumedJobIds.push(job.jobId);
      return {
        ...job,
        outcome: 'PROCESSING' as const,
        tokensPerSec: job.tokensPerSec > 0 ? job.tokensPerSec : 124,
      };
    }
    return job;
  });

  const resolvedIncident: ClosedLoopIncidentRecord = {
    ...params.incident,
    status: 'RESOLVED',
    resolvedAt,
  };

  return {
    resolvedIncident,
    updatedJobs,
    nextQuarantinedSubjectIds,
    resumedJobIds,
    releasedSubjectIds,
  };
}

/**
 * Generates a downloadable SHA-256 signed Incident Containment Dossier JSON artifact.
 */
export function buildIncidentDossierJson(
  incident: ClosedLoopIncidentRecord,
  exportedAt = new Date().toISOString()
): { filename: string; mimeType: string; content: string; sha256: string } {
  const payload = {
    schema: 'UMEP-WAL-INCIDENT-DOSSIER-v1',
    exported_at: exportedAt,
    incident,
  };
  const content = JSON.stringify(payload, null, 2);
  const sha256 = sha256HexSync(content);
  return {
    filename: `${incident.incidentId.toLowerCase()}_dossier_${sha256.slice(0, 8)}.json`,
    mimeType: 'application/json;charset=utf-8',
    content,
    sha256,
  };
}

/**
 * Generates optional Firebase Firestore & Cloud SQL PostgreSQL sync blueprints
 * while keeping localStorage + signed JSON backups as the active zero-dependency store.
 */
export function buildOptionalCloudSyncArtifacts(params: {
  subjects: EngineeringSubject[];
  jobs: JobLeaseRecord[];
  incidents: ClosedLoopIncidentRecord[];
  appliedPreset: AppliedFoundryPreset | null;
  exportedAt?: string;
}): {
  firestore: OptionalCloudSyncArtifact;
  postgres: OptionalCloudSyncArtifact;
} {
  const exportedAt = params.exportedAt ?? new Date().toISOString();

  const firestoreDoc = {
    schema: 'UMEP-OPTIONAL-FIRESTORE-CONNECTOR-v1',
    generatedAt: exportedAt,
    activeMode: 'LOCAL_FIRST_JSON_BACKUP',
    collections: {
      'workspaces/{uid}/subjects': params.subjects.map((s) => ({
        docId: s.id,
        name: s.identity.name,
        maturity: s.maturity,
        trustTier: s.trustTier,
        ownersHash: s.ownership.ownersHash,
      })),
      'workspaces/{uid}/training_jobs': params.jobs.map((j) => ({
        docId: j.jobId,
        title: j.title,
        outcome: j.outcome,
        nodeId: j.nodeId,
        fencingToken: j.fencingToken,
        peakMemoryGb: j.peakMemoryGb,
      })),
      'workspaces/{uid}/wal_incidents': params.incidents,
      'workspaces/{uid}/foundry_presets/active': params.appliedPreset,
    },
    recommendedRulesSnippet: [
      'rules_version = "2";',
      'service cloud.firestore {',
      '  match /databases/{database}/documents {',
      '    match /workspaces/{uid}/{collection}/{docId} {',
      '      allow read, write: if request.auth != null && request.auth.uid == uid;',
      '    }',
      '  }',
      '}',
    ].join('\n'),
  };

  const firestoreText = JSON.stringify(firestoreDoc, null, 2);
  const firestoreSha = sha256HexSync(firestoreText);

  const escSql = (v: string) => v.replace(/'/g, "''");
  const pgLines = [
    '-- UMEP Studio Optional Cloud SQL (PostgreSQL 16+) Audit & Closed-Loop Schema',
    `-- Generated at ${exportedAt} (Active storage mode remains Local-First JSON Backup)`,
    '',
    'CREATE TABLE IF NOT EXISTS umep_subjects (',
    '  subject_id TEXT PRIMARY KEY,',
    '  model_name TEXT NOT NULL,',
    '  maturity TEXT NOT NULL,',
    '  trust_tier TEXT NOT NULL,',
    '  owners_hash CHAR(64) NOT NULL,',
    '  quarantined BOOLEAN NOT NULL DEFAULT FALSE,',
    '  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()',
    ');',
    '',
    'CREATE TABLE IF NOT EXISTS umep_training_jobs (',
    '  job_id TEXT PRIMARY KEY,',
    '  title TEXT NOT NULL,',
    '  model_name TEXT NOT NULL,',
    '  node_id TEXT NOT NULL,',
    '  outcome TEXT NOT NULL,',
    '  fencing_token INTEGER NOT NULL,',
    '  peak_memory_gb NUMERIC(6,2) NOT NULL,',
    '  checkpoint_status TEXT NOT NULL,',
    '  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()',
    ');',
    '',
    'CREATE TABLE IF NOT EXISTS umep_wal_incidents (',
    '  incident_id TEXT PRIMARY KEY,',
    '  status TEXT NOT NULL,',
    '  severity TEXT NOT NULL,',
    '  trigger_source TEXT NOT NULL,',
    '  critical_alert_count INTEGER NOT NULL,',
    '  wal_report_sha256 CHAR(64) NOT NULL,',
    '  dossier_sha256 CHAR(64) NOT NULL,',
    '  payload JSONB NOT NULL,',
    '  triggered_at TIMESTAMPTZ NOT NULL,',
    '  resolved_at TIMESTAMPTZ',
    ');',
    '',
    'CREATE TABLE IF NOT EXISTS umep_foundry_presets (',
    '  preset_id TEXT PRIMARY KEY,',
    '  device_preset_id TEXT NOT NULL,',
    '  candidate_name TEXT NOT NULL,',
    '  vocab_size INTEGER NOT NULL,',
    '  safe_budget_gb NUMERIC(6,2) NOT NULL,',
    '  preset_sha256 CHAR(64) NOT NULL,',
    '  config JSONB NOT NULL,',
    '  applied_at TIMESTAMPTZ NOT NULL',
    ');',
    '',
    '-- Snapshot Seed Upserts',
    ...params.subjects.map(
      (s) =>
        `INSERT INTO umep_subjects (subject_id, model_name, maturity, trust_tier, owners_hash) VALUES ('${escSql(
          s.id
        )}', '${escSql(s.identity.name)}', '${escSql(s.maturity)}', '${escSql(
          s.trustTier
        )}', '${escSql(s.ownership.ownersHash)}') ON CONFLICT (subject_id) DO NOTHING;`
    ),
    ...params.jobs.map(
      (j) =>
        `INSERT INTO umep_training_jobs (job_id, title, model_name, node_id, outcome, fencing_token, peak_memory_gb, checkpoint_status) VALUES ('${escSql(
          j.jobId
        )}', '${escSql(j.title)}', '${escSql(j.modelName)}', '${escSql(j.nodeId)}', '${escSql(
          j.outcome
        )}', ${j.fencingToken}, ${j.peakMemoryGb.toFixed(2)}, '${escSql(
          j.checkpointStatus
        )}') ON CONFLICT (job_id) DO NOTHING;`
    ),
  ];

  const pgText = pgLines.join('\n') + '\n';
  const pgSha = sha256HexSync(pgText);

  return {
    firestore: {
      kind: 'firestore_blueprint',
      filename: `umep_firestore_sync_blueprint_${firestoreSha.slice(0, 8)}.json`,
      mimeType: 'application/json;charset=utf-8',
      content: firestoreText,
      sha256: firestoreSha,
    },
    postgres: {
      kind: 'postgres_sql',
      filename: `umep_cloudsql_postgres_schema_${pgSha.slice(0, 8)}.sql`,
      mimeType: 'application/sql;charset=utf-8',
      content: pgText,
      sha256: pgSha,
    },
  };
}
