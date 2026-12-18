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
import {
  SPECIALIZATION_PROFILES,
  computeVocabPruneProjection,
  createSeedSamplesForMode,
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
      targetHardwareId: 'cuda_rtx5070_12g',
    },
    samples: createSeedSamplesForMode(defaultMode, defaultLangs),
    trainingCfg: {
      hardwareId: 'cuda_rtx5070_12g',
      method: 'qlora',
      learningRate: 0.0002,
      batchSize: 2,
      gradAccumSteps: 8,
      seqLength: 8192,
      epochs: 3,
      loraRank: 32,
      loraAlpha: 64,
      gradCheckpoint: true,
      hybridCodeRatioPct: 70,
    },
  };
}

function createInitialWorkspace(): PersistedWorkspace {
  return {
    activeDomain: 'specialization',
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

  // Sync theme to html root and persist workspace state
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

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
    signal: 'SIGUSR1_CHECKPOINT' | 'SIGINT_CANCEL' | 'STEP_ADVANCE'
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
  };

  const renderSidebarNav = () => (
    <nav aria-label="UMEP Domains" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
      {NAV_GROUPS.map((group) => {
        const items = DOMAIN_MAPPINGS.filter((d) => d.group === group.id);
        return (
          <div key={group.id}>
            <div className="px-2.5 mb-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {items.map((item) => {
                const Icon = DOMAIN_ICONS[item.id] ?? LayoutDashboard;
                const isActive = state.activeDomain === item.id;
                const dimmed =
                  (state.operatingLevel === 'standard' && item.minLevel !== 'standard') ||
                  (state.operatingLevel === 'advanced' && item.minLevel === 'research');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateDomain(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs rounded-md transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 font-semibold'
                        : dimmed
                        ? 'text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-700 dark:hover:text-slate-300'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0 opacity-85" />
                      <span className="truncate">{item.shortName}</span>
                    </span>
                    {item.minLevel !== 'standard' && (
                      <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 shrink-0">
                        {item.minLevel === 'research' ? 'R' : 'A'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );

  const specProjection = computeVocabPruneProjection({
    ...state.specialization.prunerCfg,
    mode: state.specialization.mode,
  });
  const specTotalTokens = state.specialization.samples.reduce(
    (sum, s) => sum + s.audit.estimatedTokens,
    0
  );
  const specPassedCount = state.specialization.samples.filter((s) => s.audit.passed).length;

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
      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/80 dark:border-slate-800/80 font-mono text-[11px] tabular-nums">
        <div>
          <div className="text-[10px] text-slate-500">Params / VRAM</div>
          <div className="text-emerald-700 dark:text-emerald-400 font-semibold">
            -{specProjection.removedParamsM}M · +{specProjection.freedVramBf16Gb.toFixed(2)}G
          </div>
        </div>
        <div>
          <div className="text-[10px] text-slate-500">Dataset Tokens</div>
          <div className="text-slate-800 dark:text-slate-200 font-semibold">
            {specTotalTokens.toLocaleString()} ({specPassedCount}/{state.specialization.samples.length})
          </div>
        </div>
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

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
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
                  className={`px-2.5 py-1 rounded capitalize transition-colors whitespace-nowrap ${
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
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Reset</span>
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
          {state.activeDomain === 'uai1' && <UaiContractsLab />}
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
            />
          )}
        </main>
      </div>
    </div>
  );
}
