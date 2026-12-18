/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Cpu,
  Binary,
  Database,
  Flame,
  Scissors,
  Sparkles,
  Gauge,
  Network,
  Eye,
  Server,
  ShieldCheck,
  Archive,
  GitBranch,
  Scale,
  Menu,
  X,
  Sun,
  Moon,
  RotateCcw,
  Sliders,
  Workflow,
  Search,
  Pin,
  Download,
  Upload,
  Radar,
  HardDrive,
} from 'lucide-react';
import {
  DOMAIN_MAPPINGS,
  INITIAL_COMMITS,
  INITIAL_DATASETS,
  INITIAL_JOBS,
  INITIAL_OPERATOR_BUNDLES,
  INITIAL_PIPELINE_NODES,
  INITIAL_PROMOTIONS,
  INITIAL_SUBJECTS,
  INITIAL_UNKNOWN_CAPABILITIES,
  type ArtifactCommitRecord,
  type CompatibilityEvidence,
  type ComputeBackend,
  type DatasetRecord,
  type EngineeringSubject,
  type JobLeaseRecord,
  type OperatingLevel,
  type PipelineNode,
  type TierPromotionRecord,
  type UnknownCapabilityEntry,
} from './engine/contracts';
import {
  applyEnvironmentChangeInvalidation,
  createSeedCompatibilityEvidence,
} from './engine/compatibility';
import type { AneHandoffPayload } from './engine/ane';
import { OverviewWorkspace } from './components/OverviewWorkspace';
import { ArchitectureLab } from './components/ArchitectureLab';
import { TokenizerLab } from './components/TokenizerLab';
import { DatasetLab } from './components/DatasetLab';
import { TrainingLab } from './components/TrainingLab';
import { KnowledgeTransferLab, SurgeryLab } from './components/SurgeryTransferLabs';
import { OptimizationLab } from './components/OptimizationLab';
import { EvaluationGraphLab } from './components/EvaluationGraphLab';
import { ComputeIsolationLab, MultimodalInferenceLab } from './components/MultimodalComputeLabs';
import { SecurityPromotionLab } from './components/SecurityPromotionLab';
import { RegistryPipelineLab } from './components/RegistryPipelineLab';
import { DecisionTreeFactoryLab } from './components/DecisionTreeFactoryLab';
import { UaiContractsLab } from './components/UaiContractsLab';
import { SpecializationWorkbench } from './components/SpecializationWorkbench';
import { SiaWorkbench } from './components/SiaWorkbench';
import { EvrOmegaFoundryLab } from './components/EvrOmegaFoundryLab';
import { RigBundleModal } from './components/RigBundleModal';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { WorkflowPipelineBar } from './components/WorkflowPipelineBar';
import { ClosedLoopIncidentBanner } from './components/ClosedLoopIncidentBanner';
import { StorageSyncModal } from './components/StorageSyncModal';
import { sha256HexSync } from './engine/sia';
import type { OutcomeSubmission, WalAnomalyEvaluationReport } from './engine/uai';
import type { MaximumSmartOptimizationReport } from './engine/evrOmegaFoundry';
import {
  buildFoundryPresetPropagation,
  executeWalIncidentContainment,
  resolveWalIncidentContainment,
  type AppliedFoundryPreset,
  type ClosedLoopIncidentRecord,
} from './engine/closedLoop';
import {
  buildWorkspaceSnapshot,
  validateWorkspaceSnapshotText,
} from './engine/workspaceBackup';
import {
  SPECIALIZATION_PROFILES,
  computeVocabPruneProjection,
  createSeedSamplesForMode,
  estimateTrainingMemoryAudit,
  type SpecializationMode,
  type SupportedCodeLanguage,
  type SyntheticDatasetSample,
  type TrainingBundleConfig,
  type VocabPrunerConfig,
} from './engine/specialization';

const STORAGE_KEY = 'umep_studio_v3_spec';

interface SpecializationWorkspaceState {
  mode: SpecializationMode;
  selectedLanguages: SupportedCodeLanguage[];
  hybridCodeRatio: number;
  prunerCfg: VocabPrunerConfig;
  samples: SyntheticDatasetSample[];
  trainingCfg: TrainingBundleConfig;
}

interface PersistedWorkspace {
  activeDomain: string;
  operatingLevel: OperatingLevel;
  theme: 'light' | 'dark';
  subjects: EngineeringSubject[];
  datasets: DatasetRecord[];
  jobs: JobLeaseRecord[];
  evidence: CompatibilityEvidence[];
  promotions: TierPromotionRecord[];
  commits: ArtifactCommitRecord[];
  unknownCaps: UnknownCapabilityEntry[];
  pipelineNodes: PipelineNode[];
  p0Checks: Record<string, boolean>;
  specialization: SpecializationWorkspaceState;
  pinnedDomains: string[];
  pipelineBarCollapsed: boolean;
  appliedFoundryPreset: AppliedFoundryPreset | null;
  quarantinedSubjectIds: string[];
  incidents: ClosedLoopIncidentRecord[];
  autoContainCritical: boolean;
}

const DEFAULT_P0_CHECKS: Record<string, boolean> = {
  'P0-001': true,
  'P0-002': true,
  'P0-003': true,
  'P0-004': true,
  'P0-005': true,
  'P0-006': true,
  'P0-007': true,
  'P0-008': true,
  'P0-009': true,
  'P0-010': true,
  'P0-011': true,
  'P0-012': true,
};

function createInitialSpecializationState(): SpecializationWorkspaceState {
  const defaultMode: SpecializationMode = 'mode_c_hybrid';
  const defaultLangs: SupportedCodeLanguage[] = ['Python', 'TypeScript/JavaScript', 'Rust', 'Zsh/Bash'];
  return {
    mode: defaultMode,
    selectedLanguages: defaultLangs,
    hybridCodeRatio: 70,
    prunerCfg: {
      baseModelId: 'gemma3-12b',
      mode: defaultMode,
      stripCjk: true,
      stripCyrillic: true,
      stripArabicHebrew: true,
      stripIndicDevanagari: true,
      stripOtherMultilingual: true,
      alignMultiple64: true,
      weightPrecisionBytes: 2,
      targetHardwareId: 'capped_20g_pool',
      strictEnglishCodeOnly: true,
      monolingualVocabCap: 49152,
      tokenizerAlgorithm: 'bpe',
    },
    samples: createSeedSamplesForMode(defaultMode, defaultLangs),
    trainingCfg: {
      hardwareId: 'capped_20g_pool',
      method: 'qlora',
      learningRate: 0.0002,
      batchSize: 1,
      gradAccumSteps: 16,
      seqLength: 8192,
      epochs: 3,
      loraRank: 32,
      loraAlpha: 64,
      gradCheckpoint: true,
      hybridCodeRatioPct: 70,
      hardRamCapEnabled: true,
      hardRamCapGb: 20,
      optimizerMode: 'paged_adamw_8bit',
      offloadStrategy: 'cpu_paged_offload',
      chunkedCrossEntropy: true,
      activationOffload: false,
    },
  };
}

function createInitialWorkspace(): PersistedWorkspace {
  return {
    activeDomain: 'sia',
    operatingLevel: 'research',
    theme: 'dark',
    subjects: INITIAL_SUBJECTS,
    datasets: INITIAL_DATASETS,
    jobs: INITIAL_JOBS,
    evidence: createSeedCompatibilityEvidence(),
    promotions: INITIAL_PROMOTIONS,
    commits: INITIAL_COMMITS,
    unknownCaps: INITIAL_UNKNOWN_CAPABILITIES,
    pipelineNodes: INITIAL_PIPELINE_NODES,
    p0Checks: DEFAULT_P0_CHECKS,
    specialization: createInitialSpecializationState(),
    pinnedDomains: ['evr_omega', 'sia', 'specialization', 'training', 'uai1'],
    pipelineBarCollapsed: false,
    appliedFoundryPreset: null,
    quarantinedSubjectIds: [],
    incidents: [],
    autoContainCritical: true,
  };
}

function normalizeSubjectOwnership(subject: EngineeringSubject): EngineeringSubject {
  const primaryArtifact =
    subject.artifacts.find((a) => a.role === 'weights' || a.role === 'state_graph') ??
    subject.artifacts[0];
  const canonicalHash =
    subject.ownership?.ownersHash ||
    subject.lineage?.ownersHash ||
    subject.lineage?.artifactSha256 ||
    primaryArtifact?.sha256 ||
    '';
  const ownerId = subject.ownership?.ownerId || subject.lineage?.ownerId || 'umep-owner@local';
  const generatedAt = subject.ownership?.generatedAt || subject.createdAt;
  return {
    ...subject,
    ownership: subject.ownership ?? {
      ownerId,
      ownersHash: canonicalHash,
      generatedAt,
      bindingScheme: 'UMEP-OWNER-HASH-SHA256-v1',
      genesisPayloadDigest: canonicalHash,
    },
    lineage: {
      ...subject.lineage,
      ownersHash: subject.lineage.ownersHash || canonicalHash,
      ownerId: subject.lineage.ownerId || ownerId,
    },
  };
}

function loadWorkspace(): PersistedWorkspace {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialWorkspace();
    const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
    const defaults = createInitialWorkspace();
    return {
      ...defaults,
      ...parsed,
      subjects:
        Array.isArray(parsed.subjects) && parsed.subjects.length > 0
          ? parsed.subjects.map(normalizeSubjectOwnership)
          : defaults.subjects,
      datasets: Array.isArray(parsed.datasets) ? parsed.datasets : defaults.datasets,
      jobs: Array.isArray(parsed.jobs) ? parsed.jobs : defaults.jobs,
      evidence: Array.isArray(parsed.evidence) ? parsed.evidence : defaults.evidence,
      promotions: Array.isArray(parsed.promotions) ? parsed.promotions : defaults.promotions,
      commits: Array.isArray(parsed.commits) ? parsed.commits : defaults.commits,
      unknownCaps: Array.isArray(parsed.unknownCaps) ? parsed.unknownCaps : defaults.unknownCaps,
      pipelineNodes: Array.isArray(parsed.pipelineNodes) ? parsed.pipelineNodes : defaults.pipelineNodes,
      p0Checks: parsed.p0Checks && typeof parsed.p0Checks === 'object' ? parsed.p0Checks : defaults.p0Checks,
      specialization:
        parsed.specialization && typeof parsed.specialization === 'object'
          ? {
              ...defaults.specialization,
              ...parsed.specialization,
              samples:
                Array.isArray(parsed.specialization.samples) && parsed.specialization.samples.length > 0
                  ? parsed.specialization.samples
                  : defaults.specialization.samples,
            }
          : defaults.specialization,
      pinnedDomains: Array.isArray(parsed.pinnedDomains)
        ? parsed.pinnedDomains.filter((id): id is string => typeof id === 'string')
        : defaults.pinnedDomains,
      pipelineBarCollapsed:
        typeof parsed.pipelineBarCollapsed === 'boolean'
          ? parsed.pipelineBarCollapsed
          : defaults.pipelineBarCollapsed,
      appliedFoundryPreset:
        parsed.appliedFoundryPreset && typeof parsed.appliedFoundryPreset === 'object'
          ? parsed.appliedFoundryPreset
          : null,
      quarantinedSubjectIds: Array.isArray(parsed.quarantinedSubjectIds)
        ? parsed.quarantinedSubjectIds.filter((id): id is string => typeof id === 'string')
        : [],
      incidents: Array.isArray(parsed.incidents) ? parsed.incidents : [],
      autoContainCritical:
        typeof parsed.autoContainCritical === 'boolean'
          ? parsed.autoContainCritical
          : defaults.autoContainCritical,
    };
  } catch {
    return createInitialWorkspace();
  }
}

const DOMAIN_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  architecture: Cpu,
  tokenizer: Binary,
  dataset: Database,
  training: Flame,
  surgery: Scissors,
  transfer: Sparkles,
  optimization: Gauge,
  evaluation: Network,
  multimodal: Eye,
  compute: Server,
  security: ShieldCheck,
  registry: Archive,
  dtevolve: GitBranch,
  uai1: Scale,
  specialization: Sliders,
  sia: Workflow,
  evr_omega: Radar,
};

const NAV_GROUPS: Array<{ id: 'control' | 'core' | 'evolution' | 'runtime'; label: string }> = [
  { id: 'control', label: 'Control Plane' },
  { id: 'core', label: 'Core Engineering (01–04)' },
  { id: 'evolution', label: 'Evolution & Eval (05–08)' },
  { id: 'runtime', label: 'Runtime & Governance (09–14)' },
];

const PROMO_ORDER: TierPromotionRecord['status'][] = [
  'EXPERIMENTAL',
  'CONTRACT_AUDIT',
  'ISOLATED_BENCHMARK',
  'SECURITY_REVIEW',
  'PROMOTION_REVIEW',
  'PROMOTED',
];

const UNKNOWN_ORDER: UnknownCapabilityEntry['stage'][] = [
  'UNKNOWN',
  'PRESERVED',
  'INSPECTED',
  'RESEARCHED',
  'EXPERIMENTAL',
  'VALIDATED',
  'APPROVED',
  'AVAILABLE',
];

const COMMIT_ORDER: ArtifactCommitRecord['commitState'][] = [
  'PENDING_COMMIT',
  'STAGED_VERIFIED',
  'RENAMED_CAS',
  'COMMITTED',
];

export default function App() {
  const [state, setState] = useState<PersistedWorkspace>(() => loadWorkspace());
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [aneHandoff, setAneHandoff] = useState<AneHandoffPayload | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [rigBundleOpen, setRigBundleOpen] = useState(false);
  const [storageModalOpen, setStorageModalOpen] = useState(false);
  const [arenaOutcomes, setArenaOutcomes] = useState<OutcomeSubmission[]>([]);
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [lastHandoffNote, setLastHandoffNote] = useState<string | null>(null);
  const [backupNotice, setBackupNotice] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const [lastAutosavedAt, setLastAutosavedAt] = useState<string>(() =>
    new Date().toISOString().slice(11, 19)
  );
  const backupFileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Sync theme to html root and persist workspace state
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setLastAutosavedAt(new Date().toISOString().slice(11, 19));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  // Global Cmd+K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeMapping =
    DOMAIN_MAPPINGS.find((d) => d.id === state.activeDomain) ?? DOMAIN_MAPPINGS[0];

  const navigateDomain = (domainId: string) => {
    const target = DOMAIN_MAPPINGS.find((d) => d.id === domainId);
    setState((prev) => {
      let nextLevel = prev.operatingLevel;
      if (target?.minLevel === 'research' && prev.operatingLevel !== 'research') {
        nextLevel = 'research';
      } else if (target?.minLevel === 'advanced' && prev.operatingLevel === 'standard') {
        nextLevel = 'advanced';
      }
      return { ...prev, activeDomain: domainId, operatingLevel: nextLevel };
    });
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleToggleP0 = (id: string) => {
    setState((prev) => ({
      ...prev,
      p0Checks: { ...prev.p0Checks, [id]: !prev.p0Checks[id] },
    }));
  };

  const handleRegisterSubject = (subject: EngineeringSubject) => {
    const ownersHash = subject.ownership.ownersHash;
    const commitRecord: ArtifactCommitRecord = {
      commitId: `cmt-${ownersHash.slice(0, 6)}`,
      artifactSha256: ownersHash,
      ownersHash,
      ownerId: subject.ownership.ownerId,
      modelName: subject.identity.name,
      sizeBytes: subject.resourceProfile.staticFootprintBytes,
      commitState: 'COMMITTED',
      stagingDirPath: `~/umep/cas/.staging/${subject.lineage.leaseId}`,
      casTargetPath: `~/umep/cas/objects/${ownersHash.slice(0, 2)}/${ownersHash.slice(2, 16)}`,
      sameFilesystemMount: true,
      leaseId: subject.lineage.leaseId,
      fencingToken: subject.lineage.fencingToken,
      committedAt: subject.createdAt,
    };
    setState((prev) => ({
      ...prev,
      subjects: [subject, ...prev.subjects],
      commits: [commitRecord, ...prev.commits],
    }));
  };

  const handleCleanDataset = (datasetId: string) => {
    setState((prev) => ({
      ...prev,
      datasets: prev.datasets.map((d) =>
        d.id === datasetId
          ? {
              ...d,
              duplicatePct: 0.0,
              piiFlags: 0,
              contaminationRisk: 'Audited Clean',
              qualityScore: Math.min(98.5, Number((d.qualityScore + 4.2).toFixed(1))),
              singleLineJsonlVerified: true,
            }
          : d
      ),
    }));
  };

  const handleAddDataset = (ds: DatasetRecord) => {
    setState((prev) => ({
      ...prev,
      datasets: [ds, ...prev.datasets],
    }));
  };

  const handleLaunchJob = (job: JobLeaseRecord) => {
    setState((prev) => ({
      ...prev,
      jobs: [job, ...prev.jobs],
    }));
  };

  const handleSignalJob = (
    jobId: string,
    signal: 'SIGUSR1_CHECKPOINT' | 'SIGINT_CANCEL' | 'STEP_ADVANCE' | 'RESUME_INCIDENT'
  ) => {
    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) => {
        if (j.jobId !== jobId) return j;
        if (signal === 'SIGUSR1_CHECKPOINT') {
          return { ...j, checkpointStatus: 'verified_staged' };
        }
        if (signal === 'SIGINT_CANCEL') {
          return { ...j, outcome: 'CANCELLED', tokensPerSec: 0 };
        }
        if (signal === 'RESUME_INCIDENT') {
          return {
            ...j,
            outcome: 'PROCESSING',
            tokensPerSec: j.tokensPerSec > 0 ? j.tokensPerSec : 124,
          };
        }
        if (j.outcome === 'WARMING_UP') {
          return {
            ...j,
            currentStep: Math.min(j.totalSteps, j.currentStep + 25),
            outcome: 'PROCESSING',
            tokensPerSec: j.tokensPerSec > 0 ? j.tokensPerSec : 42,
          };
        }
        const nextStep = Math.min(j.totalSteps, j.currentStep + 50);
        return {
          ...j,
          currentStep: nextStep,
          loss: Math.max(0.45, Number((j.loss - 0.05).toFixed(3))),
          outcome: nextStep >= j.totalSteps ? 'AWAITING_REVIEW' : 'PROCESSING',
        };
      }),
    }));
  };

  const handleApplyFoundryPreset = (
    report: MaximumSmartOptimizationReport,
    options: { stageTrainingJob: boolean }
  ) => {
    const propagated = buildFoundryPresetPropagation(report, {
      stageTrainingJob: options.stageTrainingJob,
      existingJobsCount: state.jobs.length,
    });
    if (!propagated) return;
    const { preset, stagedJob } = propagated;

    setState((prev) => ({
      ...prev,
      appliedFoundryPreset: preset,
      specialization: {
        ...prev.specialization,
        mode: preset.recommendedSpecMode,
        hybridCodeRatio: preset.recommendedHybridCodeRatio,
        prunerCfg: {
          ...prev.specialization.prunerCfg,
          ...preset.specializationPrunerPatch,
        },
        trainingCfg: {
          ...prev.specialization.trainingCfg,
          ...preset.specializationTrainingPatch,
        },
      },
      jobs: stagedJob
        ? [stagedJob, ...prev.jobs.filter((j) => j.jobId !== stagedJob.jobId)]
        : prev.jobs,
    }));

    setLastHandoffNote(
      `Applied ${preset.presetId} (${preset.candidateName}) across Specialization (${preset.vocabSize.toLocaleString()} vocab), SIA (${preset.siaTargetNodeId}),${
        stagedJob ? ` and staged Training lease ${stagedJob.jobId}` : ' and Training config'
      }.`
    );
  };

  const handleTriggerWalContainment = (
    report: WalAnomalyEvaluationReport,
    triggerSource: 'auto_policy' | 'manual_containment'
  ) => {
    setState((prev) => {
      const exec = executeWalIncidentContainment({
        report,
        subjects: prev.subjects,
        jobs: prev.jobs,
        quarantinedSubjectIds: prev.quarantinedSubjectIds,
        triggerSource,
      });
      if (!exec) return prev;
      return {
        ...prev,
        jobs: exec.updatedJobs,
        quarantinedSubjectIds: exec.nextQuarantinedSubjectIds,
        incidents: [
          exec.incident,
          ...prev.incidents.filter((i) => i.incidentId !== exec.incident.incidentId),
        ],
      };
    });
  };

  const handleResolveIncident = (incidentId: string) => {
    setState((prev) => {
      const target = prev.incidents.find((i) => i.incidentId === incidentId);
      if (!target) return prev;
      const res = resolveWalIncidentContainment({
        incident: target,
        jobs: prev.jobs,
        quarantinedSubjectIds: prev.quarantinedSubjectIds,
        otherActiveIncidents: prev.incidents.filter((i) => i.incidentId !== incidentId),
      });
      return {
        ...prev,
        jobs: res.updatedJobs,
        quarantinedSubjectIds: res.nextQuarantinedSubjectIds,
        incidents: prev.incidents.map((i) =>
          i.incidentId === incidentId ? res.resolvedIncident : i
        ),
      };
    });
  };

  const handleReleaseQuarantine = (subjectId: string) => {
    setState((prev) => ({
      ...prev,
      quarantinedSubjectIds: prev.quarantinedSubjectIds.filter((id) => id !== subjectId),
    }));
  };

  const handleSimulateEnvChange = (change: {
    type: 'os_patch_update' | 'runtime_upgrade' | 'kernel_backend_change';
    targetBackend: ComputeBackend;
    description: string;
  }): number => {
    const res = applyEnvironmentChangeInvalidation(state.evidence, change);
    setState((prev) => ({ ...prev, evidence: res.updated }));
    return res.invalidatedCount;
  };

  const handleRevalidateStale = () => {
    setState((prev) => ({
      ...prev,
      evidence: prev.evidence.map((e) =>
        e.lifecycleStatus === 'stale'
          ? { ...e, lifecycleStatus: 'active', invalidation: undefined }
          : e
      ),
    }));
  };

  const handleAdvancePromotion = (promotionId: string) => {
    setState((prev) => ({
      ...prev,
      promotions: prev.promotions.map((p) => {
        if (p.promotionId !== promotionId) return p;
        const idx = PROMO_ORDER.indexOf(p.status);
        if (idx < 0 || idx >= PROMO_ORDER.length - 1) return p;
        const nextStatus = PROMO_ORDER[idx + 1];
        return {
          ...p,
          status: nextStatus,
          evidence:
            nextStatus === 'SECURITY_REVIEW' || nextStatus === 'PROMOTED'
              ? p.evidence.map((ev) => ({ ...ev, result: 'passed' as const }))
              : p.evidence,
          approval:
            nextStatus === 'PROMOTED'
              ? {
                  approvedBy: 'lead-ml-engineer@local',
                  approvalRecordId: `apr-${Date.now().toString().slice(-5)}`,
                  approvedAt: new Date().toISOString().slice(0, 19) + 'Z',
                }
              : p.approval,
        };
      }),
    }));
  };

  const handleAdvanceUnknown = (id: string) => {
    setState((prev) => ({
      ...prev,
      unknownCaps: prev.unknownCaps.map((u) => {
        if (u.id !== id) return u;
        const idx = UNKNOWN_ORDER.indexOf(u.stage);
        if (idx < 0 || idx >= UNKNOWN_ORDER.length - 1) return u;
        return { ...u, stage: UNKNOWN_ORDER[idx + 1] };
      }),
    }));
  };

  const handleApproveSubject = (subjectId: string) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => {
        if (s.id !== subjectId || s.trustTier === 'research_laboratory') return s;
        if (s.maturity === 'APPROVED') return { ...s, maturity: 'RELEASED' };
        return { ...s, maturity: 'APPROVED' };
      }),
    }));
  };

  const handleAdvanceCommit = (commitId: string) => {
    setState((prev) => ({
      ...prev,
      commits: prev.commits.map((c) => {
        if (c.commitId !== commitId) return c;
        const idx = COMMIT_ORDER.indexOf(c.commitState);
        if (idx < 0 || idx >= COMMIT_ORDER.length - 1) return c;
        const nextState = COMMIT_ORDER[idx + 1];
        return {
          ...c,
          commitState: nextState,
          committedAt: nextState === 'COMMITTED' ? new Date().toISOString() : c.committedAt,
        };
      }),
    }));
  };

  const handleRunRecoverySweep = () => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      commits: prev.commits.map((c) =>
        c.commitState !== 'COMMITTED'
          ? { ...c, commitState: 'COMMITTED', committedAt: now }
          : c
      ),
    }));
  };

  const handleAdvancePipelineNode = (nodeId: string) => {
    setState((prev) => ({
      ...prev,
      pipelineNodes: prev.pipelineNodes.map((n) =>
        n.id === nodeId ? { ...n, status: 'passed' } : n
      ),
    }));
  };

  const handleResetWorkspace = () => {
    const fresh = createInitialWorkspace();
    setState({ ...fresh, theme: state.theme });
    setLastHandoffNote(null);
    setBackupNotice(null);
  };

  const handleTogglePinDomain = (domainId: string) => {
    setState((prev) => {
      const exists = prev.pinnedDomains.includes(domainId);
      return {
        ...prev,
        pinnedDomains: exists
          ? prev.pinnedDomains.filter((id) => id !== domainId)
          : [...prev.pinnedDomains, domainId],
      };
    });
  };

  const handleExportWorkspaceBackup = () => {
    const artifact = buildWorkspaceSnapshot(state);
    const blob = new Blob([artifact.jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = artifact.filename;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice({
      kind: 'success',
      text: `Exported ${artifact.filename} (${artifact.summary.subjectsCount} subjects, ${artifact.summary.datasetsCount} datasets, ${artifact.summary.jobsCount} jobs · SHA-256 ${artifact.sha256.slice(0, 12)}…)`,
    });
  };

  const handleImportWorkspaceBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const validated = validateWorkspaceSnapshotText<PersistedWorkspace>(text);
      if (!validated.ok) {
        setBackupNotice({ kind: 'error', text: validated.error });
        return;
      }
      const defaults = createInitialWorkspace();
      setState({
        ...defaults,
        ...validated.workspace,
        subjects: validated.workspace.subjects.map(normalizeSubjectOwnership),
        pinnedDomains: Array.isArray(validated.workspace.pinnedDomains)
          ? validated.workspace.pinnedDomains
          : defaults.pinnedDomains,
      });
      setBackupNotice({
        kind: 'success',
        text: `Restored ${file.name} (SHA-256 ${validated.checksum.slice(0, 12)}… verified · ${validated.summary.subjectsCount} subjects, ${validated.summary.jobsCount} jobs).`,
      });
    } catch {
      setBackupNotice({ kind: 'error', text: `Failed to read workspace backup ${file.name}.` });
    } finally {
      e.target.value = '';
    }
  };

  const specProjection = computeVocabPruneProjection({
    ...state.specialization.prunerCfg,
    mode: state.specialization.mode,
  });
  const specTrainAudit = estimateTrainingMemoryAudit(
    state.specialization.trainingCfg,
    specProjection
  );
  const specTotalTokens = state.specialization.samples.reduce(
    (sum, s) => sum + s.audit.estimatedTokens,
    0
  );
  const specPassedCount = state.specialization.samples.filter((s) => s.audit.passed).length;

  const handlePromoteSpecializationToPipeline = () => {
    const now = new Date().toISOString();
    const profile = SPECIALIZATION_PROFILES[state.specialization.mode];
    const seedKey = `${state.specialization.mode}|${state.specialization.prunerCfg.baseModelId}|${specProjection.prunedVocabSize}|${state.specialization.samples.length}|${Date.now()}`;
    const digest = sha256HexSync(seedKey);
    const shortTag = digest.slice(0, 6);

    const promotedDataset: DatasetRecord = {
      id: `ds-spec-${shortTag}`,
      name: `${profile.shortLabel} (${state.specialization.selectedLanguages.slice(0, 2).join(', ')})`,
      format: 'JSONL',
      modality: state.specialization.mode === 'mode_a_english' ? 'Text / Instruction' : 'Code / Unit-Test',
      samples: Math.max(state.specialization.samples.length, 1),
      estimatedTokensM: Number(Math.max(0.01, specTotalTokens / 1_000_000).toFixed(3)),
      duplicatePct: 0.0,
      piiFlags: 0,
      contaminationRisk: 'Audited Clean',
      qualityScore: 96.4,
      preferredNode:
        state.specialization.trainingCfg.hardwareId === 'capped_20g_pool'
          ? '20G RAM Pool (RTX 5070 / M5)'
          : state.specialization.trainingCfg.hardwareId,
      sha256: digest,
      singleLineJsonlVerified: true,
    };

    const leaseId = `lease-spec-${shortTag}`;
    const promotedJob: JobLeaseRecord = {
      jobId: `job-spec-${shortTag}`,
      title: `${profile.shortLabel} · ${specProjection.prunedVocabSize.toLocaleString()} Vocab (${specTrainAudit.effectiveCapGb}G Cap)`,
      domain: '04. Training & Fine-Tuning',
      method: `${state.specialization.trainingCfg.method.toUpperCase()} (${state.specialization.trainingCfg.optimizerMode})`,
      modelName: `${state.specialization.prunerCfg.baseModelId}-en-code-${shortTag}`,
      trustTier: 'extensions',
      nodeId:
        state.specialization.trainingCfg.hardwareId === 'capped_20g_pool'
          ? 'rtx5070-20g-capped'
          : state.specialization.trainingCfg.hardwareId,
      leaseId,
      fencingToken: state.jobs.length + 12,
      outcome: 'WARMING_UP',
      currentStep: 0,
      totalSteps: Math.max(100, state.specialization.trainingCfg.epochs * 200),
      loss: 2.18,
      tokensPerSec: 46.5,
      peakMemoryGb: specTrainAudit.prunedPeakGb,
      telemetryFile: `~/umep/logs/${leaseId}.jsonl`,
      checkpointStatus: 'verified_staged',
    };

    const promotedSubject: EngineeringSubject = {
      id: `subj-spec-${shortTag}`,
      subjectKind: 'neural_network',
      schemaVersion: 'umep.subject.v1',
      maturity: 'TRAINING',
      trustTier: 'extensions',
      identity: {
        name: promotedJob.modelName,
        version: '0.1.0-spec',
        architectureId: state.specialization.prunerCfg.baseModelId,
        architectureVersion: '1.0',
        family: `English+Code Monolingual (${specProjection.prunedVocabSize.toLocaleString()} vocab)`,
      },
      artifacts: [
        {
          role: 'weights',
          relativePath: `weights/${promotedJob.modelName}.safetensors`,
          sha256: digest,
          sizeBytes: Math.round(specTrainAudit.prunedPeakGb * 0.45 * 1024 ** 3),
          format: 'safetensors',
        },
        {
          role: 'tokenizer',
          relativePath: `tokenizer/en_code_${specProjection.prunedVocabSize}.json`,
          sha256: sha256HexSync(`tok:${digest}`),
          sizeBytes: 3_400_000,
          format: 'bpe-json',
        },
      ],
      resourceProfile: {
        parameterCount: Math.round((12_000 - specProjection.removedParamsM) * 1_000_000),
        staticFootprintBytes: Math.round(specTrainAudit.prunedPeakGb * 0.45 * 1024 ** 3),
        minimumVramBytes: Math.round(specTrainAudit.prunedPeakGb * 1024 ** 3),
        minimumRamBytes: Math.round(specTrainAudit.effectiveCapGb * 1024 ** 3),
        supportedBackends: ['cuda', 'metal_mlx', 'cpu'],
      },
      declaredCapabilities: ['english_code_monolingual', 'qlora_20g_capped', 'uai1_evidence_bound'],
      extensions: {},
      tokenizerSha256: sha256HexSync(`tok:${digest}`),
      createdAt: now,
      ownership: {
        ownerId: 'umep-owner@local',
        ownersHash: digest,
        generatedAt: now,
        bindingScheme: 'UMEP-OWNER-HASH-SHA256-v1',
        genesisPayloadDigest: digest,
      },
      lineage: {
        artifactSha256: digest,
        ownersHash: digest,
        ownerId: 'umep-owner@local',
        producingCapabilityId: 'umep.specialization.promote',
        producingCapabilityVersion: '1.0.0',
        operatorBundleSha256: sha256HexSync('bundle:spec-promote'),
        runtimeEnvironmentHash: sha256HexSync(`env:${state.specialization.trainingCfg.hardwareId}`),
        sourceArtifactHashes: [promotedDataset.sha256],
        jobId: promotedJob.jobId,
        leaseId,
        fencingToken: promotedJob.fencingToken,
        producedAt: now,
      },
    };

    const promotedCommit: ArtifactCommitRecord = {
      commitId: `cmt-${shortTag}`,
      artifactSha256: digest,
      ownersHash: digest,
      ownerId: 'umep-owner@local',
      modelName: promotedJob.modelName,
      sizeBytes: promotedSubject.resourceProfile.staticFootprintBytes,
      commitState: 'STAGED_VERIFIED',
      stagingDirPath: `~/umep/cas/.staging/${leaseId}`,
      casTargetPath: `~/umep/cas/objects/${digest.slice(0, 2)}/${digest.slice(2, 16)}`,
      sameFilesystemMount: true,
      leaseId,
      fencingToken: promotedJob.fencingToken,
      committedAt: now,
    };

    setState((prev) => ({
      ...prev,
      activeDomain: 'training',
      datasets: [promotedDataset, ...prev.datasets],
      jobs: [promotedJob, ...prev.jobs],
      subjects: [promotedSubject, ...prev.subjects],
      commits: [promotedCommit, ...prev.commits],
    }));

    setLastHandoffNote(
      `Promoted ${promotedJob.jobId} (${specTrainAudit.prunedPeakGb}/${specTrainAudit.effectiveCapGb}G) + dataset ${promotedDataset.id} + CAS subject ${promotedSubject.identity.name}.`
    );
  };

  const renderSidebarItem = (item: (typeof DOMAIN_MAPPINGS)[number], pinnedSection = false) => {
    const Icon = DOMAIN_ICONS[item.id] ?? LayoutDashboard;
    const isActive = state.activeDomain === item.id;
    const isPinned = state.pinnedDomains.includes(item.id);
    const dimmed =
      (state.operatingLevel === 'standard' && item.minLevel !== 'standard') ||
      (state.operatingLevel === 'advanced' && item.minLevel === 'research');
    return (
      <div
        key={`${pinnedSection ? 'pin-' : ''}${item.id}`}
        className="group flex items-center gap-0.5"
      >
        <button
          type="button"
          onClick={() => navigateDomain(item.id)}
          aria-current={isActive ? 'page' : undefined}
          className={`flex-1 min-w-0 flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs rounded-md transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
            isActive
              ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 font-semibold'
              : dimmed
              ? 'text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-700 dark:hover:text-slate-300'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 font-medium'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Icon className="w-3.5 h-3.5 shrink-0 opacity-85" />
            <span className="truncate">{item.shortName}</span>
          </span>
          {item.minLevel !== 'standard' && (
            <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 shrink-0">
              {item.minLevel === 'research' ? 'R' : 'A'}
            </span>
          )}
        </button>
        <button
          type="button"
          data-testid={`pin-domain-${item.id}`}
          onClick={() => handleTogglePinDomain(item.id)}
          aria-label={isPinned ? `Unpin ${item.shortName}` : `Pin ${item.shortName}`}
          title={isPinned ? 'Unpin lab' : 'Pin lab to top'}
          className={`p-1 rounded transition-opacity ${
            isPinned
              ? 'text-amber-500 opacity-100 hover:bg-slate-100 dark:hover:bg-slate-800'
              : 'text-slate-400 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <Pin className="w-3 h-3" />
        </button>
      </div>
    );
  };

  const renderSidebarNav = () => {
    const q = sidebarQuery.trim().toLowerCase();
    const pinnedItems = DOMAIN_MAPPINGS.filter(
      (d) =>
        state.pinnedDomains.includes(d.id) &&
        (!q || `${d.shortName} ${d.name} ${d.id}`.toLowerCase().includes(q))
    );

    return (
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-3 pt-3 pb-1 shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              data-testid="sidebar-filter-input"
              aria-label="Filter engineering labs"
              value={sidebarQuery}
              onChange={(e) => setSidebarQuery(e.target.value)}
              placeholder="Filter 17 labs..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>
        </div>

        <nav aria-label="UMEP Domains" className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {pinnedItems.length > 0 && (
            <div data-testid="sidebar-pinned-group">
              <div className="px-2.5 mb-1 text-[11px] font-medium uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Pinned Labs ({pinnedItems.length})
              </div>
              <div className="space-y-0.5">
                {pinnedItems.map((item) => renderSidebarItem(item, true))}
              </div>
            </div>
          )}

          {NAV_GROUPS.map((group) => {
            const items = DOMAIN_MAPPINGS.filter(
              (d) =>
                d.group === group.id &&
                (!q || `${d.shortName} ${d.name} ${d.id}`.toLowerCase().includes(q))
            );
            if (items.length === 0) return null;
            return (
              <div key={group.id}>
                <div className="px-2.5 mb-1 text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {group.label}
                </div>
                <div className="space-y-0.5">{items.map((item) => renderSidebarItem(item))}</div>
              </div>
            );
          })}
        </nav>
      </div>
    );
  };



  const renderSidebarSpecCard = () => (
    <div
      data-testid="sidebar-spec-metrics"
      className="mx-3 mb-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/90 space-y-2 shrink-0"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Active Specialization
        </span>
        <button
          type="button"
          onClick={() => navigateDomain('specialization')}
          className="text-[10px] font-mono text-blue-600 dark:text-blue-400 hover:underline"
        >
          Open
        </button>
      </div>
      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
        {SPECIALIZATION_PROFILES[state.specialization.mode].shortLabel}
      </div>
      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/80 dark:border-slate-800/80 font-mono text-[10.5px] tabular-nums">
        <div className="min-w-0">
          <div className="text-[10px] text-slate-500">Params / VRAM</div>
          <div className="text-emerald-700 dark:text-emerald-400 font-semibold whitespace-nowrap truncate">
            -{specProjection.removedParamsM}M / +{specProjection.freedVramBf16Gb.toFixed(1)}G
          </div>
        </div>
        <div className="min-w-0">
          <div className="text-[10px] text-slate-500">Dataset Tokens</div>
          <div className="text-slate-800 dark:text-slate-200 font-semibold whitespace-nowrap truncate">
            {specTotalTokens.toLocaleString()} ({specPassedCount}/{state.specialization.samples.length})
          </div>
        </div>
      </div>
      <div className="pt-1 border-t border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between font-mono text-[10px] tabular-nums">
        <span className="text-slate-500">RAM Pool Cap</span>
        <span
          className={
            specTrainAudit.fitsAfterPrune
              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
              : 'text-rose-600 dark:text-rose-400 font-semibold'
          }
        >
          {specTrainAudit.prunedPeakGb} / {specTrainAudit.effectiveCapGb}G
        </span>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
        <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50 truncate">
              UMEP Studio
            </div>
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
              Specialization &amp; Engineering
            </div>
          </div>
        </div>
        {renderSidebarNav()}
        {renderSidebarSpecCard()}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col h-full">
            <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
                UMEP Studio
              </span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarNav()}
            {renderSidebarSpecCard()}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Utility Header */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
              <span className="font-mono font-medium text-slate-700 dark:text-slate-300 shrink-0">
                UMEP
              </span>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                {activeMapping.name}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="open-command-palette-btn"
              onClick={() => setCommandPaletteOpen(true)}
              className="inline-flex items-center gap-2 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 transition-colors whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Search</span>
              <span className="hidden sm:inline font-mono text-[10px] text-slate-400">⌘K</span>
            </button>

            <input
              ref={backupFileInputRef}
              type="file"
              accept=".json"
              onChange={handleImportWorkspaceBackup}
              className="hidden"
              aria-label="Import workspace JSON backup file"
            />
            <button
              type="button"
              data-testid="open-storage-sync-btn"
              onClick={() => setStorageModalOpen(true)}
              title={`Local-First Active · Autosaved ${lastAutosavedAt}Z · Signed JSON & optional Cloud connectors`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Storage</span>
            </button>
            <button
              type="button"
              data-testid="workspace-backup-export-btn"
              onClick={handleExportWorkspaceBackup}
              title={`Autosaved ${lastAutosavedAt}Z · Export full SHA-256 JSON backup`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Backup</span>
            </button>
            <button
              type="button"
              data-testid="workspace-backup-import-btn"
              onClick={() => backupFileInputRef.current?.click()}
              title="Restore signed workspace JSON backup"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Restore</span>
            </button>

            {/* Operating Level Segmented Control */}
            <div
              role="group"
              aria-label="Operating Level"
              className="hidden sm:inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-0.5 text-xs"
            >
              {(['standard', 'advanced', 'research'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, operatingLevel: lvl }))}
                  className={`px-2 py-1 rounded capitalize transition-colors whitespace-nowrap ${
                    state.operatingLevel === lvl
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 font-medium shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleResetWorkspace}
              title="Reset workspace state to frozen seed fixtures"
              aria-label="Reset workspace state"
              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() =>
                setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))
              }
              aria-label={state.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {state.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Guided End-to-End Cross-Lab Pipeline Bar */}
        <WorkflowPipelineBar
          activeDomain={state.activeDomain}
          collapsed={state.pipelineBarCollapsed}
          onToggleCollapse={() =>
            setState((prev) => ({ ...prev, pipelineBarCollapsed: !prev.pipelineBarCollapsed }))
          }
          onNavigateDomain={navigateDomain}
          onPromoteSpecialization={handlePromoteSpecializationToPipeline}
          onOpenRigBundle={() => setRigBundleOpen(true)}
          specLabel={SPECIALIZATION_PROFILES[state.specialization.mode].shortLabel}
          ramFitsCap={specTrainAudit.fitsAfterPrune}
          ramUsageText={`${specTrainAudit.prunedPeakGb}/${specTrainAudit.effectiveCapGb}G`}
          datasetCount={state.datasets.length}
          activeJobCount={state.jobs.length}
          subjectCount={state.subjects.length}
          lastHandoffNote={lastHandoffNote}
        />

        {/* Global Closed-Loop Incident Containment Banner */}
        <ClosedLoopIncidentBanner
          incidents={state.incidents}
          onResolveIncident={handleResolveIncident}
          onNavigateDomain={navigateDomain}
        />

        {backupNotice && (
          <div
            data-testid="workspace-backup-notice"
            className={`px-4 sm:px-6 py-2 border-b text-xs font-mono flex items-center justify-between gap-2 ${
              backupNotice.kind === 'success'
                ? 'border-emerald-200 dark:border-emerald-900/70 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                : 'border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
            }`}
          >
            <span>{backupNotice.text}</span>
            <button
              type="button"
              onClick={() => setBackupNotice(null)}
              aria-label="Dismiss backup notice"
              className="text-current opacity-70 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Active Domain Main Workspace */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {state.activeDomain === 'overview' && (
            <OverviewWorkspace
              operatingLevel={state.operatingLevel}
              subjects={state.subjects}
              jobs={state.jobs}
              evidence={state.evidence}
              promotions={state.promotions}
              p0Checks={state.p0Checks}
              onToggleP0Check={handleToggleP0}
              onNavigateDomain={navigateDomain}
            />
          )}
          {state.activeDomain === 'architecture' && (
            <ArchitectureLab
              onRegisterSubject={handleRegisterSubject}
              onOpenRegistry={() => navigateDomain('registry')}
              onLaunchJob={handleLaunchJob}
            />
          )}
          {state.activeDomain === 'tokenizer' && <TokenizerLab />}
          {state.activeDomain === 'dataset' && (
            <DatasetLab
              datasets={state.datasets}
              onCleanDataset={handleCleanDataset}
              onAddDataset={handleAddDataset}
            />
          )}
          {state.activeDomain === 'training' && (
            <TrainingLab
              subjects={state.subjects}
              jobs={state.jobs}
              onLaunchJob={handleLaunchJob}
              onSignalJob={handleSignalJob}
              onHandoffToMlComputePlan={(payload) => {
                setAneHandoff(payload);
                navigateDomain('optimization');
              }}
              appliedFoundryPreset={state.appliedFoundryPreset}
              quarantinedSubjectIds={state.quarantinedSubjectIds}
            />
          )}
          {state.activeDomain === 'surgery' && <SurgeryLab subjects={state.subjects} />}
          {state.activeDomain === 'transfer' && <KnowledgeTransferLab subjects={state.subjects} />}
          {state.activeDomain === 'optimization' && <OptimizationLab aneHandoff={aneHandoff} />}
          {state.activeDomain === 'evaluation' && (
            <EvaluationGraphLab
              subjects={state.subjects}
              evidence={state.evidence}
              onSimulateEnvChange={handleSimulateEnvChange}
              onRevalidateStale={handleRevalidateStale}
              onPushOutcomeToUai={(outcome) => setArenaOutcomes((prev) => [...prev, outcome])}
              onNavigateToUai={() => navigateDomain('uai1')}
            />
          )}
          {state.activeDomain === 'multimodal' && <MultimodalInferenceLab />}
          {state.activeDomain === 'compute' && <ComputeIsolationLab />}
          {state.activeDomain === 'security' && (
            <SecurityPromotionLab
              promotions={state.promotions}
              bundles={INITIAL_OPERATOR_BUNDLES}
              unknownCaps={state.unknownCaps}
              onAdvancePromotion={handleAdvancePromotion}
              onAdvanceUnknownCapability={handleAdvanceUnknown}
              subjects={state.subjects}
              quarantinedSubjectIds={state.quarantinedSubjectIds}
              activeIncidents={state.incidents.filter((i) => i.status === 'ACTIVE')}
              onReleaseQuarantine={handleReleaseQuarantine}
              onResolveIncident={handleResolveIncident}
            />
          )}
          {state.activeDomain === 'registry' && (
            <RegistryPipelineLab
              subjects={state.subjects}
              commits={state.commits}
              pipelineNodes={state.pipelineNodes}
              onApproveSubject={handleApproveSubject}
              onAdvanceCommit={handleAdvanceCommit}
              onRunRecoverySweep={handleRunRecoverySweep}
              onAdvancePipelineNode={handleAdvancePipelineNode}
            />
          )}
          {state.activeDomain === 'dtevolve' && <DecisionTreeFactoryLab />}
          {state.activeDomain === 'uai1' && (
            <UaiContractsLab
              arenaOutcomes={arenaOutcomes}
              autoContainCritical={state.autoContainCritical}
              onToggleAutoContain={(enabled) =>
                setState((prev) => ({ ...prev, autoContainCritical: enabled }))
              }
              onTriggerWalContainment={handleTriggerWalContainment}
              activeIncidentCount={state.incidents.filter((i) => i.status === 'ACTIVE').length}
            />
          )}
          {state.activeDomain === 'specialization' && (
            <SpecializationWorkbench
              mode={state.specialization.mode}
              onModeChange={(nextMode) =>
                setState((prev) => ({
                  ...prev,
                  specialization: {
                    ...prev.specialization,
                    mode: nextMode,
                    prunerCfg: { ...prev.specialization.prunerCfg, mode: nextMode },
                    samples: createSeedSamplesForMode(nextMode, prev.specialization.selectedLanguages),
                  },
                }))
              }
              selectedLanguages={state.specialization.selectedLanguages}
              onToggleLanguage={(lang) =>
                setState((prev) => {
                  const exists = prev.specialization.selectedLanguages.includes(lang);
                  const nextLangs = exists
                    ? prev.specialization.selectedLanguages.length > 1
                      ? prev.specialization.selectedLanguages.filter((l) => l !== lang)
                      : prev.specialization.selectedLanguages
                    : [...prev.specialization.selectedLanguages, lang];
                  return {
                    ...prev,
                    specialization: {
                      ...prev.specialization,
                      selectedLanguages: nextLangs,
                    },
                  };
                })
              }
              hybridCodeRatio={state.specialization.hybridCodeRatio}
              onHybridCodeRatioChange={(pct) =>
                setState((prev) => ({
                  ...prev,
                  specialization: {
                    ...prev.specialization,
                    hybridCodeRatio: pct,
                    trainingCfg: { ...prev.specialization.trainingCfg, hybridCodeRatioPct: pct },
                  },
                }))
              }
              prunerCfg={state.specialization.prunerCfg}
              onPrunerCfgChange={(nextPruner) =>
                setState((prev) => ({
                  ...prev,
                  specialization: { ...prev.specialization, prunerCfg: nextPruner },
                }))
              }
              samples={state.specialization.samples}
              onSamplesChange={(nextSamples) =>
                setState((prev) => ({
                  ...prev,
                  specialization: { ...prev.specialization, samples: nextSamples },
                }))
              }
              trainingCfg={state.specialization.trainingCfg}
              onTrainingCfgChange={(nextTrain) =>
                setState((prev) => ({
                  ...prev,
                  specialization: { ...prev.specialization, trainingCfg: nextTrain },
                }))
              }
              appliedFoundryPreset={state.appliedFoundryPreset}
            />
          )}
          {state.activeDomain === 'sia' && (
            <SiaWorkbench appliedFoundryPreset={state.appliedFoundryPreset} />
          )}
          {state.activeDomain === 'evr_omega' && (
            <EvrOmegaFoundryLab
              onAddDataset={handleAddDataset}
              onNavigateDomain={navigateDomain}
              onOpenRigBundle={() => setRigBundleOpen(true)}
              appliedFoundryPreset={state.appliedFoundryPreset}
              onApplyFoundryPreset={handleApplyFoundryPreset}
            />
          )}
        </main>
      </div>

      <CommandPaletteModal
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        activeDomain={state.activeDomain}
        pinnedDomains={state.pinnedDomains}
        subjects={state.subjects}
        datasets={state.datasets}
        jobs={state.jobs}
        onNavigateDomain={navigateDomain}
        onPromoteSpecialization={handlePromoteSpecializationToPipeline}
        onOpenRigBundle={() => setRigBundleOpen(true)}
        onExportBackup={handleExportWorkspaceBackup}
        onTriggerImportBackup={() => backupFileInputRef.current?.click()}
        onToggleTheme={() =>
          setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))
        }
      />

      <RigBundleModal
        open={rigBundleOpen}
        onClose={() => setRigBundleOpen(false)}
        mode={state.specialization.mode}
        selectedLanguages={state.specialization.selectedLanguages}
        prunerCfg={state.specialization.prunerCfg}
        trainingCfg={state.specialization.trainingCfg}
      />

      <StorageSyncModal
        open={storageModalOpen}
        onClose={() => setStorageModalOpen(false)}
        lastAutosavedAt={lastAutosavedAt}
        subjects={state.subjects}
        jobs={state.jobs}
        incidents={state.incidents}
        appliedPreset={state.appliedFoundryPreset}
        quarantinedCount={state.quarantinedSubjectIds.length}
        onExportBackup={handleExportWorkspaceBackup}
        onTriggerImportBackup={() => backupFileInputRef.current?.click()}
      />
    </div>
  );
}
