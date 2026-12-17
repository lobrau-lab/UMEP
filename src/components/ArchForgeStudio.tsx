import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  Download,
  GitCompare,
  Layers,
  Plus,
  RotateCcw,
  Scissors,
  Sliders,
  AlertTriangle,
  Fingerprint,
} from 'lucide-react';
import {
  ARCHFORGE_PRESETS,
  CLUSTER_PROFILES,
  DEFAULT_HW_CONSTRAINTS,
  archForgeSpecToArchitectureConfig,
  computeArchSpecHash,
  computeDistillMixPreview,
  computeEffectiveSurgeryStats,
  diffArchForgeSpecs,
  emitLlmForgeBundle,
  estimateClusterTraining,
  filterEnglishAscii,
  formatArchForgeParams,
  formatFlops,
  growLayersSimulation,
  initForgeSurgeryState,
  parseTargetParamBudget,
  pruneHeadsSimulation,
  pruneMlpSimulation,
  restorePrunedSimulation,
  runArchForgeSweep,
  solveForTargetParams,
  specFromArchForgePreset,
  type ArchForgeAttentionPattern,
  type ArchForgeAttentionType,
  type ArchForgeCandidate,
  type ArchForgeHardwareConstraints,
  type ArchForgePosEncoding,
  type ArchForgePresetKey,
  type ArchForgeRopeScaling,
  type ArchForgeSpec,
  type ForgeSurgeryState,
} from '../engine/archforge';
import type { ArchitectureConfig } from '../engine/architecture';

interface ArchForgeStudioProps {
  onLoadIntoDesigner: (config: ArchitectureConfig, sourceSpec: ArchForgeSpec) => void;
}

type StudioSubTab = 'solver' | 'sweep' | 'diff' | 'estimate' | 'emitter';

const QUICK_BUDGETS = ['350M', '1B', '3B', '7B', '13B'];

function triggerFileDownload(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.replace(/\//g, '_');
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const ArchForgeStudio: React.FC<ArchForgeStudioProps> = ({ onLoadIntoDesigner }) => {
  const [subTab, setSubTab] = useState<StudioSubTab>('solver');

  // Solver & Architectural Spec Controls
  const [preset, setPreset] = useState<ArchForgePresetKey>('modern_gqa');
  const [targetInput, setTargetInput] = useState('7B');
  const [maxSeqLen, setMaxSeqLen] = useState(8192);
  const [vocabSize, setVocabSize] = useState(32000);
  const [tieEmbeddings, setTieEmbeddings] = useState<boolean>(false);

  // Modern architectural gap controls
  const [attentionType, setAttentionType] = useState<ArchForgeAttentionType>('gqa');
  const [attentionPattern, setAttentionPattern] = useState<ArchForgeAttentionPattern>('full');
  const [slidingWindowSize, setSlidingWindowSize] = useState(4096);
  const [posEncoding, setPosEncoding] = useState<ArchForgePosEncoding>('rope');
  const [ropeScalingType, setRopeScalingType] = useState<ArchForgeRopeScaling>('none');
  const [ropeScalingFactor, setRopeScalingFactor] = useState(1.0);
  const [qkNorm, setQkNorm] = useState(true);
  const [parallelAttnMlp, setParallelAttnMlp] = useState(false);
  const [attentionSinks, setAttentionSinks] = useState(0);

  // MoE controls
  const [nExperts, setNExperts] = useState(1);
  const [topK, setTopK] = useState(1);
  const [nSharedExperts, setNSharedExperts] = useState(0);

  // Hardware constraints
  const [hw, setHw] = useState<ArchForgeHardwareConstraints>(DEFAULT_HW_CONSTRAINTS);

  // Selected candidate index & Diff comparison spec
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [diffSpecB, setDiffSpecB] = useState<ArchForgeSpec>(() =>
    specFromArchForgePreset('moe_sparse')
  );

  // Sweep targets
  const [sweepInput, setSweepInput] = useState('350M, 1B, 3B, 7B, 13B');

  // Cluster training estimator controls
  const [clusterId, setClusterId] = useState('8x-h100');
  const [targetTokensInput, setTargetTokensInput] = useState('1T');
  const [microBatchSize, setMicroBatchSize] = useState(2);
  const [trainSeqLen, setTrainSeqLen] = useState(4096);
  const [gradCheckpoint, setGradCheckpoint] = useState(true);
  const [zeroStage, setZeroStage] = useState<0 | 1 | 2 | 3>(2);

  // LLM-Forge interactive sandbox controls
  const [distillAlpha, setDistillAlpha] = useState(0.5);
  const [distillTemp, setDistillTemp] = useState(2.0);
  const [sampleText, setSampleText] = useState(
    'Hello from ArchForge v2! Testing ASCII filter: café, 東京, résumé, Δ-loss = 0.014.\nLine 2\tok.'
  );
  const [selectedFileId, setSelectedFileId] = useState('arch-model-py');
  const [suiteFilter, setSuiteFilter] = useState<'ALL' | 'ArchForge' | 'HF & Sharding' | 'LLM-Forge'>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [surgeryState, setSurgeryState] = useState<ForgeSurgeryState>(() =>
    initForgeSurgeryState(specFromArchForgePreset('modern_gqa'))
  );

  // Apply family preset defaults cleanly when preset changes
  const handleSelectPreset = (nextKey: ArchForgePresetKey) => {
    const p = ARCHFORGE_PRESETS[nextKey].defaults;
    setPreset(nextKey);
    setMaxSeqLen(p.max_seq_len);
    setVocabSize(p.vocab_size);
    setTieEmbeddings(p.tie_embeddings);
    setAttentionType(p.attention_type);
    setAttentionPattern(p.attention_pattern);
    setSlidingWindowSize(p.sliding_window_size);
    setPosEncoding(p.pos_encoding);
    setRopeScalingType(p.rope_scaling_type);
    setRopeScalingFactor(p.rope_scaling_factor);
    setQkNorm(p.qk_norm);
    setParallelAttnMlp(p.parallel_attn_mlp);
    setAttentionSinks(p.attention_sinks);
    setNExperts(p.n_experts);
    setTopK(p.top_k);
    setNSharedExperts(p.n_shared_experts);
    setSelectedIdx(0);
  };

  const parsedTarget = useMemo(() => parseTargetParamBudget(targetInput), [targetInput]);

  const solverOptions = useMemo(
    () => ({
      preset,
      maxSeqLen,
      vocabSize,
      tieEmbeddings,
      attentionType,
      attentionPattern,
      slidingWindowSize,
      posEncoding,
      ropeScalingType,
      ropeScalingFactor,
      qkNorm,
      parallelAttnMlp,
      attentionSinks,
      nExperts,
      topK,
      nSharedExperts,
      hwConstraints: hw,
    }),
    [
      preset,
      maxSeqLen,
      vocabSize,
      tieEmbeddings,
      attentionType,
      attentionPattern,
      slidingWindowSize,
      posEncoding,
      ropeScalingType,
      ropeScalingFactor,
      qkNorm,
      parallelAttnMlp,
      attentionSinks,
      nExperts,
      topK,
      nSharedExperts,
      hw,
    ]
  );

  const candidates: ArchForgeCandidate[] = useMemo(() => {
    if (!Number.isFinite(parsedTarget) || parsedTarget < 1_000_000) return [];
    return solveForTargetParams({
      ...solverOptions,
      targetParams: parsedTarget,
      topKResults: 8,
    });
  }, [parsedTarget, solverOptions]);

  const activeCandidate = candidates[selectedIdx] ?? candidates[0] ?? null;
  const activeSpec: ArchForgeSpec = useMemo(
    () => activeCandidate?.spec ?? specFromArchForgePreset(preset),
    [activeCandidate, preset]
  );
  const activeSpecHash = useMemo(() => computeArchSpecHash(activeSpec), [activeSpec]);

  // Reset DynamicLLM surgery masks whenever activeSpec identity changes
  useEffect(() => {
    setSurgeryState(initForgeSurgeryState(activeSpec));
  }, [activeSpecHash, activeSpec]);

  // Sweep ladder
  const sweepRows = useMemo(() => {
    const labels = sweepInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);
    return runArchForgeSweep(labels, solverOptions);
  }, [sweepInput, solverOptions]);

  // Structural Diff
  const diffReport = useMemo(
    () => diffArchForgeSpecs(activeSpec, diffSpecB),
    [activeSpec, diffSpecB]
  );

  // Cluster Training Estimator
  const activeCluster = useMemo(
    () => CLUSTER_PROFILES.find((c) => c.id === clusterId) ?? CLUSTER_PROFILES[3],
    [clusterId]
  );
  const parsedTokens = useMemo(() => {
    const t = parseTargetParamBudget(targetTokensInput);
    return Number.isFinite(t) && t >= 1e6 ? t : 1e12;
  }, [targetTokensInput]);
  const clusterEstimate = useMemo(
    () =>
      estimateClusterTraining(activeSpec, activeCluster, {
        targetTokens: parsedTokens,
        microBatchSize,
        trainSeqLen,
        gradCheckpoint,
        tp: Math.min(hw.tp, activeCluster.gpuCount),
        pp: Math.min(hw.pp, activeCluster.gpuCount),
        zeroStage,
      }),
    [activeSpec, activeCluster, parsedTokens, microBatchSize, trainSeqLen, gradCheckpoint, hw.tp, hw.pp, zeroStage]
  );

  // LLM-Forge Surgery & Bundle Emitter
  const surgeryStats = useMemo(() => computeEffectiveSurgeryStats(surgeryState), [surgeryState]);
  const asciiResult = useMemo(() => filterEnglishAscii(sampleText), [sampleText]);
  const distillPreview = useMemo(
    () => computeDistillMixPreview(distillAlpha, distillTemp),
    [distillAlpha, distillTemp]
  );
  const emittedFiles = useMemo(
    () => emitLlmForgeBundle(activeSpec, distillAlpha, distillTemp, hw),
    [activeSpec, distillAlpha, distillTemp, hw]
  );
  const visibleFiles = useMemo(
    () =>
      suiteFilter === 'ALL'
        ? emittedFiles
        : emittedFiles.filter((f) => f.suite === suiteFilter),
    [emittedFiles, suiteFilter]
  );
  const activeFile =
    visibleFiles.find((f) => f.id === selectedFileId) ?? visibleFiles[0] ?? emittedFiles[0];

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleLoadCandidate = (spec: ArchForgeSpec) => {
    const converted = archForgeSpecToArchitectureConfig(spec);
    onLoadIntoDesigner(converted, spec);
  };

  return (
    <div className="space-y-6" data-testid="archforge-studio">
      {/* Scope & Canonical Reproducibility Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 p-4 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Sliders className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>ArchForge v2 · Analytic Solver, MoE/MLA/SWA Spec &amp; LLM-Forge Emitter</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-3xl">
            Emits validated architecture specifications, Hugging Face configs, safetensors sharding
            plans, and runnable PyTorch/FastAPI code — not pretrained weights, datasets, or safety
            evaluation layers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300">
            <Fingerprint className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span className="text-slate-400">SHA-256:</span>
            <span data-testid="archforge-spec-hash">{activeSpecHash.slice(0, 14)}</span>
          </div>
          <button
            type="button"
            onClick={() => handleLoadCandidate(activeSpec)}
            data-testid="archforge-load-active"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors"
          >
            <span>Load Active Spec into Designer</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Sub-navigation across the 5 ArchForge tools */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        {(
          [
            { id: 'solver', label: 'Target Solver & Topology', icon: Sliders },
            { id: 'sweep', label: 'Family Sweep', icon: Layers },
            { id: 'diff', label: 'Structural Diff', icon: GitCompare },
            { id: 'estimate', label: 'Cluster Memory & Time', icon: Cpu },
            { id: 'emitter', label: 'Code Emitter & Surgery', icon: Code2 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              data-testid={`archforge-subtab-${tab.id}`}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                active
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: TARGET PARAMETER SOLVER & ARCHITECTURAL TOPOLOGY                */}
      {/* ===================================================================== */}
      {subTab === 'solver' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left 5 cols: Solver Parameters & Architectural Gap Switches */}
          <div className="xl:col-span-5 space-y-4">
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Target Parameter Budget &amp; Family
                </h2>
                <span className="text-[11px] font-mono text-slate-500">
                  P ≈ L·(attn + mlp)·d² + B·d
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Architecture Family Preset
                </label>
                <select
                  value={preset}
                  onChange={(e) => handleSelectPreset(e.target.value as ArchForgePresetKey)}
                  data-testid="archforge-preset-select"
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  {Object.values(ARCHFORGE_PRESETS).map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {ARCHFORGE_PRESETS[preset].summary}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Target Params (e.g. 1B, 7B)
                  </label>
                  <input
                    type="text"
                    value={targetInput}
                    onChange={(e) => {
                      setTargetInput(e.target.value);
                      setSelectedIdx(0);
                    }}
                    data-testid="archforge-target-input"
                    className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Max Context (max_seq_len)
                  </label>
                  <select
                    value={maxSeqLen}
                    onChange={(e) => setMaxSeqLen(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    {[1024, 4096, 8192, 16384, 32768, 65536, 131072].map((ctx) => (
                      <option key={ctx} value={ctx}>
                        {ctx.toLocaleString()} tokens
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_BUDGETS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => {
                      setTargetInput(b);
                      setSelectedIdx(0);
                    }}
                    data-testid={`archforge-budget-${b}`}
                    className={`px-2.5 py-1 text-xs font-mono rounded-md border transition-colors ${
                      targetInput.toUpperCase() === b
                        ? 'bg-blue-700 text-white border-blue-700 dark:bg-blue-600 dark:border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>

              {/* Sparse MoE Block */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Sparse MoE Routing (Active vs Total Params)
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {nExperts > 1 ? `${nExperts}E · top-${topK} · +${nSharedExperts} shared` : 'Dense MLP'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Experts</label>
                    <select
                      value={nExperts}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setNExperts(val);
                        if (val === 1) {
                          setTopK(1);
                          setNSharedExperts(0);
                        } else if (topK === 1) {
                          setTopK(2);
                        }
                      }}
                      data-testid="archforge-moe-experts"
                      className="w-full px-2 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      {[1, 4, 8, 16, 32, 64].map((n) => (
                        <option key={n} value={n}>
                          {n === 1 ? '1 (Dense)' : `${n} experts`}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Top-K</label>
                    <select
                      value={topK}
                      disabled={nExperts === 1}
                      onChange={(e) => setTopK(Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-50"
                    >
                      {[1, 2, 4, 6, 8]
                        .filter((k) => k <= nExperts)
                        .map((k) => (
                          <option key={k} value={k}>
                            top-{k}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Shared</label>
                    <select
                      value={nSharedExperts}
                      disabled={nExperts === 1}
                      onChange={(e) => setNSharedExperts(Number(e.target.value))}
                      className="w-full px-2 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-50"
                    >
                      {[0, 1, 2].map((s) => (
                        <option key={s} value={s}>
                          {s} shared
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Attention, Positional & Modern Stability Topology */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Attention, Positional &amp; Stability Topology
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Attention Kernel</label>
                    <select
                      value={attentionType}
                      onChange={(e) => setAttentionType(e.target.value as ArchForgeAttentionType)}
                      data-testid="archforge-attn-type"
                      className="w-full px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      <option value="gqa">GQA / MHA / MQA</option>
                      <option value="mla">MLA (Latent KV Compression)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Layer Pattern</label>
                    <select
                      value={attentionPattern}
                      onChange={(e) =>
                        setAttentionPattern(e.target.value as ArchForgeAttentionPattern)
                      }
                      className="w-full px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      <option value="full">Full Causal Attention</option>
                      <option value="sliding_window">Sliding Window (SWA)</option>
                      <option value="hybrid_alternating">Hybrid 1:1 Alternating</option>
                      <option value="hybrid_5_1">Hybrid 5:1 Local/Global</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Position Encoding</label>
                    <select
                      value={posEncoding}
                      onChange={(e) => setPosEncoding(e.target.value as ArchForgePosEncoding)}
                      className="w-full px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      <option value="rope">RoPE</option>
                      <option value="alibi">ALiBi</option>
                      <option value="learned">Learned Positional</option>
                      <option value="none">NoPE</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">RoPE Scaling</label>
                    <select
                      value={ropeScalingType}
                      disabled={posEncoding !== 'rope'}
                      onChange={(e) => {
                        const next = e.target.value as ArchForgeRopeScaling;
                        setRopeScalingType(next);
                        setRopeScalingFactor(next === 'none' ? 1.0 : 2.0);
                      }}
                      className="w-full px-2 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-50"
                    >
                      <option value="none">None (1x)</option>
                      <option value="linear">Linear Scaling</option>
                      <option value="ntk">NTK-Aware</option>
                      <option value="yarn">YaRN Context Ext.</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-700 dark:text-slate-300">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={qkNorm}
                      onChange={(e) => setQkNorm(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>QK-Norm</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={parallelAttnMlp}
                      onChange={(e) => setParallelAttnMlp(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>Parallel Attn+MLP</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tieEmbeddings}
                      onChange={(e) => setTieEmbeddings(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>Tie Embeddings</span>
                  </label>
                </div>
              </div>

              {/* Hardware Parallelism & Tile Constraints */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Hardware Divisibility Constraints (TP / PP / EP)
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Tensor Parallel</label>
                    <select
                      value={hw.tp}
                      onChange={(e) => setHw((prev) => ({ ...prev, tp: Number(e.target.value) }))}
                      className="w-full px-2 py-1 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      {[1, 2, 4, 8].map((v) => (
                        <option key={v} value={v}>
                          TP={v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Pipeline Parallel</label>
                    <select
                      value={hw.pp}
                      onChange={(e) => setHw((prev) => ({ ...prev, pp: Number(e.target.value) }))}
                      className="w-full px-2 py-1 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      {[1, 2, 4, 8].map((v) => (
                        <option key={v} value={v}>
                          PP={v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Expert Parallel</label>
                    <select
                      value={hw.ep}
                      onChange={(e) => setHw((prev) => ({ ...prev, ep: Number(e.target.value) }))}
                      className="w-full px-2 py-1 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      {[1, 2, 4, 8].map((v) => (
                        <option key={v} value={v}>
                          EP={v}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right 7 cols: Ranked Candidates Table + Selected Spec Breakdown */}
          <div className="xl:col-span-7 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Top-K Solved Architecture Candidates
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Exact PyTorch tensor parameter recount ranked by relative budget error (%).
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {candidates.length} valid
                </span>
              </div>

              {candidates.length === 0 ? (
                <div className="p-6 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    No valid candidates match the current target budget and TP/EP constraints. Try
                    relaxing TP/EP or adjusting the target budget.
                  </span>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-slate-950 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-3 py-2">#</th>
                        <th className="px-3 py-2">Total / Active</th>
                        <th className="px-3 py-2">Err %</th>
                        <th className="px-3 py-2">d_model</th>
                        <th className="px-3 py-2">L</th>
                        <th className="px-3 py-2">H / KV</th>
                        <th className="px-3 py-2">FFN</th>
                        <th className="px-3 py-2">KV GiB</th>
                        <th className="px-3 py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums">
                      {candidates.map((c, idx) => {
                        const isSelected = idx === (activeCandidate ? selectedIdx : -1);
                        return (
                          <tr
                            key={c.specHash + idx}
                            onClick={() => setSelectedIdx(idx)}
                            data-testid={`archforge-candidate-${idx}`}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-blue-50/70 dark:bg-blue-950/30'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <td className="px-3 py-2 text-slate-500">{c.rank}</td>
                            <td className="px-3 py-2 font-semibold text-slate-900 dark:text-slate-100">
                              {formatArchForgeParams(c.exactParams)}
                              {c.breakdown.is_moe && (
                                <span className="ml-1 text-[11px] font-normal text-blue-700 dark:text-blue-400">
                                  ({formatArchForgeParams(c.activeParams)} act)
                                </span>
                              )}
                            </td>
                            <td
                              className={`px-3 py-2 ${
                                c.relErrorPct < 1.5
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {c.relErrorPct.toFixed(2)}%
                            </td>
                            <td className="px-3 py-2">{c.spec.d_model}</td>
                            <td className="px-3 py-2">{c.spec.n_layers}</td>
                            <td className="px-3 py-2">
                              {c.spec.n_heads}/{c.spec.n_kv_heads}
                            </td>
                            <td className="px-3 py-2">
                              {c.breakdown.is_moe ? c.spec.expert_d_ff : c.spec.d_ff}
                            </td>
                            <td className="px-3 py-2">
                              {c.resources.kvCacheBf16MaxCtxGb.toFixed(2)}
                            </td>
                            <td className="px-3 py-2 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDiffSpecB(c.spec);
                                }}
                                className="mr-2 font-sans text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 underline"
                              >
                                Pin Diff B
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleLoadCandidate(c.spec);
                                }}
                                data-testid={`archforge-load-candidate-${idx}`}
                                className="font-sans text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                              >
                                Load
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Active Candidate Breakdown & Validation */}
            {activeCandidate && (
              <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Selected Candidate Breakdown · {activeCandidate.spec.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {activeCandidate.spec.attention_type.toUpperCase()} ·{' '}
                      {activeCandidate.spec.attention_pattern} · {activeCandidate.spec.pos_encoding}
                      {activeCandidate.spec.rope_scaling_type !== 'none'
                        ? ` (${activeCandidate.spec.rope_scaling_type} ${activeCandidate.spec.rope_scaling_factor}x)`
                        : ''}{' '}
                      · init: {activeCandidate.spec.init_strategy}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>All Invariants Verified</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                    <div className="text-[11px] font-sans text-slate-500">Total / Active</div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {formatArchForgeParams(activeCandidate.exactParams)} /{' '}
                      {formatArchForgeParams(activeCandidate.activeParams)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                    <div className="text-[11px] font-sans text-slate-500">BF16 / AdamW</div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {activeCandidate.resources.bf16WeightGb.toFixed(1)} /{' '}
                      {activeCandidate.resources.fullFinetuneAdamGb.toFixed(0)} GiB
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                    <div className="text-[11px] font-sans text-slate-500">
                      KV Cache @{activeCandidate.spec.max_seq_len.toLocaleString()}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {activeCandidate.resources.kvCacheBf16MaxCtxGb.toFixed(2)} GiB
                      {activeCandidate.resources.kvCacheSavingsPct > 1 && (
                        <span className="ml-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                          (-{activeCandidate.resources.kvCacheSavingsPct.toFixed(0)}%)
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                    <div className="text-[11px] font-sans text-slate-500">Train / Infer FLOPs</div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {formatFlops(activeCandidate.resources.trainFlopsPerToken)}
                    </div>
                  </div>
                </div>

                {activeCandidate.validation.warnings.length > 0 && (
                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 space-y-1">
                    {activeCandidate.validation.warnings.map((w, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300"
                      >
                        <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span>{w}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: ARCHFORGE SWEEP (FAMILY SCALING LADDER)                         */}
      {/* ===================================================================== */}
      {subTab === 'sweep' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                archforge sweep — Matched Architecture Scaling Family
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Solves an entire family ladder under the active preset ({preset}), MoE/MLA topology,
                and TP={hw.tp}/EP={hw.ep} constraints in one pass.
              </p>
            </div>
            <div className="w-full sm:w-80">
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Comma-Separated Parameter Ladder
              </label>
              <input
                type="text"
                value={sweepInput}
                onChange={(e) => setSweepInput(e.target.value)}
                data-testid="archforge-sweep-input"
                className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-950 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-2.5">Target</th>
                  <th className="px-4 py-2.5">Solved Total / Active</th>
                  <th className="px-4 py-2.5">Err %</th>
                  <th className="px-4 py-2.5">Shape (d × L × H/KV × FFN)</th>
                  <th className="px-4 py-2.5">BF16 GiB</th>
                  <th className="px-4 py-2.5">KV GiB</th>
                  <th className="px-4 py-2.5">Train FLOPs/tok</th>
                  <th className="px-4 py-2.5">Spec SHA</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums">
                {sweepRows.map((row) => (
                  <tr key={row.label}>
                    <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-slate-100">
                      {row.label}
                    </td>
                    {row.candidate ? (
                      <>
                        <td className="px-4 py-2.5">
                          {formatArchForgeParams(row.candidate.exactParams)}
                          {row.candidate.breakdown.is_moe && (
                            <span className="text-blue-700 dark:text-blue-400">
                              {' '}
                              / {formatArchForgeParams(row.candidate.activeParams)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-emerald-700 dark:text-emerald-400">
                          {row.candidate.relErrorPct.toFixed(2)}%
                        </td>
                        <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                          {row.candidate.spec.d_model} × {row.candidate.spec.n_layers} ×{' '}
                          {row.candidate.spec.n_heads}/{row.candidate.spec.n_kv_heads} ×{' '}
                          {row.candidate.breakdown.is_moe
                            ? row.candidate.spec.expert_d_ff
                            : row.candidate.spec.d_ff}
                        </td>
                        <td className="px-4 py-2.5">
                          {row.candidate.resources.bf16WeightGb.toFixed(2)}
                        </td>
                        <td className="px-4 py-2.5">
                          {row.candidate.resources.kvCacheBf16MaxCtxGb.toFixed(2)}
                        </td>
                        <td className="px-4 py-2.5">
                          {formatFlops(row.candidate.resources.trainFlopsPerToken)}
                        </td>
                        <td className="px-4 py-2.5 text-slate-500">
                          {row.candidate.specHash.slice(0, 10)}
                        </td>
                        <td className="px-4 py-2.5 text-right whitespace-nowrap font-sans">
                          <button
                            type="button"
                            onClick={() => {
                              setDiffSpecB(row.candidate!.spec);
                              setSubTab('diff');
                            }}
                            className="mr-3 text-[11px] text-slate-600 dark:text-slate-400 hover:underline"
                          >
                            Diff vs Active
                          </button>
                          <button
                            type="button"
                            onClick={() => handleLoadCandidate(row.candidate!.spec)}
                            className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            Load
                          </button>
                        </td>
                      </>
                    ) : (
                      <td colSpan={8} className="px-4 py-2.5 font-sans text-amber-700">
                        No valid candidate under current constraints.
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: ARCHFORGE DIFF (STRUCTURAL ARCHITECTURE COMPARISON)             */}
      {/* ===================================================================== */}
      {subTab === 'diff' && (
        <div className="space-y-4">
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                archforge diff — Structural Architecture Delta
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Comparing Active Spec A ({diffReport.specAName}) against Baseline Spec B (
                {diffReport.specBName}).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-500">Compare vs Preset B:</label>
              <select
                value={diffSpecB.family}
                onChange={(e) =>
                  setDiffSpecB(specFromArchForgePreset(e.target.value as ArchForgePresetKey))
                }
                className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                {Object.values(ARCHFORGE_PRESETS).map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono tabular-nums">
            <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="text-[11px] font-sans text-slate-500">Δ Total Parameters</div>
              <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {diffReport.totalParamsDelta >= 0 ? '+' : ''}
                {formatArchForgeParams(Math.abs(diffReport.totalParamsDelta))} (
                {diffReport.totalParamsRatio.toFixed(2)}x)
              </div>
            </div>
            <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="text-[11px] font-sans text-slate-500">Δ Active Parameters</div>
              <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {diffReport.activeParamsDelta >= 0 ? '+' : '-'}
                {formatArchForgeParams(Math.abs(diffReport.activeParamsDelta))}
              </div>
            </div>
            <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="text-[11px] font-sans text-slate-500">Δ KV Cache (Max Ctx)</div>
              <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {diffReport.kvCacheDeltaGb >= 0 ? '+' : ''}
                {diffReport.kvCacheDeltaGb.toFixed(2)} GiB
              </div>
            </div>
            <div className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="text-[11px] font-sans text-slate-500">Canonical Identity</div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {diffReport.identical ? 'IDENTICAL SHA-256' : 'DIVERGENT SPECS'}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-950 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-2">Field</th>
                  <th className="px-4 py-2">Spec A ({diffReport.hashA.slice(0, 8)})</th>
                  <th className="px-4 py-2">Spec B ({diffReport.hashB.slice(0, 8)})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono">
                {diffReport.fields.map((row) => (
                  <tr
                    key={row.field}
                    className={
                      row.changed ? 'bg-amber-50/50 dark:bg-amber-950/20' : ''
                    }
                  >
                    <td className="px-4 py-2 font-sans font-medium text-slate-700 dark:text-slate-300">
                      {row.field}
                    </td>
                    <td className="px-4 py-2 text-slate-900 dark:text-slate-100">{row.aValue}</td>
                    <td className="px-4 py-2 text-slate-900 dark:text-slate-100">{row.bValue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: CLUSTER ACTIVATION MEMORY & TIME-TO-TRAIN ESTIMATOR             */}
      {/* ===================================================================== */}
      {subTab === 'estimate' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              archforge estimate — Cluster Memory &amp; Wall-Clock
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Target Hardware Cluster
              </label>
              <select
                value={clusterId}
                onChange={(e) => setClusterId(e.target.value)}
                data-testid="archforge-cluster-select"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                {CLUSTER_PROFILES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label} ({c.bf16TflopsPerGpu} TFLOPs/GPU)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Training Tokens
                </label>
                <input
                  type="text"
                  value={targetTokensInput}
                  onChange={(e) => setTargetTokensInput(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  ZeRO Sharding Stage
                </label>
                <select
                  value={zeroStage}
                  onChange={(e) => setZeroStage(Number(e.target.value) as 0 | 1 | 2 | 3)}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value={0}>ZeRO-0 (DDP)</option>
                  <option value={1}>ZeRO-1 (Optimizer)</option>
                  <option value={2}>ZeRO-2 (Opt + Grads)</option>
                  <option value={3}>ZeRO-3 / FSDP (Full)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Micro-Batch Size (B)
                </label>
                <input
                  type="number"
                  min={1}
                  max={64}
                  value={microBatchSize}
                  onChange={(e) => setMicroBatchSize(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Train Seq Len (T)
                </label>
                <select
                  value={trainSeqLen}
                  onChange={(e) => setTrainSeqLen(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  {[512, 1024, 2048, 4096, 8192, 16384].map((len) => (
                    <option key={len} value={len}>
                      {len.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={gradCheckpoint}
                onChange={(e) => setGradCheckpoint(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Enable Activation Gradient Checkpointing</span>
            </label>
          </div>

          <div className="lg:col-span-7 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Analytical Memory &amp; Time-to-Train Projection
              </h3>
              <span
                className={`text-xs font-semibold ${
                  clusterEstimate.fitsClusterVram
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {clusterEstimate.fitsClusterVram ? 'FITS GPU VRAM' : 'EXCEEDS GPU VRAM'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono tabular-nums">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                <div className="text-[11px] font-sans text-slate-500">Wall-Clock Time</div>
                <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1">
                  {clusterEstimate.wallClockDays >= 1
                    ? `${clusterEstimate.wallClockDays.toFixed(1)} days`
                    : `${clusterEstimate.wallClockHours.toFixed(1)} hrs`}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                <div className="text-[11px] font-sans text-slate-500">Total GPU-Hours</div>
                <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1">
                  {Math.round(clusterEstimate.gpuHours).toLocaleString()} h
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                <div className="text-[11px] font-sans text-slate-500">Effective TFLOPs</div>
                <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1">
                  {clusterEstimate.effectiveClusterTflops.toFixed(0)} TF/s
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                <div className="text-[11px] font-sans text-slate-500">Weights+Opt / GPU</div>
                <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1">
                  {clusterEstimate.weightsAndOptPerGpuGb.toFixed(1)} GiB
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                <div className="text-[11px] font-sans text-slate-500">Activations (Ckpt / No)</div>
                <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1">
                  {clusterEstimate.activationsWithCkptPerGpuGb.toFixed(1)} /{' '}
                  {clusterEstimate.activationsNoCkptPerGpuGb.toFixed(1)} GiB
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                <div className="text-[11px] font-sans text-slate-500">Peak VRAM / GPU</div>
                <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1">
                  {clusterEstimate.peakPerGpuGb.toFixed(1)} / {activeCluster.vramPerGpuGb} GiB
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              {clusterEstimate.recommendedAction}
            </p>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 5: CODE BUNDLE EMITTER & LLM-FORGE DYNAMIC SURGERY SANDBOX         */}
      {/* ===================================================================== */}
      {subTab === 'emitter' && (
        <div className="space-y-6">
          {/* Interactive DynamicLLM Surgery, Distillation & ASCII Filter Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Surgery & Layer Growth Sandbox */}
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  LLM-Forge Dynamic Surgery · ops.py Live Sandbox
                </h3>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  L={surgeryStats.currentLayers} (+{surgeryStats.grownLayers})
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSurgeryState((s) => pruneHeadsSimulation(s, 0.25))}
                  data-testid="forge-prune-heads"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-lg"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Prune Heads (-25%)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSurgeryState((s) => pruneMlpSimulation(s, 0.25))}
                  data-testid="forge-prune-mlp"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-lg"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Prune MLP (-25%)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSurgeryState((s) => growLayersSimulation(s, 1))}
                  data-testid="forge-grow-layer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/50 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Grow +1 Layer</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSurgeryState((s) => restorePrunedSimulation(s))}
                  data-testid="forge-restore-masks"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 rounded-lg"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore Masks</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-xs">
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                  <div className="text-[11px] font-sans text-slate-500">Active Heads</div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {surgeryStats.activeHeadsPct.toFixed(0)}% ({surgeryStats.activeHeads}/
                    {surgeryStats.totalHeads})
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                  <div className="text-[11px] font-sans text-slate-500">Active MLP</div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {surgeryStats.activeNeuronsPct.toFixed(0)}%
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
                  <div className="text-[11px] font-sans text-slate-500">Effective Params</div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatArchForgeParams(surgeryStats.effectiveActiveParams)}
                  </div>
                </div>
              </div>

              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                Last op: {surgeryState.operationsLog[0]}
              </div>
            </div>

            {/* Distillation & ASCII English Filter Preview */}
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Distillation (distill.py) &amp; ASCII Filter (tokenizer.py)
              </h3>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-500">KD Alpha</span>
                    <span className="font-mono">{distillAlpha.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={distillAlpha}
                    onChange={(e) => setDistillAlpha(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-500">Temperature (T)</span>
                    <span className="font-mono">{distillTemp.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={6.0}
                    step={0.5}
                    value={distillTemp}
                    onChange={(e) => setDistillTemp(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>
              <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-700 dark:text-slate-300 truncate">
                {distillPreview.formula}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>CharTokenizer.filter_english (Printable ASCII heuristic)</span>
                  <span className="font-mono">
                    kept {asciiResult.keptChars}/{asciiResult.inputChars} (
                    {asciiResult.retentionPct.toFixed(0)}%)
                  </span>
                </div>
                <input
                  type="text"
                  value={sampleText}
                  onChange={(e) => setSampleText(e.target.value)}
                  className="w-full px-2.5 py-1 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
                <div className="px-2.5 py-1 text-[11px] font-mono text-emerald-800 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-lg truncate">
                  Output: {asciiResult.filtered}
                </div>
              </div>
            </div>
          </div>

          {/* Self-Contained Code & Artifact Bundle Viewer */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Runnable Bundle Emitter · model.py · train.py · hf/config.json · shards.json · llmforge/*
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeFile?.description}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {(['ALL', 'ArchForge', 'HF & Sharding', 'LLM-Forge'] as const).map((suite) => (
                  <button
                    key={suite}
                    type="button"
                    onClick={() => setSuiteFilter(suite)}
                    className={`px-2 py-1 text-[11px] font-medium rounded-md border ${
                      suiteFilter === suite
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {suite}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 p-2 space-y-1 bg-slate-50/60 dark:bg-slate-950/40">
                {visibleFiles.map((file) => {
                  const isCurrent = activeFile?.id === file.id;
                  return (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => setSelectedFileId(file.id)}
                      data-testid={`emitter-file-${file.id}`}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-center justify-between ${
                        isCurrent
                          ? 'bg-blue-700 text-white dark:bg-blue-600'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="font-mono truncate">{file.path}</span>
                      <span
                        className={`text-[10px] ml-2 shrink-0 ${
                          isCurrent ? 'text-blue-100' : 'text-slate-400'
                        }`}
                      >
                        {file.suite}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-9 flex flex-col">
                <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950">
                  <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-200">
                    {activeFile?.path}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => activeFile && handleCopyText(activeFile.id, activeFile.content)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {copiedId === activeFile?.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        activeFile && triggerFileDownload(activeFile.path, activeFile.content)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white rounded-md"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
                <pre
                  data-testid="emitter-code-viewer"
                  className="p-4 text-[11px] leading-relaxed font-mono text-slate-800 dark:text-slate-200 bg-slate-50/30 dark:bg-slate-950 overflow-x-auto max-h-[460px] overflow-y-auto"
                >
                  <code>{activeFile?.content}</code>
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
