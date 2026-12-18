import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Check,
  Layers,
  PlusCircle,
  Fingerprint,
  ArrowRight,
} from 'lucide-react';
import {
  ARCHITECTURE_PRESETS,
  analyzeEnglishCodeGenesisCapacity,
  applyEnglishCodeOnlyMaxCapacity,
  computeModelOwnersHash,
  createEngineeringSubjectFromArchitecture,
  estimateMemoryFootprint,
  generateMlxPlaybookCommand,
  validateArchitectureConfig,
  type ActivationType,
  type ArchitectureConfig,
  type ArchitectureFamily,
  type AttentionMechanism,
  type NormType,
  type PositionalEncoding,
  type TrainingMethod,
  type WeightPrecision,
} from '../engine/architecture';
import type { EngineeringSubject, JobLeaseRecord } from '../engine/contracts';
import type { ArchForgeSpec } from '../engine/archforge';
import { AneNitroLaunchpad } from './AneNitroLaunchpad';
import { ArchForgeStudio } from './ArchForgeStudio';

interface ArchitectureLabProps {
  onRegisterSubject: (subject: EngineeringSubject) => void;
  onOpenRegistry?: () => void;
  onLaunchJob?: (job: JobLeaseRecord) => void;
}

function formatParams(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  return n.toLocaleString();
}

export const ArchitectureLab: React.FC<ArchitectureLabProps> = ({
  onRegisterSubject,
  onOpenRegistry,
  onLaunchJob,
}) => {
  const [labMode, setLabMode] = useState<'designer' | 'archforge'>('designer');
  const [loadedFromArchForge, setLoadedFromArchForge] = useState<string | null>(null);
  const [config, setConfig] = useState<ArchitectureConfig>(ARCHITECTURE_PRESETS['gemma3-4b-ane']);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [copiedOwnerHash, setCopiedOwnerHash] = useState(false);
  const [createdSubject, setCreatedSubject] = useState<EngineeringSubject | null>(null);
  const [reinvestNotice, setReinvestNotice] = useState<string | null>(null);

  const validation = useMemo(() => validateArchitectureConfig(config), [config]);
  const memory = useMemo(() => estimateMemoryFootprint(config), [config]);
  const genesisAnalysis = useMemo(() => analyzeEnglishCodeGenesisCapacity(config), [config]);
  const mlxCommand = useMemo(() => generateMlxPlaybookCommand(config, memory), [config, memory]);
  const specHashPreview = useMemo(
    () => computeModelOwnersHash(config, 'SEALED_AT_MODEL_GENERATION'),
    [config]
  );

  const handleReinvestCapacity = (targetVocab: 32768 | 49152, reinvestInto: 'layers' | 'mlp') => {
    const res = applyEnglishCodeOnlyMaxCapacity(config, targetVocab, reinvestInto);
    setCreatedSubject(null);
    setConfig(res.nextConfig);
    if (res.reclaimedParams > 0) {
      const gained =
        reinvestInto === 'layers'
          ? `+${res.addedLayers} transformer layers`
          : `+${res.addedMlpWidth.toLocaleString()} MLP width (d_ff)`;
      setReinvestNotice(
        `Locked English + Code Only (${targetVocab.toLocaleString()} vocab, zero foreign languages): reclaimed ${formatParams(
          res.reclaimedParams
        )} embedding params and reinvested into ${gained}.`
      );
    } else {
      setReinvestNotice(
        `Locked English + Code Only (${targetVocab.toLocaleString()} vocab, zero foreign languages). Embedding capacity is already maximized for compute.`
      );
    }
  };

  const update = <K extends keyof ArchitectureConfig>(key: K, val: ArchitectureConfig[K]) => {
    setCreatedSubject(null);
    setConfig((prev) => ({ ...prev, [key]: val }));
  };

  const handleRegister = (): EngineeringSubject | null => {
    if (!validation.valid) return null;
    const subject = createEngineeringSubjectFromArchitecture(config, memory);
    onRegisterSubject(subject);
    setCreatedSubject(subject);
    setCopiedOwnerHash(false);
    return subject;
  };

  const handleCopyCommand = () => {
    navigator.clipboard?.writeText(mlxCommand).catch(() => {});
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1800);
  };

  const handleCopyOwnerHash = (hash: string) => {
    navigator.clipboard?.writeText(hash).catch(() => {});
    setCopiedOwnerHash(true);
    setTimeout(() => setCopiedOwnerHash(false), 1800);
  };

  // Visual memory bar proportions relative to 32 GB M5 or total peak
  const barScaleMax = Math.max(32, memory.totalTrainingPeakGb);
  const pct = (gb: number) => `${Math.min(100, (gb / barScaleMax) * 100).toFixed(1)}%`;

  // Layer block composition preview (up to 16 visual blocks representing the full stack)
  const previewBlocks = useMemo(() => {
    const count = Math.min(16, config.numLayers);
    const ssmEvery =
      config.family === 'state_space_mamba'
        ? 1
        : config.family === 'hybrid_transformer_ssm' && config.ssmRatio > 0
        ? Math.max(1, Math.round(1 / config.ssmRatio))
        : 0;

    return Array.from({ length: count }, (_, idx) => {
      const isSsm =
        config.family === 'state_space_mamba' ||
        (config.family === 'hybrid_transformer_ssm' && ssmEvery > 0 && idx % 4 !== 3);
      return {
        idx,
        kind: isSsm ? 'SSM' : config.isMoE || config.family === 'moe_transformer' ? 'MoE' : 'Dense',
      };
    });
  }, [config.numLayers, config.family, config.ssmRatio, config.isMoE]);

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            01. Architecture Laboratory · Model Architecture &amp; Creation Engines
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Neural Architecture Designer &amp; Analytical Memory Modeler
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
            Configure executable Dense, MoE, State-Space, or Hybrid neural networks, validate tensor
            shape invariants, and model exact mixed-precision RAM/VRAM footprints on 32 GB Apple M5
            and 12 GB RTX 5070 hardware.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRegister}
          disabled={!validation.valid}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 disabled:cursor-not-allowed dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Generate Model &amp; Owner&apos;s Hash</span>
        </button>
      </div>

      {/* Workspace Mode Switcher: Designer vs ArchForge Solver & Code Emitter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setLabMode('designer')}
            data-testid="tab-arch-designer"
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              labMode === 'designer'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Designer &amp; ANE Nitro Launchpad
          </button>
          <button
            type="button"
            onClick={() => setLabMode('archforge')}
            data-testid="tab-archforge"
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              labMode === 'archforge'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            ArchForge v2 Solver · Sweep · Diff · Code Emitter
          </button>
        </div>

        {loadedFromArchForge && labMode === 'designer' && (
          <div className="text-xs text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 px-3 py-1.5 rounded-lg">
            Loaded solved spec <span className="font-mono font-semibold">{loadedFromArchForge}</span> — ready to generate Owner&apos;s Hash &amp; run ANE Nitro Boost.
          </div>
        )}
      </div>

      {labMode === 'archforge' ? (
        <ArchForgeStudio
          onLoadIntoDesigner={(nextConfig, sourceSpec: ArchForgeSpec) => {
            setConfig(nextConfig);
            setCreatedSubject(null);
            setLoadedFromArchForge(sourceSpec.name);
            setLabMode('designer');
          }}
        />
      ) : (
      <>
      {/* Preset Selector */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
          Architecture Presets:
        </span>
        {Object.entries(ARCHITECTURE_PRESETS).map(([key, preset]) => {
          const active = config.name === preset.name;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setCreatedSubject(null);
                setConfig(preset);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {preset.name}
            </button>
          );
        })}
      </div>

      {createdSubject && (
        <div
          role="status"
          className="px-4 py-3.5 text-sm text-emerald-900 dark:text-emerald-100 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg space-y-2.5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
              <span>
                Generated &ldquo;{createdSubject.identity.name}&rdquo; ({createdSubject.id}) and
                simultaneously minted its Owner&apos;s Hash under {createdSubject.trustTier} tier.
              </span>
            </div>
            {onOpenRegistry && (
              <button
                type="button"
                onClick={onOpenRegistry}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white rounded-md transition-colors shrink-0 self-start sm:self-auto"
              >
                <span>Inspect in Registry</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 pt-2 border-t border-emerald-200/80 dark:border-emerald-800/80 text-xs">
            <div className="md:col-span-8 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-emerald-800 dark:text-emerald-300">
                  Owner&apos;s Hash (Canonical Model SHA-256 · model.sha256 === ownersHash)
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyOwnerHash(createdSubject.ownership.ownersHash)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 dark:text-emerald-300 hover:underline"
                >
                  {copiedOwnerHash ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedOwnerHash ? 'Copied' : "Copy Owner's Hash"}</span>
                </button>
              </div>
              <div className="font-mono text-[11px] px-2.5 py-1.5 rounded bg-white/80 dark:bg-slate-950/70 border border-emerald-200 dark:border-emerald-900 text-slate-900 dark:text-emerald-200 break-all">
                {createdSubject.ownership.ownersHash}
              </div>
            </div>
            <div className="md:col-span-4 font-mono text-[11px] space-y-1 bg-white/60 dark:bg-slate-950/50 border border-emerald-200/80 dark:border-emerald-900 rounded px-2.5 py-1.5">
              <div>
                <span className="text-slate-500 dark:text-slate-400">Owner ID: </span>
                <span className="text-slate-900 dark:text-slate-100">
                  {createdSubject.ownership.ownerId}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">Co-generated: </span>
                <span className="text-slate-900 dark:text-slate-100">
                  {createdSubject.ownership.generatedAt}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">Scheme: </span>
                <span className="text-slate-900 dark:text-slate-100">
                  {createdSubject.ownership.bindingScheme}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Validation Errors & Warnings */}
      {!validation.valid && (
        <div
          role="alert"
          className="px-4 py-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg space-y-1.5"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-red-800 dark:text-red-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Executable Architecture Invariant Violation (Registration Blocked)</span>
          </div>
          <ul className="list-disc pl-5 text-xs text-red-700 dark:text-red-300 space-y-1">
            {validation.errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Neural Engine Accelerator · Nitro Boost Launchpad (Post-Birth River Jump -> Boat Landing) */}
      <AneNitroLaunchpad
        config={config}
        birthedSubject={createdSubject}
        onSelectPreset={(preset) => {
          setCreatedSubject(null);
          setConfig(preset);
        }}
        onBirthModel={handleRegister}
        onLaunchJob={onLaunchJob}
      />

      {/* Main 2-column workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Architecture & Training Configurator */}
        <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-6">
          {/* Strict English + Code-Only Genesis Lock & Max Parameter Reinvestment */}
          <div
            data-testid="english-code-genesis-panel"
            className="rounded-lg border border-blue-200 dark:border-blue-900/70 bg-blue-50/50 dark:bg-blue-950/25 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  Zero-Foreign-Language Model Creation · Max Compute Parameters
                </div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 mt-0.5">
                  English + Code-Only Genesis Policy (No Translation Overhead)
                </h2>
              </div>
              <div className="inline-flex items-center rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-0.5 text-[11px] font-mono">
                <button
                  type="button"
                  data-testid="genesis-policy-english-code"
                  onClick={() => {
                    setCreatedSubject(null);
                    setConfig((prev) => ({
                      ...prev,
                      languagePolicy: 'english_code_only',
                      vocabSize: prev.vocabSize > 65536 ? 32768 : prev.vocabSize,
                    }));
                  }}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    genesisAnalysis.isEnglishCodeLocked
                      ? 'bg-blue-700 text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  English + Code Only
                </button>
                <button
                  type="button"
                  data-testid="genesis-policy-multilingual"
                  onClick={() => {
                    setCreatedSubject(null);
                    setConfig((prev) => ({ ...prev, languagePolicy: 'multilingual_legacy' }));
                  }}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    !genesisAnalysis.isEnglishCodeLocked
                      ? 'bg-slate-800 text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Legacy Multilingual
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">
                  Compute Param Share
                </div>
                <div className="mt-0.5 text-sm font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {genesisAnalysis.computeParamSharePct}%
                </div>
                <div className="text-[10px] font-mono text-slate-500">
                  vs {genesisAnalysis.multilingualComputeSharePct}% multilingual
                </div>
              </div>
              <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">
                  Reclaimed vs 262k
                </div>
                <div className="mt-0.5 text-sm font-mono font-bold tabular-nums text-blue-700 dark:text-blue-400">
                  +{formatParams(genesisAnalysis.reclaimedParams)}
                </div>
                <div className="text-[10px] font-mono text-slate-500">
                  0 foreign / translation tok
                </div>
              </div>
              <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">
                  Max Reinvestment
                </div>
                <div className="mt-0.5 text-sm font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  +{genesisAnalysis.extraLayersReinvestable}L / +{genesisAnalysis.extraMlpWidthReinvestable}
                </div>
                <div className="text-[10px] font-mono text-slate-500">
                  layers or MLP d_ff gain
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="reinvest-layers-btn"
                onClick={() => handleReinvestCapacity(32768, 'layers')}
                className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-blue-700 hover:bg-blue-800 text-white transition-colors"
              >
                Lock 32k Eng+Code &amp; Reinvest into +Layers
              </button>
              <button
                type="button"
                data-testid="reinvest-mlp-btn"
                onClick={() => handleReinvestCapacity(49152, 'mlp')}
                className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-blue-600/60 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors"
              >
                Lock 49k Eng+Code &amp; Reinvest into +MLP
              </button>
              <button
                type="button"
                data-testid="preset-eng-code-8b-btn"
                onClick={() => {
                  setCreatedSubject(null);
                  setReinvestNotice(
                    'Loaded English-Code-8B-ZeroForeign-MaxCap (32,768 vocab · 0 foreign tokens · fits 20 GB RAM QLoRA pool).'
                  );
                  setConfig(ARCHITECTURE_PRESETS['english-code-8b-maxcap']);
                }}
                className="px-2.5 py-1.5 text-xs font-mono rounded-md border border-emerald-600/50 bg-emerald-50/70 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/60 transition-colors"
              >
                Load English-Code-8B (20 GB Ready)
              </button>
            </div>

            {reinvestNotice && (
              <div
                data-testid="genesis-reinvest-notice"
                className="text-[11px] font-mono text-emerald-800 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded px-2.5 py-1.5"
              >
                {reinvestNotice}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Structural Dimensions &amp; Layer Composition
            </h2>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              head_dim = {Math.round(config.hiddenDim / Math.max(1, config.numHeads))}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="arch-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Subject Name
              </label>
              <input
                id="arch-name"
                type="text"
                value={config.name}
                onChange={(e) => update('name', e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="arch-owner-id"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Model Owner ID (Mints Owner&apos;s Hash)
              </label>
              <input
                id="arch-owner-id"
                type="text"
                placeholder="owner@domain or key handle"
                value={config.ownerId}
                onChange={(e) => update('ownerId', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="arch-family"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Architecture Family
              </label>
              <select
                id="arch-family"
                value={config.family}
                onChange={(e) => {
                  const fam = e.target.value as ArchitectureFamily;
                  setConfig((prev) => ({
                    ...prev,
                    family: fam,
                    isMoE: fam === 'moe_transformer' ? true : prev.isMoE,
                    totalExperts: fam === 'moe_transformer' ? Math.max(8, prev.totalExperts) : prev.totalExperts,
                    activeExperts: fam === 'moe_transformer' ? Math.max(2, prev.activeExperts) : prev.activeExperts,
                  }));
                }}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="dense_transformer">Dense Transformer</option>
                <option value="moe_transformer">Mixture of Experts (MoE)</option>
                <option value="state_space_mamba">State-Space (Mamba-2 / DeltaNet)</option>
                <option value="hybrid_transformer_ssm">Hybrid Transformer + SSM</option>
                <option value="vision_transformer">Vision Transformer (ViT)</option>
                <option value="diffusion_dit">Diffusion Transformer (DiT)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="arch-layers"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Transformer / Block Layers
              </label>
              <input
                id="arch-layers"
                type="number"
                min={1}
                max={160}
                value={config.numLayers}
                onChange={(e) => update('numLayers', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="arch-hidden"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Hidden Dimension (d_model)
              </label>
              <input
                id="arch-hidden"
                type="number"
                step={256}
                min={256}
                max={16384}
                value={config.hiddenDim}
                onChange={(e) => update('hiddenDim', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="arch-intermediate"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                FFN Intermediate Dimension
              </label>
              <input
                id="arch-intermediate"
                type="number"
                step={256}
                min={512}
                max={65536}
                value={config.intermediateDim}
                onChange={(e) => update('intermediateDim', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="arch-vocab"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Vocabulary Size
              </label>
              <input
                id="arch-vocab"
                type="number"
                step={1024}
                min={256}
                max={262144}
                value={config.vocabSize}
                onChange={(e) => update('vocabSize', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="arch-heads"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Attention Query Heads
              </label>
              <input
                id="arch-heads"
                type="number"
                min={1}
                max={128}
                value={config.numHeads}
                onChange={(e) => update('numHeads', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="arch-kvheads"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Key/Value Heads (GQA)
              </label>
              <input
                id="arch-kvheads"
                type="number"
                min={1}
                max={128}
                value={config.numKvHeads}
                onChange={(e) => update('numKvHeads', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="arch-attention"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Attention Mechanism
              </label>
              <select
                id="arch-attention"
                value={config.attentionMechanism}
                onChange={(e) => update('attentionMechanism', e.target.value as AttentionMechanism)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="GQA">Grouped-Query Attention (GQA)</option>
                <option value="MHA">Multi-Head Attention (MHA)</option>
                <option value="MLA">Multi-Head Latent Attention (MLA)</option>
                <option value="SlidingWindow">Sliding Window Attention</option>
                <option value="LinearSSM">Linear Recurrent / SSM</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="arch-activation"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Activation &amp; Normalization
              </label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  id="arch-activation"
                  aria-label="Activation Function"
                  value={config.activation}
                  onChange={(e) => update('activation', e.target.value as ActivationType)}
                  className="px-2.5 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  <option value="SwiGLU">SwiGLU</option>
                  <option value="GeGLU">GeGLU</option>
                  <option value="GELU">GELU</option>
                  <option value="SiLU">SiLU</option>
                  <option value="ReLU2">ReLU²</option>
                </select>
                <select
                  aria-label="Normalization Method"
                  value={config.normalization}
                  onChange={(e) => update('normalization', e.target.value as NormType)}
                  className="px-2.5 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  <option value="RMSNorm">RMSNorm</option>
                  <option value="QKNorm+RMSNorm">QK-Norm</option>
                  <option value="LayerNorm">LayerNorm</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="arch-pos"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Positional Encoding &amp; Context
              </label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  id="arch-pos"
                  value={config.positionalEncoding}
                  onChange={(e) => update('positionalEncoding', e.target.value as PositionalEncoding)}
                  className="px-2.5 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  <option value="RoPE">RoPE</option>
                  <option value="YaRN-RoPE">YaRN-RoPE</option>
                  <option value="ALiBi">ALiBi</option>
                  <option value="NoPE">NoPE</option>
                </select>
                <select
                  aria-label="Context Window"
                  value={config.contextLength}
                  onChange={(e) => update('contextLength', Number(e.target.value))}
                  className="px-2.5 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  <option value={4096}>4,096</option>
                  <option value={8192}>8,192</option>
                  <option value={32768}>32,768</option>
                  <option value={65536}>65,536</option>
                  <option value={131072}>131,072</option>
                </select>
              </div>
            </div>

            <div className="flex items-end gap-4 pb-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.tieWordEmbeddings}
                  onChange={(e) => update('tieWordEmbeddings', e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Tie Embeddings</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.isMoE}
                  onChange={(e) => update('isMoE', e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Sparse MoE</span>
              </label>
            </div>
          </div>

          {(config.isMoE || config.family === 'moe_transformer') && (
            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label
                  htmlFor="arch-total-experts"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Total Routed Experts
                </label>
                <input
                  id="arch-total-experts"
                  type="number"
                  min={2}
                  max={256}
                  value={config.totalExperts}
                  onChange={(e) => update('totalExperts', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="arch-active-experts"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Active Experts per Token (Top-K)
                </label>
                <input
                  id="arch-active-experts"
                  type="number"
                  min={1}
                  max={64}
                  value={config.activeExperts}
                  onChange={(e) => update('activeExperts', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          {/* Layer Stack Visual Diagram */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                <Layers className="w-3.5 h-3.5" />
                <span>Executable Layer Topology ({config.numLayers} blocks)</span>
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Total: {formatParams(memory.totalParams)} · Active: {formatParams(memory.activeParams)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="px-2 py-1.5 text-[11px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded">
                Embed [{config.vocabSize.toLocaleString()}×{config.hiddenDim}]
              </div>
              {previewBlocks.slice(0, 6).map((b) => (
                <div
                  key={b.idx}
                  title={`Layer ${b.idx + 1}: ${b.kind}`}
                  className={`px-2 py-1.5 text-[11px] font-mono rounded border ${
                    b.kind === 'SSM'
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                      : b.kind === 'MoE'
                      ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800 text-blue-800 dark:text-blue-200'
                      : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  L{b.idx + 1}·{b.kind}
                </div>
              ))}
              {config.numLayers > 6 && (
                <div className="px-2 py-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  … +{config.numLayers - 6} blocks
                </div>
              )}
              <div className="px-2 py-1.5 text-[11px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded">
                LM Head {config.tieWordEmbeddings ? '(Tied)' : '(Untied)'}
              </div>
            </div>
          </div>

          {/* Simultaneous Owner's Hash Genesis Binding Preview */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                <Fingerprint className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                <span>Simultaneous Model &amp; Owner&apos;s Hash Binding</span>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                UMEP-OWNER-HASH-SHA256-v1
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Generating this model mints its canonical SHA-256 hash at the exact same timestamp as
              the model itself. That hash is permanently bound to{' '}
              <span className="font-mono text-slate-900 dark:text-slate-100">
                {config.ownerId.trim() || '(owner required)'}
              </span>{' '}
              and recorded as the <strong className="font-semibold">Owner&apos;s Hash</strong> across
              the weights artifact, LIN-001 lineage, and CAS-001 ledger.
            </p>
            <div className="px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-[11px] text-slate-700 dark:text-slate-300 break-all">
              <span className="text-slate-500 dark:text-slate-400">Spec Preview Digest: </span>
              {specHashPreview.ownersHash}
            </div>
          </div>
        </div>

        {/* Right: Analytical M5 32 GB & RTX 5070 12 GB Memory Math */}
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-5">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Analytical Memory Math (32 GB M5 MLX &amp; 12 GB RTX 5070)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Estimates are labeled separately from measured runtime profiles. Default macOS Metal cap: ~24 GB (26 GB via sysctl).
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="mem-precision"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Base Checkpoint Precision
              </label>
              <select
                id="mem-precision"
                value={config.basePrecision}
                onChange={(e) => update('basePrecision', e.target.value as WeightPrecision)}
                className="w-full px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="bf16">BF16 (~2.0 B/param)</option>
                <option value="int8">8-bit (~1.06 B/param)</option>
                <option value="mlx_4bit">MLX 4-bit g64 (~0.58 B/param)</option>
                <option value="fp8">FP8 (Blackwell CUDA only)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="mem-method"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Training Method
              </label>
              <select
                id="mem-method"
                value={config.trainingMethod}
                onChange={(e) => update('trainingMethod', e.target.value as TrainingMethod)}
                className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="lora">LoRA (r={config.loraRank})</option>
                <option value="qlora_4bit">QLoRA (4-bit Base)</option>
                <option value="qlora_8bit">QLoRA (8-bit Base)</option>
                <option value="dora">DoRA (Magnitude + Dir)</option>
                <option value="orpo">ORPO (Ref-Free Preference)</option>
                <option value="dpo">DPO (2x Base Ref Model)</option>
                <option value="grpo">GRPO (Group Rollout x4)</option>
                <option value="full_adamw">Full Fine-Tune (AdamW FP32)</option>
                <option value="full_adafactor">Full Fine-Tune (Adafactor)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="mem-seqlen"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Training Seq Len
              </label>
              <select
                id="mem-seqlen"
                value={config.trainSeqLen}
                onChange={(e) => update('trainSeqLen', Number(e.target.value))}
                className="w-full px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value={1024}>1,024</option>
                <option value={2048}>2,048</option>
                <option value={4096}>4,096</option>
                <option value={8192}>8,192</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="mem-numlayers"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Adapted Layers (--num-layers)
              </label>
              <input
                id="mem-numlayers"
                type="number"
                min={1}
                max={config.numLayers}
                value={config.numTrainedLayers}
                onChange={(e) => update('numTrainedLayers', Number(e.target.value))}
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={config.gradCheckpoint}
                onChange={(e) => update('gradCheckpoint', e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>--grad-checkpoint (5-8x less activation RAM)</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={config.maskPrompt}
                onChange={(e) => update('maskPrompt', e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>--mask-prompt</span>
            </label>
          </div>

          {/* Stacked Memory Breakdown Bar */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Estimated Training Peak
              </span>
              <span
                className={`text-lg font-semibold font-mono tabular-nums ${
                  memory.fitsM5Default24Gb
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : memory.fitsM5Sysctl26Gb
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-red-700 dark:text-red-400'
                }`}
              >
                {memory.totalTrainingPeakGb.toFixed(2)} GB
              </span>
            </div>
            <div className="relative h-3 w-full bg-slate-100 dark:bg-slate-800 rounded overflow-hidden flex">
              <div
                style={{ width: pct(memory.weightsGb) }}
                className="bg-blue-700 dark:bg-blue-500 h-full"
                title={`Weights: ${memory.weightsGb} GB`}
              />
              <div
                style={{ width: pct(memory.gradsAndOptGb) }}
                className="bg-indigo-500 h-full"
                title={`Grads + Opt: ${memory.gradsAndOptGb} GB`}
              />
              <div
                style={{ width: pct(memory.activationsGb + memory.fp32LogitsGb) }}
                className="bg-amber-500 h-full"
                title={`Activations + FP32 Logits: ${(memory.activationsGb + memory.fp32LogitsGb).toFixed(2)} GB`}
              />
              <div
                style={{ width: pct(memory.runtimeWorkspaceGb) }}
                className="bg-slate-400 h-full"
                title={`Workspace: ${memory.runtimeWorkspaceGb} GB`}
              />
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400 pt-1">
              <div className="flex justify-between">
                <span>Weights</span>
                <span className="text-slate-900 dark:text-slate-100">{memory.weightsGb.toFixed(2)} GB</span>
              </div>
              <div className="flex justify-between">
                <span>Grads + Opt</span>
                <span className="text-slate-900 dark:text-slate-100">{memory.gradsAndOptGb.toFixed(2)} GB</span>
              </div>
              <div className="flex justify-between">
                <span>Activations</span>
                <span className="text-slate-900 dark:text-slate-100">{memory.activationsGb.toFixed(2)} GB</span>
              </div>
              <div className="flex justify-between">
                <span>FP32 Logits</span>
                <span className="text-slate-900 dark:text-slate-100">{memory.fp32LogitsGb.toFixed(2)} GB</span>
              </div>
              <div className="flex justify-between">
                <span>Metal/CUDA WS</span>
                <span className="text-slate-900 dark:text-slate-100">{memory.runtimeWorkspaceGb.toFixed(2)} GB</span>
              </div>
              <div className="flex justify-between">
                <span>Inf KV Cache</span>
                <span className="text-slate-900 dark:text-slate-100">{memory.kvCacheInferenceGb.toFixed(2)} GB</span>
              </div>
            </div>
          </div>

          {/* Hardware Fit Matrix */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">32 GB Apple M5 (24 GB default cap)</span>
              <span
                className={`font-medium ${
                  memory.fitsM5Default24Gb
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : memory.fitsM5Sysctl26Gb
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-red-700 dark:text-red-400'
                }`}
              >
                {memory.m5Verdict}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Arch RTX 5070 (12 GB GDDR7 VRAM)</span>
              <span
                className={`font-medium ${
                  memory.fitsRtx5070_12Gb
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-700 dark:text-red-400'
                }`}
              >
                {memory.rtx5070Verdict}
              </span>
            </div>
            {memory.recommendCloudOffload && memory.cloudOffloadReason && (
              <div className="mt-2 p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded text-amber-900 dark:text-amber-200">
                <span className="font-semibold">Cloud Burst Recommended: </span>
                {memory.cloudOffloadReason}
              </div>
            )}
          </div>

          {/* Warnings */}
          {validation.warnings.length > 0 && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
              {validation.warnings.map((w, idx) => (
                <p key={idx} className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                  Warning: {w}
                </p>
              ))}
            </div>
          )}

          {/* Generated MLX Command Playbook */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Generated M5 MLX Playbook
              </span>
              <button
                type="button"
                onClick={handleCopyCommand}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
              >
                {copiedCmd ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCmd ? 'Copied' : 'Copy CLI'}</span>
              </button>
            </div>
            <pre className="p-3 text-[11px] font-mono leading-relaxed bg-slate-950 text-slate-100 rounded-md overflow-x-auto">
              {mlxCommand}
            </pre>
          </div>
        </div>
      </div>
      </>
      )}
    </div>
  );
};
