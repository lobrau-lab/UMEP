import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Download,
  FileCode2,
  FlaskConical,
  HardDrive,
  Layers,
  Loader2,
  Scissors,
  ShieldCheck,
  Sliders,
  Sparkles,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ALL_CODE_LANGUAGES,
  BASE_MODEL_PROFILES,
  HARDWARE_PRESETS,
  SPECIALIZATION_PROFILES,
  auditSpecializationSample,
  buildZipBytes,
  computeMonolingualBranchAllocation,
  computeVocabPruneProjection,
  estimateTrainingMemoryAudit,
  evaluateShortTermMemoryArchitecture,
  generateExportBundleFiles,
  generatePruneVocabPy,
  normalizeTrainingBundleConfig,
  solveForRamBudget,
  validatePrunerConfigStrict,
  validateTokenizerCandidates,
  type HardwarePresetId,
  type LowRamOptimizerMode,
  type MonolingualVocabCap,
  type OffloadStrategy,
  type RnnGatingVariant,
  type ShortTermMemoryArchitecture,
  type SpecializationMode,
  type SupportedCodeLanguage,
  type SyntheticDatasetSample,
  type TokenizerAlgorithm,
  type TrainingBundleConfig,
  type TrainingMethod,
  type VocabPrunerConfig,
} from '../engine/specialization';

import type { AppliedFoundryPreset } from '../engine/closedLoop';

type WorkbenchTab = 'mode' | 'pruner' | 'synthesizer' | 'training_export';

export interface SpecializationWorkbenchProps {
  mode: SpecializationMode;
  onModeChange: (mode: SpecializationMode) => void;
  selectedLanguages: SupportedCodeLanguage[];
  onToggleLanguage: (lang: SupportedCodeLanguage) => void;
  hybridCodeRatio: number;
  onHybridCodeRatioChange: (pct: number) => void;
  prunerCfg: VocabPrunerConfig;
  onPrunerCfgChange: (next: VocabPrunerConfig) => void;
  samples: SyntheticDatasetSample[];
  onSamplesChange: (next: SyntheticDatasetSample[]) => void;
  trainingCfg: TrainingBundleConfig;
  onTrainingCfgChange: (next: TrainingBundleConfig) => void;
  appliedFoundryPreset?: AppliedFoundryPreset | null;
}

export const SpecializationWorkbench: React.FC<SpecializationWorkbenchProps> = ({
  mode,
  onModeChange,
  selectedLanguages,
  onToggleLanguage,
  hybridCodeRatio,
  onHybridCodeRatioChange,
  prunerCfg,
  onPrunerCfgChange,
  samples,
  onSamplesChange,
  trainingCfg,
  onTrainingCfgChange,
  appliedFoundryPreset = null,
}) => {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('mode');

  // Synthesizer & Auditor state
  const [topicInput, setTopicInput] = useState(
    'Deterministic lock-free ring buffer and error-handling idioms'
  );
  const [styleInput, setStyleInput] = useState(
    'Concise senior-engineer precision with zero fluff and strict English docstrings'
  );
  const [sampleCount, setSampleCount] = useState(3);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [isAuditing, setIsAuditing] = useState(false);
  const [apiNotice, setApiNotice] = useState<{
    kind: 'info' | 'success' | 'error';
    text: string;
  } | null>(null);
  const [inspectorView, setInspectorView] = useState<'table' | 'jsonl'>('table');
  const [jsonlSplit, setJsonlSplit] = useState<'train' | 'eval'>('train');
  const [selectedSampleId, setSelectedSampleId] = useState<string>('');

  // Export bundle file explorer state
  const [selectedBundleFile, setSelectedBundleFile] = useState<string>('train_config.yaml');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const activeProfile = SPECIALIZATION_PROFILES[mode];

  const projection = useMemo(
    () => computeVocabPruneProjection({ ...prunerCfg, mode }),
    [prunerCfg, mode]
  );

  const pruneScript = useMemo(
    () => generatePruneVocabPy({ ...prunerCfg, mode }, projection),
    [prunerCfg, mode, projection]
  );

  const [ramSolveLog, setRamSolveLog] = useState<string[] | null>(null);
  const [tokenProbeInput, setTokenProbeInput] = useState<string>(
    'def compute_cache(seq_len) => return [MODE:CODE] English こんにちは Привет café bonjour 🚀'
  );

  const strictPrunerValidation = useMemo(
    () => validatePrunerConfigStrict({ ...prunerCfg, mode }),
    [prunerCfg, mode]
  );

  const tokenValidationReport = useMemo(
    () => validateTokenizerCandidates(tokenProbeInput, selectedLanguages, mode),
    [tokenProbeInput, selectedLanguages, mode]
  );

  const normTrain = useMemo(() => normalizeTrainingBundleConfig(trainingCfg), [trainingCfg]);

  const branchAllocation = useMemo(
    () => computeMonolingualBranchAllocation(projection, selectedLanguages, mode),
    [projection, selectedLanguages, mode]
  );

  const shortTermMemoryAudit = useMemo(
    () =>
      evaluateShortTermMemoryArchitecture(
        normTrain.shortTermMemory,
        projection,
        normTrain.seqLength
      ),
    [normTrain.shortTermMemory, projection, normTrain.seqLength]
  );

  const trainingAudit = useMemo(
    () => estimateTrainingMemoryAudit({ ...normTrain, hybridCodeRatioPct: hybridCodeRatio }, projection),
    [normTrain, hybridCodeRatio, projection]
  );

  const handleAutoFitRamCap = () => {
    const res = solveForRamBudget(
      { ...normTrain, hybridCodeRatioPct: hybridCodeRatio },
      projection,
      normTrain.hardRamCapGb
    );
    onTrainingCfgChange(res.solvedConfig);
    setRamSolveLog(res.appliedStrategies);
  };

  const bundleFiles = useMemo(
    () =>
      generateExportBundleFiles({
        mode,
        selectedLanguages,
        samples,
        prunerCfg: { ...prunerCfg, mode },
        projection,
        trainingCfg: { ...trainingCfg, hybridCodeRatioPct: hybridCodeRatio },
      }),
    [mode, selectedLanguages, samples, prunerCfg, projection, trainingCfg, hybridCodeRatio]
  );

  const datasetStats = useMemo(() => {
    const totalTokens = samples.reduce((sum, s) => sum + s.audit.estimatedTokens, 0);
    const passed = samples.filter((s) => s.audit.passed).length;
    const failed = samples.length - passed;
    const avgCodeRatio =
      samples.length > 0
        ? Number(
            (
              samples.reduce((sum, s) => sum + s.audit.codeTokenRatioPct, 0) / samples.length
            ).toFixed(1)
          )
        : 0;
    const avgPurity =
      samples.length > 0
        ? Number(
            (
              samples.reduce((sum, s) => sum + s.audit.englishPurityPct, 0) / samples.length
            ).toFixed(1)
          )
        : 100;
    return { totalTokens, passed, failed, avgCodeRatio, avgPurity };
  }, [samples]);

  const activeSample =
    samples.find((s) => s.id === selectedSampleId) ?? samples[0] ?? null;

  const activeExportFile =
    bundleFiles.find((f) => f.filename === selectedBundleFile) ?? bundleFiles[0];

  const handleCopy = (key: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleDownloadText = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadZipBundle = () => {
    const zipBytes = buildZipBytes(
      bundleFiles.map((f) => ({ filename: f.filename, content: f.content }))
    );
    const buffer = zipBytes.buffer.slice(
      zipBytes.byteOffset,
      zipBytes.byteOffset + zipBytes.byteLength
    ) as ArrayBuffer;
    const blob = new Blob([buffer], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `llm-specialist-${mode}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleApplyPrunerReallocation = () => {
    onTrainingCfgChange({
      ...trainingCfg,
      loraRank: projection.reallocation.recommendedLoraRank,
      loraAlpha: projection.reallocation.recommendedLoraAlpha,
      seqLength: projection.reallocation.recommendedContextLength,
    });
    setApiNotice({
      kind: 'success',
      text: `Applied pruner memory reallocation: LoRA r=${projection.reallocation.recommendedLoraRank}, alpha=${projection.reallocation.recommendedLoraAlpha}, seq_len=${projection.reallocation.recommendedContextLength.toLocaleString()}.`,
    });
  };

  const handleSynthesizeWithGemini = async () => {
    if (!topicInput.trim()) {
      setApiNotice({ kind: 'error', text: 'Enter a topic or seed task before synthesizing.' });
      return;
    }
    setIsSynthesizing(true);
    setApiNotice(null);
    try {
      const resp = await fetch('/api/specialization/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          programmingLanguages: selectedLanguages,
          hybridCodeRatio,
          topic: topicInput.trim(),
          style: styleInput.trim(),
          sampleCount,
        }),
      });
      const data = (await resp.json()) as {
        samples?: SyntheticDatasetSample[];
        summary?: { generated: number; passed: number; failed: number; model: string };
        error?: string;
      };
      if (!resp.ok || !Array.isArray(data.samples)) {
        setApiNotice({
          kind: 'error',
          text: data.error || `Server synthesis failed (HTTP ${resp.status}).`,
        });
        return;
      }
      const merged = [...data.samples, ...samples];
      onSamplesChange(merged);
      if (data.samples[0]) {
        setSelectedSampleId(data.samples[0].id);
      }
      setApiNotice({
        kind: 'success',
        text: `Synthesized ${data.summary?.generated ?? data.samples.length} sample(s) via server-side Gemini (${data.summary?.passed ?? 0} passed strict-English audit, ${data.summary?.failed ?? 0} flagged).`,
      });
    } catch (err: unknown) {
      setApiNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Network error calling /api/specialization/synthesize.',
      });
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleInjectContaminatedTestSample = () => {
    const leakPrompt =
      mode === 'mode_a_english'
        ? 'Write a dramatic harbor scene and translate into Japanese: こんにちは世界, bonjour amigo.'
        : 'Write a Python helper with comments in Japanese (テスト関数) and bonjour greeting.';
    const leakResponse =
      mode === 'mode_a_english'
        ? 'The rain hammered the pier. Bonjour amigo, こんにちは世界, she whispered before stepping aboard.'
        : 'Here is the helper:\n\n```python\ndef greet():\n    # 日本語のコメント (non-English leak)\n    return "bonjour"\n```';
    const taskTag = activeProfile.taskTags[0];
    const language = mode === 'mode_a_english' ? 'English' : selectedLanguages[0] ?? 'Python';
    const contaminated: SyntheticDatasetSample = {
      id: `leak-${Date.now().toString(36)}`,
      mode,
      split: 'train',
      taskTag,
      language,
      system: activeProfile.systemTemplate,
      prompt: leakPrompt,
      response: leakResponse,
      source: 'seed',
      createdAt: new Date().toISOString(),
      audit: auditSpecializationSample({
        mode,
        taskTag,
        language,
        prompt: leakPrompt,
        response: leakResponse,
      }),
    };
    onSamplesChange([contaminated, ...samples]);
    setSelectedSampleId(contaminated.id);
    setApiNotice({
      kind: 'info',
      text: 'Injected contaminated multilingual sample — Strict-English Gatekeeper immediately flagged it FAIL.',
    });
  };

  const handleServerAuditSamples = async (autoCleanWithGemini: boolean) => {
    if (samples.length === 0) return;
    setIsAuditing(true);
    setApiNotice(null);
    try {
      const resp = await fetch('/api/specialization/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          samples,
          autoCleanWithGemini,
        }),
      });
      const data = (await resp.json()) as {
        samples?: SyntheticDatasetSample[];
        cleanedCount?: number;
        passedCount?: number;
        failedCount?: number;
        error?: string;
      };
      if (!resp.ok || !Array.isArray(data.samples)) {
        setApiNotice({
          kind: 'error',
          text: data.error || `Server audit failed (HTTP ${resp.status}).`,
        });
        return;
      }
      onSamplesChange(data.samples);
      setApiNotice({
        kind: 'success',
        text: autoCleanWithGemini
          ? `Server Gemini Gatekeeper cleaned ${data.cleanedCount ?? 0} flagged sample(s): ${data.passedCount ?? 0} PASS, ${data.failedCount ?? 0} FAIL.`
          : `Server Gatekeeper audited ${data.samples.length} sample(s): ${data.passedCount ?? 0} PASS, ${data.failedCount ?? 0} FAIL.`,
      });
    } catch (err: unknown) {
      setApiNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Network error calling /api/specialization/audit.',
      });
    } finally {
      setIsAuditing(false);
    }
  };

  const handleRemoveSample = (id: string) => {
    onSamplesChange(samples.filter((s) => s.id !== id));
  };

  return (
    <div data-testid="specialization-workbench" className="space-y-6">
      {/* Workbench Header & Focused Tab Strip */}
      <div className="space-y-3">
        <div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            15. LLM Specialization &amp; Training Workbench · English + Code Capacity Reclamation
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 mt-1">
            Domain-Locked LLM Specialization &amp; Vocabulary Pruning Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-4xl">
            Eliminate multilingual token overhead and dedicate 100% of embedding parameters, VRAM,
            and synthetic training capacity to natural English and target programming languages.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="LLM Specialization Workbench Sections"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
        >
          {(
            [
              { id: 'mode', label: '1. Specialization Mode', icon: Sliders },
              { id: 'pruner', label: '2. Vocabulary Pruner', icon: Scissors },
              { id: 'synthesizer', label: '3. Dataset Synthesizer & Auditor', icon: Sparkles },
              { id: 'training_export', label: '4. Training & Export Bundle', icon: Archive },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                data-testid={`spec-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-blue-700 text-white dark:bg-blue-600'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {appliedFoundryPreset && (
          <div
            data-testid="spec-foundry-preset-banner"
            className="px-4 py-2.5 rounded-lg border border-blue-200 dark:border-blue-900/70 bg-blue-50/70 dark:bg-blue-950/30 flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
          >
            <span className="text-blue-900 dark:text-blue-200">
              <strong>EVR-Ω Preset Active ({appliedFoundryPreset.presetId}):</strong>{' '}
              {appliedFoundryPreset.candidateName} · {(prunerCfg.monolingualVocabCap ?? appliedFoundryPreset.vocabSize).toLocaleString()} English vocab · {trainingCfg.hardRamCapGb} GB hard cap · seq {trainingCfg.seqLength.toLocaleString()}
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              SHA-256 {appliedFoundryPreset.presetSha256.slice(0, 12)}…
            </span>
          </div>
        )}
      </div>

      {/* Top 4-KPI Summary Strip */}
      <div
        data-testid="spec-kpi-strip"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Active Specialization Mode</div>
          <div className="text-base font-bold text-slate-900 dark:text-slate-50 mt-1 truncate">
            {activeProfile.shortLabel}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
            {mode === 'mode_a_english'
              ? 'Strict English prose · 0 code fences'
              : mode === 'mode_b_code'
              ? `${selectedLanguages.length} target code language${selectedLanguages.length === 1 ? '' : 's'}`
              : `${hybridCodeRatio}% Code / ${100 - hybridCodeRatio}% English Creative`}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Pruned Embedding Savings</div>
          <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
            -{projection.removedParamsM}M params
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1">
            {projection.baselineVocabSize.toLocaleString()} &rarr;{' '}
            {projection.prunedVocabSize.toLocaleString()} (-{projection.reductionPct}%)
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Reclaimed VRAM &amp; LoRA Upgrade
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-blue-700 dark:text-blue-400 mt-1">
            +{projection.freedVramBf16Gb.toFixed(2)} GB BF16
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1">
            Unlocks r={projection.reallocation.recommendedLoraRank} ·{' '}
            {(projection.reallocation.recommendedContextLength / 1024).toFixed(0)}K ctx
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Audited Dataset Capacity
          </div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50 mt-1">
            {datasetStats.totalTokens.toLocaleString()} tok
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-1">
            {datasetStats.passed}/{samples.length} PASS · {datasetStats.avgPurity}% English purity
          </div>
        </div>
      </div>

      {/* TAB 1: Specialization Mode Selector & Token Waste Comparison Chart */}
      {activeTab === 'mode' && (
        <div className="space-y-6">
          {/* 3 Mutually Exclusive Mode Cards */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {(
              ['mode_a_english', 'mode_b_code', 'mode_c_hybrid'] as SpecializationMode[]
            ).map((profileId) => {
              const prof = SPECIALIZATION_PROFILES[profileId];
              const isActive = mode === profileId;
              return (
                <button
                  key={profileId}
                  type="button"
                  data-testid={`spec-mode-card-${profileId}`}
                  aria-pressed={isActive}
                  onClick={() => onModeChange(profileId)}
                  className={`text-left rounded-lg border p-5 transition-colors flex flex-col justify-between gap-3 ${
                    isActive
                      ? 'border-blue-600 dark:border-blue-500 bg-blue-50/60 dark:bg-blue-950/35'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-semibold text-blue-700 dark:text-blue-400">
                        {profileId === 'mode_a_english'
                          ? 'MODE A'
                          : profileId === 'mode_b_code'
                          ? 'MODE B'
                          : 'MODE C'}
                      </span>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          ACTIVE PROFILE
                        </span>
                      )}
                    </div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 leading-snug">
                      {prof.name.replace(/^Mode [ABC]:\s*/, '')}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {prof.tagline}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap gap-1.5">
                    {prof.taskTags.map((tag) => (
                      <span
                        key={tag}
                        className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </section>

          {/* Mode-Specific Controls: Programming Languages & Hybrid Slider */}
          {(mode === 'mode_b_code' || mode === 'mode_c_hybrid') && (
            <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className={mode === 'mode_c_hybrid' ? 'lg:col-span-7 space-y-3' : 'lg:col-span-12 space-y-3'}>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                        <Code2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        Target Programming Languages (English Comments &amp; Docstrings Locked)
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Select the programming languages allowed in synthetic code generation and benchmark evaluation.
                      </p>
                    </div>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {selectedLanguages.length} / {ALL_CODE_LANGUAGES.length} selected
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {ALL_CODE_LANGUAGES.map((lang) => {
                      const checked = selectedLanguages.includes(lang);
                      return (
                        <label
                          key={lang}
                          data-testid={`spec-lang-${lang.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}`}
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-md border text-xs font-medium cursor-pointer transition-colors select-none ${
                            checked
                              ? 'border-blue-600 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleLanguage(lang)}
                            className="rounded border-slate-400 text-blue-600 focus:ring-blue-600"
                          />
                          <span className="font-mono">{lang}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {mode === 'mode_c_hybrid' && (
                  <div className="lg:col-span-5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="hybrid-weight-slider"
                        className="text-xs font-semibold text-slate-900 dark:text-slate-100"
                      >
                        Hybrid Dataset Weighting Slider
                      </label>
                      <span
                        data-testid="hybrid-ratio-readout"
                        className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 tabular-nums"
                      >
                        {hybridCodeRatio}% Code / {100 - hybridCodeRatio}% English
                      </span>
                    </div>
                    <input
                      id="hybrid-weight-slider"
                      data-testid="hybrid-weight-slider"
                      type="range"
                      min={10}
                      max={90}
                      step={5}
                      value={hybridCodeRatio}
                      onChange={(e) => onHybridCodeRatioChange(Number(e.target.value))}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                    <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800 flex">
                      <div
                        className="bg-blue-600 dark:bg-blue-500 h-full transition-all"
                        style={{ width: `${hybridCodeRatio}%` }}
                      />
                      <div
                        className="bg-emerald-500 dark:bg-emerald-400 h-full transition-all"
                        style={{ width: `${100 - hybridCodeRatio}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      <span>[MODE:CODE] {hybridCodeRatio}%</span>
                      <span>[MODE:ENGLISH_CREATIVE] {100 - hybridCodeRatio}%</span>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Baseline Multilingual Waste vs Pruned Allocation Chart + System Template */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <section className="xl:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    Baseline Multilingual Token Waste vs Pruned English/Code Allocation
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {projection.model.name} — {projection.removedTokens.toLocaleString()} non-English
                    tokens removed ({projection.reductionPct}% smaller vocab).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('pruner')}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  Configure Pruner &rarr;
                </button>
              </div>

              <div className="h-64 w-full" data-testid="spec-token-waste-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={projection.chartComparison}
                    margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.28} />
                    <XAxis
                      dataKey="category"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={{ stroke: '#475569' }}
                    />
                    <YAxis
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={{ stroke: '#475569' }}
                      tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                      formatter={(val) => [`${Number(val ?? 0).toLocaleString()} tokens`, '']}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar
                      dataKey="baselineTokens"
                      name="Baseline Multilingual Vocab"
                      fill="#64748b"
                      radius={[3, 3, 0, 0]}
                    />
                    <Bar
                      dataKey="prunedTokens"
                      name="Retained Specialist Vocab"
                      fill="#2563eb"
                      radius={[3, 3, 0, 0]}
                    />
                    <Bar
                      dataKey="wastedRemoved"
                      name="Eliminated Token Waste"
                      fill="#10b981"
                      radius={[3, 3, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="xl:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Active Pipeline Policy &amp; System Template
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Automatically injected into train.jsonl, eval.jsonl, and benchmark_prompts.jsonl.
                </p>
              </div>

              <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-xs font-mono text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeProfile.systemTemplate}
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Enforced Filtering &amp; Benchmark Gates
                </div>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {activeProfile.filteringRules.map((rule) => (
                    <li key={rule} className="flex items-start gap-2">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>

          {/* Monolingual 25% Predictive / 75% Generative Branch + Short-Term Working Memory Architecture */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <section
              data-testid="monolingual-branch-panel"
              className="xl:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
            >
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-blue-700 dark:text-blue-400">
                  Monolingual Optimization · Zero Multilingual Overhead
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 mt-0.5">
                  25% Predictive / 75% Generative Branch Reallocation
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Eliminating cross-lingual embeddings frees{' '}
                  <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                    +{branchAllocation.reclaimedParamsM}M params
                  </span>{' '}
                  and shortens English/code sequences by ~{branchAllocation.sequenceCompressionGainPct}%.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="h-3 w-full rounded overflow-hidden bg-slate-200 dark:bg-slate-800 flex">
                  <div
                    className="bg-violet-600 dark:bg-violet-500 h-full"
                    style={{ width: '25%' }}
                    title="Predictive Branch (25%)"
                  />
                  <div
                    className="bg-blue-600 dark:bg-blue-500 h-full"
                    style={{ width: '75%' }}
                    title="Generative Decoder Branch (75%)"
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                  <span>
                    Predictive 25% ({branchAllocation.predictiveBranchParamsB}B · +
                    {branchAllocation.predictiveParamsReallocatedM}M)
                  </span>
                  <span>
                    Generative 75% ({branchAllocation.generativeBranchParamsB}B · +
                    {branchAllocation.generativeParamsReallocatedM}M)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 space-y-1.5">
                  <div className="font-mono text-[11px] font-semibold text-violet-700 dark:text-violet-400">
                    PREDICTIVE BRANCH (25%)
                  </div>
                  <div className="text-[11px] font-medium text-slate-800 dark:text-slate-200">
                    Grammar, Style &amp; Factual Gating
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                    {branchAllocation.grammarAndStyleGates.slice(0, 3).map((g) => (
                      <li key={g} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3 h-3 text-violet-500 shrink-0 mt-0.5" />
                        <span>{g}</span>
                      </li>
                    ))}
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-violet-500 shrink-0 mt-0.5" />
                      <span>{branchAllocation.factualClassificationSchemas[0]}</span>
                    </li>
                  </ul>
                </div>

                <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 space-y-1.5">
                  <div className="font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                    GENERATIVE BRANCH (75%)
                  </div>
                  <div className="text-[11px] font-medium text-slate-800 dark:text-slate-200">
                    English Syntax &amp; Domain Code Decoder
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                    {branchAllocation.generativeFocusDomains.map((d) => (
                      <li key={d} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3 h-3 text-blue-500 shrink-0 mt-0.5" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            <section
              data-testid="short-term-memory-panel"
              className="xl:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Working Memory Design · Exported to train_config.yaml
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 mt-0.5">
                    Short-Term Working Memory Architecture (3 Core Approaches)
                  </h3>
                </div>
                <span
                  data-testid="stm-active-ram-readout"
                  className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums"
                >
                  Active State: {shortTermMemoryAudit.activeWorkingMemoryGb.toFixed(3)} GB
                </span>
              </div>

              {/* 3 Core Architecture Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                {(
                  [
                    { id: 'rnn_gated', label: '1. RNN / LSTM / GRU' },
                    { id: 'transformer_kv', label: '2. Transformer KV Cache' },
                    { id: 'stacked_frames', label: '3. Stacked Input Frames' },
                  ] as Array<{ id: ShortTermMemoryArchitecture; label: string }>
                ).map((opt) => {
                  const selected = shortTermMemoryAudit.selected.architecture === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`stm-arch-${opt.id}`}
                      aria-pressed={selected}
                      onClick={() =>
                        onTrainingCfgChange({
                          ...normTrain,
                          shortTermMemory: {
                            ...shortTermMemoryAudit.selected,
                            architecture: opt.id,
                          },
                        })
                      }
                      className={`px-3 py-2 rounded-md border font-mono text-[11px] font-semibold text-left transition-colors ${
                        selected
                          ? 'border-blue-600 bg-blue-700 text-white dark:bg-blue-600'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Active Architecture Tuning Row */}
              <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                {shortTermMemoryAudit.selected.architecture === 'rnn_gated' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Recurrent Gating Cell:
                    </span>
                    {(
                      [
                        { id: 'standard_rnn', label: 'Standard RNN' },
                        { id: 'lstm', label: 'LSTM (3 Gates)' },
                        { id: 'gru', label: 'GRU (2 Gates)' },
                      ] as Array<{ id: RnnGatingVariant; label: string }>
                    ).map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        data-testid={`stm-rnn-${v.id}`}
                        onClick={() =>
                          onTrainingCfgChange({
                            ...normTrain,
                            shortTermMemory: {
                              ...shortTermMemoryAudit.selected,
                              rnnVariant: v.id,
                            },
                          })
                        }
                        className={`px-2.5 py-1 rounded border font-mono text-[11px] ${
                          shortTermMemoryAudit.selected.rnnVariant === v.id
                            ? 'border-blue-600 bg-blue-100 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 font-semibold'
                            : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                )}

                {shortTermMemoryAudit.selected.architecture === 'transformer_kv' && (
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid="stm-sliding-window-toggle"
                        checked={shortTermMemoryAudit.selected.slidingWindowEnabled}
                        onChange={(e) =>
                          onTrainingCfgChange({
                            ...normTrain,
                            shortTermMemory: {
                              ...shortTermMemoryAudit.selected,
                              slidingWindowEnabled: e.target.checked,
                            },
                          })
                        }
                        className="rounded border-slate-400 text-blue-600"
                      />
                      <span>Sliding Window Attention</span>
                    </label>
                    <select
                      aria-label="Sliding window token size"
                      disabled={!shortTermMemoryAudit.selected.slidingWindowEnabled}
                      value={shortTermMemoryAudit.selected.slidingWindowTokens}
                      onChange={(e) =>
                        onTrainingCfgChange({
                          ...normTrain,
                          shortTermMemory: {
                            ...shortTermMemoryAudit.selected,
                            slidingWindowTokens: Number(e.target.value),
                          },
                        })
                      }
                      className="px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 disabled:opacity-50"
                    >
                      {[1024, 2048, 4096, 8192].map((w) => (
                        <option key={w} value={w}>
                          Window: {w.toLocaleString()} tok
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {shortTermMemoryAudit.selected.architecture === 'stacked_frames' && (
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-2 font-mono text-[11px] text-slate-700 dark:text-slate-200">
                      <span>Stack Depth (N frames):</span>
                      <select
                        aria-label="Stacked input frame depth"
                        value={shortTermMemoryAudit.selected.frameStackDepth}
                        onChange={(e) =>
                          onTrainingCfgChange({
                            ...normTrain,
                            shortTermMemory: {
                              ...shortTermMemoryAudit.selected,
                              frameStackDepth: Number(e.target.value),
                            },
                          })
                        }
                        className="px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      >
                        {[2, 4, 8, 16].map((n) => (
                          <option key={n} value={n}>
                            {n} frames
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}

                <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                  {shortTermMemoryAudit.summary}
                </span>
              </div>

              {/* 3-Approach Side-by-Side Comparison Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      <th className="py-1.5 pr-3">Architecture</th>
                      <th className="py-1.5 pr-3">Memory</th>
                      <th className="py-1.5 pr-3">Horizon</th>
                      <th className="py-1.5">Strength / Trade-off</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {shortTermMemoryAudit.rows.map((row) => {
                      const isSel = row.id === shortTermMemoryAudit.selected.architecture;
                      return (
                        <tr
                          key={row.id}
                          className={
                            isSel
                              ? 'bg-blue-50/50 dark:bg-blue-950/25'
                              : ''
                          }
                        >
                          <td className="py-2 pr-3 align-top">
                            <div className="font-semibold text-slate-900 dark:text-slate-100">
                              {row.title.replace(/^\d+\.\s*/, '')}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              {row.memoryComplexity}
                            </div>
                          </td>
                          <td className="py-2 pr-3 align-top font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {row.workingMemoryGb.toFixed(3)} GB
                          </td>
                          <td className="py-2 pr-3 align-top font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {row.retentionHorizon}
                          </td>
                          <td className="py-2 align-top text-[11px] text-slate-600 dark:text-slate-400">
                            <div>{row.keyStrength}</div>
                            <div className="text-slate-500 dark:text-slate-500">
                              Trade-off: {row.primaryTradeoff}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: Vocabulary & Tokenizer Pruning Engine */}
      {activeTab === 'pruner' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Left: Model & Script Filter Controls + Whitelist */}
            <section className="xl:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Base Model &amp; Non-English Script Filters
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Strips unused non-English rows from tokenizer.json, embed_tokens, and lm_head.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="pruner-base-model"
                    className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Target Open-Weight Base Model
                  </label>
                  <select
                    id="pruner-base-model"
                    data-testid="pruner-base-model-select"
                    value={prunerCfg.baseModelId}
                    onChange={(e) =>
                      onPrunerCfgChange({ ...prunerCfg, baseModelId: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {BASE_MODEL_PROFILES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} — {m.tiedEmbeddings ? 'Tied' : 'Untied'} (d={m.hiddenSize})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pruner-precision"
                    className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Checkpoint Precision
                  </label>
                  <select
                    id="pruner-precision"
                    value={prunerCfg.weightPrecisionBytes}
                    onChange={(e) =>
                      onPrunerCfgChange({
                        ...prunerCfg,
                        weightPrecisionBytes: Number(e.target.value) as 2 | 0.5,
                      })
                    }
                    className="w-full px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value={2}>BF16 / FP16 (2B/param)</option>
                    <option value={0.5}>4-bit Quant (0.5B/param)</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <label className="w-full flex items-center gap-2 px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prunerCfg.alignMultiple64}
                      onChange={(e) =>
                        onPrunerCfgChange({ ...prunerCfg, alignMultiple64: e.target.checked })
                      }
                      className="rounded border-slate-400 text-blue-600"
                    />
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      Pad vocab % 64 == 0
                    </span>
                  </label>
                </div>
              </div>

              {/* Strict English + Programming Languages Only Enforcement Banner */}
              <div
                data-testid="strict-pruner-validation-panel"
                className={`rounded-md border p-3 space-y-2.5 text-xs ${
                  strictPrunerValidation.valid
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30'
                    : 'border-rose-300 dark:border-rose-800 bg-rose-50/60 dark:bg-rose-950/30'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Strict English + Programming Languages Only</span>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    {strictPrunerValidation.valid ? 'ENFORCED · 0 MULTILINGUAL' : 'POLICY VIOLATION'}
                  </span>
                </div>

                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  Dedicated monolingual vocabulary strictly bounded to 32k–50k English &amp; code tokens.
                  All foreign scripts, accented foreign words, translation directives, and non-code symbols are hard-rejected.
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="monolingual-vocab-cap"
                      className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Monolingual Vocab Cap
                    </label>
                    <select
                      id="monolingual-vocab-cap"
                      data-testid="monolingual-vocab-cap-select"
                      value={prunerCfg.monolingualVocabCap ?? 49152}
                      onChange={(e) =>
                        onPrunerCfgChange({
                          ...prunerCfg,
                          strictEnglishCodeOnly: true,
                          stripCjk: true,
                          stripCyrillic: true,
                          stripArabicHebrew: true,
                          stripIndicDevanagari: true,
                          stripOtherMultilingual: true,
                          monolingualVocabCap: Number(e.target.value) as MonolingualVocabCap,
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value={32768}>32,768 (Compact)</option>
                      <option value={40960}>40,960 (Balanced)</option>
                      <option value={49152}>49,152 (Rich)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="tokenizer-algo-select"
                      className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Monolingual Tokenizer
                    </label>
                    <select
                      id="tokenizer-algo-select"
                      data-testid="tokenizer-algo-select"
                      value={prunerCfg.tokenizerAlgorithm ?? 'bpe'}
                      onChange={(e) =>
                        onPrunerCfgChange({
                          ...prunerCfg,
                          tokenizerAlgorithm: e.target.value as TokenizerAlgorithm,
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value="bpe">Refined BPE</option>
                      <option value="wordpiece">WordPiece</option>
                    </select>
                  </div>
                </div>

                {strictPrunerValidation.errors.length > 0 && (
                  <ul className="space-y-1 text-[11px] font-mono text-rose-700 dark:text-rose-300">
                    {strictPrunerValidation.errors.map((err, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{err}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <span>Multilingual Scripts (Hard-Locked Stripped)</span>
                  <span className="text-rose-600 dark:text-rose-400">0 RETAINED</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {(
                    [
                      {
                        key: 'stripCjk',
                        label: 'CJK (Han/Kana)',
                        count: projection.model.tokenBreakdown.cjkTokens,
                      },
                      {
                        key: 'stripCyrillic',
                        label: 'Cyrillic',
                        count: projection.model.tokenBreakdown.cyrillicTokens,
                      },
                      {
                        key: 'stripArabicHebrew',
                        label: 'Arabic / Hebrew',
                        count: projection.model.tokenBreakdown.arabicHebrewTokens,
                      },
                      {
                        key: 'stripIndicDevanagari',
                        label: 'Indic / Devanagari',
                        count: projection.model.tokenBreakdown.indicDevanagariTokens,
                      },
                      {
                        key: 'stripOtherMultilingual',
                        label: 'Other Non-Latin',
                        count: projection.model.tokenBreakdown.otherMultilingualTokens,
                      },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border border-rose-200/70 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                        <span className="truncate text-slate-800 dark:text-slate-200">
                          {item.label}
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-rose-700 dark:text-rose-300 shrink-0 tabular-nums">
                        -{item.count.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mandatory Preservation Whitelist */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Mandatory Preservation Whitelist (Always Protected)
                </div>
                <div className="space-y-1.5">
                  {projection.whitelistSummary.map((w) => (
                    <div
                      key={w.group}
                      className="flex items-center justify-between gap-3 text-xs px-3 py-2 rounded border border-emerald-200/60 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-800 dark:text-slate-100 truncate">
                          {w.group}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {w.reason}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0 tabular-nums">
                        {w.tokenCount.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Right: Memory Reallocation Calculator + Pruner Script */}
            <div className="xl:col-span-7 space-y-6">
              <section
                data-testid="memory-reallocation-card"
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                      Memory Reallocation Calculator
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Reinvest pruned embedding and logit VRAM into deeper LoRA adapters and longer context.
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="apply-reallocation-btn"
                    onClick={handleApplyPrunerReallocation}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Apply to Training Config</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3">
                    <div className="text-slate-500 dark:text-slate-400">Params Removed</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                      -{projection.removedParamsM}M
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      {projection.embeddingMatricesCount}x matrix
                    </div>
                  </div>

                  <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3">
                    <div className="text-slate-500 dark:text-slate-400">Freed BF16 VRAM</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-blue-700 dark:text-blue-400 mt-0.5">
                      {projection.freedVramBf16Gb.toFixed(2)} GB
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      Selected: {projection.freedVramSelectedPrecisionGb.toFixed(2)} GB
                    </div>
                  </div>

                  <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3">
                    <div className="text-slate-500 dark:text-slate-400">Recommended LoRA</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
                      r={projection.reallocation.recommendedLoraRank}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      alpha={projection.reallocation.recommendedLoraAlpha}
                    </div>
                  </div>

                  <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3">
                    <div className="text-slate-500 dark:text-slate-400">Target Max Context</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
                      {projection.reallocation.recommendedContextLength.toLocaleString()}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      up from {projection.reallocation.baselineContextLength.toLocaleString()}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {projection.reallocation.rationale}
                </p>
              </section>

              {/* Live Strict English + Programming Languages Token Validator */}
              <section
                data-testid="live-token-validator"
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      Live Tokenizer Strict Gate (English + Code Only)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Tests candidate tokens and immediately rejects any multilingual script, foreign diacritic, translation command, or non-code symbol.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="probe-contaminated-btn"
                      onClick={() =>
                        setTokenProbeInput(
                          'def compute_cache(seq_len) => return [MODE:CODE] English こんにちは Привет café bonjour 🚀'
                        )
                      }
                      className="px-2.5 py-1 text-[11px] font-mono rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Test Contamination
                    </button>
                    <button
                      type="button"
                      data-testid="probe-clean-btn"
                      onClick={() =>
                        setTokenProbeInput(
                          '[MODE:CODE] def compute_cache(seq_len: int) -> float: return kv_bytes / 1024.0 <0x0A>'
                        )
                      }
                      className="px-2.5 py-1 text-[11px] font-mono rounded border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                    >
                      Test Clean Eng+Code
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="token-probe-input" className="sr-only">
                    Candidate tokens to validate
                  </label>
                  <input
                    id="token-probe-input"
                    data-testid="token-probe-input"
                    type="text"
                    value={tokenProbeInput}
                    onChange={(e) => setTokenProbeInput(e.target.value)}
                    placeholder="Enter candidate tokens (English words, code operators, or multilingual probes)..."
                    className="w-full px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div
                  data-testid="token-validator-verdict"
                  className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md border text-xs font-mono ${
                    tokenValidationReport.passed
                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                      : 'border-rose-300 dark:border-rose-800 bg-rose-50/60 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300'
                  }`}
                >
                  <span className="font-semibold">{tokenValidationReport.summary}</span>
                  <span className="tabular-nums">
                    {tokenValidationReport.acceptedCount} PASS · {tokenValidationReport.rejectedCount} REJECTED
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5" data-testid="token-validator-chips">
                  {tokenValidationReport.tokens.map((entry, idx) => (
                    <span
                      key={`${entry.token}-${idx}`}
                      title={entry.reason}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-mono ${
                        entry.accepted
                          ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/25 text-emerald-800 dark:text-emerald-300'
                          : 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 line-through'
                      }`}
                    >
                      {entry.accepted ? (
                        <Check className="w-3 h-3 shrink-0" />
                      ) : (
                        <XCircle className="w-3 h-3 shrink-0" />
                      )}
                      <span>{entry.token}</span>
                    </span>
                  ))}
                </div>
              </section>

              {/* Standalone prune_vocab.py Generator */}
              <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileCode2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 font-mono">
                      prune_vocab.py
                    </h3>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      transformers + safetensors
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy('prune_vocab.py', pruneScript)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {copiedKey === 'prune_vocab.py' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedKey === 'prune_vocab.py' ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadText('prune_vocab.py', pruneScript)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download .py</span>
                    </button>
                  </div>
                </div>

                <pre
                  data-testid="prune-vocab-code"
                  className="max-h-80 overflow-auto rounded-md border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-200 p-3.5 text-[11px] font-mono leading-relaxed"
                >
                  {pruneScript}
                </pre>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Synthetic Dataset Synthesizer & English-Only Auditor */}
      {activeTab === 'synthesizer' && (
        <div className="space-y-6">
          {/* Server-Side Gemini Synthesizer Form */}
          <section
            data-testid="dataset-synthesizer-panel"
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Server-Side Gemini Dataset Synthesizer &amp; Strict-English Gatekeeper
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Synthesizes real domain-locked samples through server-side Gemini endpoints and audits
                  every record for English purity and code syntax integrity.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="inject-leak-test-btn"
                  onClick={handleInjectContaminatedTestSample}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/70 transition-colors"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>Test Gatekeeper (Inject Leak)</span>
                </button>
                <button
                  type="button"
                  data-testid="server-audit-clean-btn"
                  disabled={isAuditing || samples.length === 0}
                  onClick={() => void handleServerAuditSamples(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
                >
                  {isAuditing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  )}
                  <span>Clean Flagged via Server</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
              <div className="md:col-span-5">
                <label
                  htmlFor="synth-topic"
                  className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Domain Topic / Seed Task
                </label>
                <input
                  id="synth-topic"
                  data-testid="synth-topic-input"
                  type="text"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  placeholder="e.g., Lock-free ring buffer in Rust, or noir harbor dialogue"
                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="synth-style"
                  className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Style / Engineering Guidance
                </label>
                <input
                  id="synth-style"
                  type="text"
                  value={styleInput}
                  onChange={(e) => setStyleInput(e.target.value)}
                  placeholder="e.g., Subtext-driven pacing, zero exposition"
                  className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="md:col-span-1">
                <label
                  htmlFor="synth-count"
                  className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Samples
                </label>
                <input
                  id="synth-count"
                  type="number"
                  min={1}
                  max={8}
                  value={sampleCount}
                  onChange={(e) =>
                    setSampleCount(Math.min(8, Math.max(1, Number(e.target.value) || 1)))
                  }
                  className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="md:col-span-2 flex items-end">
                <button
                  type="button"
                  data-testid="synth-generate-btn"
                  disabled={isSynthesizing}
                  onClick={() => void handleSynthesizeWithGemini()}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-55 transition-colors whitespace-nowrap"
                >
                  {isSynthesizing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Synthesizing...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Synthesize</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {apiNotice && (
              <div
                data-testid="synth-api-notice"
                className={`rounded-md border px-3.5 py-2.5 text-xs flex items-start gap-2 ${
                  apiNotice.kind === 'error'
                    ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                    : apiNotice.kind === 'success'
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-200'
                    : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-200'
                }`}
              >
                {apiNotice.kind === 'error' ? (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{apiNotice.text}</span>
              </div>
            )}
          </section>

          {/* Live Inspector: Interactive Table + Sample Detail OR Raw JSONL Split Viewer */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Live Dataset Inspector &amp; Audit Ledger
                </h3>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                  {samples.length} samples · {datasetStats.totalTokens.toLocaleString()} est. tokens ·
                  avg code ratio {datasetStats.avgCodeRatio}% · {datasetStats.passed} PASS /{' '}
                  {datasetStats.failed} FAIL
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex items-center gap-1 p-0.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs">
                  <button
                    type="button"
                    data-testid="inspector-view-table"
                    onClick={() => setInspectorView('table')}
                    className={`px-2.5 py-1 rounded font-medium ${
                      inspectorView === 'table'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Table &amp; Audit
                  </button>
                  <button
                    type="button"
                    data-testid="inspector-view-jsonl"
                    onClick={() => setInspectorView('jsonl')}
                    className={`px-2.5 py-1 rounded font-medium ${
                      inspectorView === 'jsonl'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    JSONL Splits
                  </button>
                </div>
              </div>
            </div>

            {inspectorView === 'table' ? (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                <div className="xl:col-span-7 overflow-x-auto">
                  <table
                    data-testid="dataset-audit-table"
                    className="w-full table-fixed text-xs border-collapse"
                  >
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                        <th className="w-12 py-2 pr-1.5 font-medium">Split</th>
                        <th className="py-2 px-2 font-medium">Prompt &amp; Tag</th>
                        <th className="w-20 py-2 px-1.5 font-medium">Lang</th>
                        <th className="w-16 py-2 px-1.5 font-medium text-right">Eng/Code</th>
                        <th className="w-14 py-2 px-1.5 font-medium text-right">Tok</th>
                        <th className="w-14 py-2 pl-1.5 pr-2 font-medium text-right">Audit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                      {samples.map((s) => {
                        const isSelected = activeSample?.id === s.id;
                        return (
                          <tr
                            key={s.id}
                            onClick={() => setSelectedSampleId(s.id)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-blue-50/70 dark:bg-blue-950/35'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <td className="py-2.5 pr-1.5 font-mono text-[11px] uppercase text-slate-500 dark:text-slate-400">
                              {s.split}
                            </td>
                            <td className="py-2.5 px-2 min-w-0">
                              <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                {s.prompt}
                              </div>
                              <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {s.taskTag} · {s.source}
                              </div>
                            </td>
                            <td className="py-2.5 px-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-300 truncate">
                              {s.language}
                            </td>
                            <td className="py-2.5 px-1.5 font-mono text-[11px] text-right tabular-nums text-slate-600 dark:text-slate-300">
                              {Math.round(100 - s.audit.codeTokenRatioPct)}/{Math.round(s.audit.codeTokenRatioPct)}
                            </td>
                            <td className="py-2.5 px-1.5 font-mono text-[11px] text-right tabular-nums text-slate-600 dark:text-slate-300">
                              {s.audit.estimatedTokens}
                            </td>
                            <td className="py-2.5 pl-1.5 pr-2 font-mono text-right font-semibold">
                              <span
                                className={
                                  s.audit.passed
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-rose-600 dark:text-rose-400'
                                }
                              >
                                {s.audit.passed ? 'PASS' : 'FAIL'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {activeSample && (
                  <div
                    data-testid="sample-detail-panel"
                    className="xl:col-span-5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {activeSample.id} · {activeSample.taskTag}
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono font-semibold ${
                            activeSample.audit.passed
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {activeSample.audit.passed ? 'AUDIT PASS' : 'AUDIT FAIL'} (
                          {activeSample.audit.englishPurityPct}%)
                        </span>
                        <button
                          type="button"
                          title="Delete sample"
                          onClick={() => handleRemoveSample(activeSample.id)}
                          className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-slate-200 dark:hover:bg-slate-800"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {activeSample.audit.violations.length > 0 && (
                      <div className="rounded border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-2.5 space-y-1 text-rose-800 dark:text-rose-200">
                        {activeSample.audit.violations.map((v) => (
                          <div key={v} className="flex items-start gap-1.5">
                            <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{v}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {activeSample.audit.structuralChecks.length > 0 && (
                      <div className="space-y-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                        {activeSample.audit.structuralChecks.map((c) => (
                          <div key={c} className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span>{c}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                        User Prompt
                      </div>
                      <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                        {activeSample.prompt}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                        Assistant Response
                      </div>
                      <pre className="max-h-56 overflow-auto rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 text-[11px] font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                        {activeSample.response}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1">
                    {(['train', 'eval'] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setJsonlSplit(sp)}
                        className={`px-2.5 py-1 text-xs font-mono rounded-md border ${
                          jsonlSplit === sp
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                            : 'border-slate-200 dark:border-slate-800 text-slate-500'
                        }`}
                      >
                        {sp}.jsonl
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const file = bundleFiles.find((f) => f.filename === `${jsonlSplit}.jsonl`);
                      if (file) handleCopy(file.filename, file.content);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy {jsonlSplit}.jsonl</span>
                  </button>
                </div>
                <pre className="max-h-96 overflow-auto rounded-md border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-200 p-4 text-[11px] font-mono leading-relaxed">
                  {bundleFiles.find((f) => f.filename === `${jsonlSplit}.jsonl`)?.content || ''}
                </pre>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: Training Configurator & Local Export Bundle */}
      {activeTab === 'training_export' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Left: Hardware Presets, Training Method & Hyperparameters */}
            <section className="xl:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Training Configurator &amp; Hardware Presets
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Select target NVIDIA CUDA / PyTorch or Apple Silicon MLX runtime and fine-tuning method.
                </p>
              </div>

              <div className="space-y-3 text-xs">
                {/* Limited Resource Pool Hard RAM Cap Banner & One-Click Auto-Fit Solver */}
                <div
                  data-testid="limited-ram-pool-panel"
                  className="rounded-md border border-blue-200 dark:border-blue-900/70 bg-blue-50/50 dark:bg-blue-950/30 p-3 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                      <HardDrive className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>Limited Resource Pool (Hard RAM Cap)</span>
                    </div>
                    <label className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid="hard-ram-cap-toggle"
                        checked={normTrain.hardRamCapEnabled}
                        onChange={(e) => {
                          setRamSolveLog(null);
                          onTrainingCfgChange({
                            ...normTrain,
                            hardRamCapEnabled: e.target.checked,
                          });
                        }}
                        className="rounded border-slate-400 text-blue-600"
                      />
                      <span>Enforce Cap</span>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <label
                        htmlFor="hard-ram-cap-gb"
                        className="font-mono text-[11px] text-slate-600 dark:text-slate-400"
                      >
                        Max RAM:
                      </label>
                      <select
                        id="hard-ram-cap-gb"
                        data-testid="hard-ram-cap-select"
                        value={normTrain.hardRamCapGb}
                        onChange={(e) => {
                          setRamSolveLog(null);
                          onTrainingCfgChange({
                            ...normTrain,
                            hardRamCapEnabled: true,
                            hardRamCapGb: Number(e.target.value),
                          });
                        }}
                        className="px-2 py-1 text-xs font-mono font-semibold rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                      >
                        {[12, 16, 20, 24, 32, 48].map((gb) => (
                          <option key={gb} value={gb}>
                            {gb} GB Max
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      data-testid="auto-fit-20gb-btn"
                      onClick={handleAutoFitRamCap}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white font-medium transition-colors whitespace-nowrap"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Auto-Fit Under {normTrain.hardRamCapGb} GB RAM</span>
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    Trades wall-clock time for strict memory bounds via micro-batch=1 accumulation,
                    paged 8-bit states, chunked cross-entropy, and NVMe layer streaming.
                  </p>

                  {ramSolveLog && ramSolveLog.length > 0 && (
                    <ul
                      data-testid="ram-solve-strategies"
                      className="space-y-1 pt-1.5 border-t border-blue-200/70 dark:border-blue-900/70 text-[11px] font-mono text-emerald-800 dark:text-emerald-300"
                    >
                      {ramSolveLog.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-500" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="train-hw-preset"
                    className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Hardware Runtime Preset
                  </label>
                  <select
                    id="train-hw-preset"
                    data-testid="train-hw-select"
                    value={normTrain.hardwareId}
                    onChange={(e) => {
                      const nextHw = e.target.value as HardwarePresetId;
                      setRamSolveLog(null);
                      onTrainingCfgChange({
                        ...normTrain,
                        hardwareId: nextHw,
                        hardRamCapEnabled: nextHw === 'capped_20g_pool' ? true : normTrain.hardRamCapEnabled,
                        hardRamCapGb: nextHw === 'capped_20g_pool' ? 20 : normTrain.hardRamCapGb,
                      });
                    }}
                    className="w-full px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    {HARDWARE_PRESETS.map((hw) => (
                      <option key={hw.id} value={hw.id}>
                        {hw.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Training Method
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'lora', label: 'LoRA' },
                        { id: 'qlora', label: 'QLoRA' },
                        { id: 'full_sft', label: 'Full SFT' },
                        { id: 'dpo', label: 'DPO' },
                      ] as Array<{ id: TrainingMethod; label: string }>
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        data-testid={`train-method-${m.id}`}
                        onClick={() => {
                          setRamSolveLog(null);
                          onTrainingCfgChange({ ...normTrain, method: m.id });
                        }}
                        className={`px-2.5 py-2 rounded-md font-mono font-semibold border transition-colors ${
                          normTrain.method === m.id
                            ? 'border-blue-600 bg-blue-700 text-white dark:bg-blue-600'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="train-optimizer"
                      className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Optimizer State
                    </label>
                    <select
                      id="train-optimizer"
                      data-testid="train-optimizer-select"
                      value={normTrain.optimizerMode}
                      onChange={(e) =>
                        onTrainingCfgChange({
                          ...normTrain,
                          optimizerMode: e.target.value as LowRamOptimizerMode,
                        })
                      }
                      className="w-full px-2.5 py-1.5 font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value="paged_adamw_8bit">Paged 8-bit AdamW</option>
                      <option value="adafactor_zero_state">Adafactor (Zero 2nd Mom.)</option>
                      <option value="adamw_fp32">Standard FP32 AdamW</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="train-offload"
                      className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Offload / Layer Stream
                    </label>
                    <select
                      id="train-offload"
                      data-testid="train-offload-select"
                      value={normTrain.offloadStrategy}
                      onChange={(e) =>
                        onTrainingCfgChange({
                          ...normTrain,
                          offloadStrategy: e.target.value as OffloadStrategy,
                        })
                      }
                      className="w-full px-2.5 py-1.5 font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      <option value="none">In-Memory Only</option>
                      <option value="cpu_paged_offload">CPU Paged Offload</option>
                      <option value="nvme_layer_streaming">NVMe Layer Streaming</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="train-batch"
                      className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Micro Batch Size
                    </label>
                    <input
                      id="train-batch"
                      type="number"
                      min={1}
                      max={32}
                      value={normTrain.batchSize}
                      onChange={(e) =>
                        onTrainingCfgChange({
                          ...normTrain,
                          batchSize: Math.min(32, Math.max(1, Number(e.target.value) || 1)),
                        })
                      }
                      className="w-full px-3 py-1.5 font-mono tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="train-accum"
                      className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Grad Accum (Eff: {trainingAudit.effectiveBatchSize})
                    </label>
                    <input
                      id="train-accum"
                      type="number"
                      min={1}
                      max={128}
                      value={normTrain.gradAccumSteps}
                      onChange={(e) =>
                        onTrainingCfgChange({
                          ...normTrain,
                          gradAccumSteps: Math.min(128, Math.max(1, Number(e.target.value) || 16)),
                        })
                      }
                      className="w-full px-3 py-1.5 font-mono tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="train-lr"
                      className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Learning Rate
                    </label>
                    <input
                      id="train-lr"
                      type="number"
                      step="0.00001"
                      value={normTrain.learningRate}
                      onChange={(e) =>
                        onTrainingCfgChange({
                          ...normTrain,
                          learningRate: Math.max(1e-6, Number(e.target.value) || 1e-4),
                        })
                      }
                      className="w-full px-3 py-1.5 font-mono tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="train-epochs"
                      className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Epochs
                    </label>
                    <input
                      id="train-epochs"
                      type="number"
                      min={1}
                      max={20}
                      value={normTrain.epochs}
                      onChange={(e) =>
                        onTrainingCfgChange({
                          ...normTrain,
                          epochs: Math.min(20, Math.max(1, Number(e.target.value) || 3)),
                        })
                      }
                      className="w-full px-3 py-1.5 font-mono tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="train-seq"
                      className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Sequence Length
                    </label>
                    <select
                      id="train-seq"
                      value={normTrain.seqLength}
                      onChange={(e) =>
                        onTrainingCfgChange({
                          ...normTrain,
                          seqLength: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-1.5 font-mono tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      {[2048, 4096, 8192, 12288, 16384, 32768].map((len) => (
                        <option key={len} value={len}>
                          {len.toLocaleString()} tokens
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="train-lora-r"
                      className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      LoRA Rank (r)
                    </label>
                    <select
                      id="train-lora-r"
                      value={normTrain.loraRank}
                      onChange={(e) => {
                        const r = Number(e.target.value);
                        onTrainingCfgChange({ ...normTrain, loraRank: r, loraAlpha: r * 2 });
                      }}
                      className="w-full px-3 py-1.5 font-mono tabular-nums rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      {[8, 16, 24, 32, 64, 128].map((r) => (
                        <option key={r} value={r}>
                          r={r} (alpha={r * 2})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Low-RAM Kernel Toggles */}
                <div className="grid grid-cols-3 gap-2">
                  <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={normTrain.gradCheckpoint}
                      onChange={(e) =>
                        onTrainingCfgChange({ ...normTrain, gradCheckpoint: e.target.checked })
                      }
                      className="rounded border-slate-400 text-blue-600"
                    />
                    <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate">
                      Grad Ckpt
                    </span>
                  </label>
                  <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={normTrain.chunkedCrossEntropy}
                      onChange={(e) =>
                        onTrainingCfgChange({ ...normTrain, chunkedCrossEntropy: e.target.checked })
                      }
                      className="rounded border-slate-400 text-blue-600"
                    />
                    <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate">
                      Chunked CE
                    </span>
                  </label>
                  <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={normTrain.activationOffload}
                      onChange={(e) =>
                        onTrainingCfgChange({ ...normTrain, activationOffload: e.target.checked })
                      }
                      className="rounded border-slate-400 text-blue-600"
                    />
                    <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate">
                      Act Offload
                    </span>
                  </label>
                </div>
              </div>

              {/* Memory Fit Audit & 4-Bucket Breakdown + Time-vs-RAM Trade-off Box */}
              <div
                data-testid="training-memory-audit"
                className={`rounded-md border p-3.5 text-xs space-y-2.5 ${
                  trainingAudit.fitsAfterPrune
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30'
                    : 'border-rose-300 dark:border-rose-800 bg-rose-50/60 dark:bg-rose-950/30'
                }`}
              >
                <div className="flex items-center justify-between font-mono font-semibold">
                  <span className="text-slate-900 dark:text-slate-100">
                    {trainingAudit.fitsAfterPrune
                      ? `FITS ${normTrain.hardRamCapEnabled ? `${normTrain.hardRamCapGb} GB POOL` : 'HARDWARE ENVELOPE'}`
                      : `EXCEEDS ${normTrain.hardRamCapEnabled ? `${normTrain.hardRamCapGb} GB CAP` : 'MEMORY CEILING'}`}
                  </span>
                  <span className="tabular-nums text-slate-700 dark:text-slate-200">
                    {trainingAudit.prunedPeakGb} / {trainingAudit.effectiveCapGb} GB
                  </span>
                </div>

                {/* 4-Bucket Stacked Memory Bar against Cap Line */}
                {(() => {
                  const scaleGb = Math.max(trainingAudit.effectiveCapGb * 1.15, trainingAudit.prunedPeakGb);
                  const wPct = (v: number) => `${Math.min(100, (v / scaleGb) * 100).toFixed(1)}%`;
                  const capPct = `${Math.min(100, (trainingAudit.effectiveCapGb / scaleGb) * 100).toFixed(1)}%`;
                  return (
                    <div className="space-y-1.5">
                      <div className="relative h-3 w-full rounded bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                        <div
                          style={{ width: wPct(trainingAudit.breakdown.weightsResidentGb) }}
                          className="h-full bg-blue-600"
                          title={`Resident Weights: ${trainingAudit.breakdown.weightsResidentGb} GB`}
                        />
                        <div
                          style={{ width: wPct(trainingAudit.breakdown.optimizerAndGradGb) }}
                          className="h-full bg-violet-500"
                          title={`Optimizer & Gradients: ${trainingAudit.breakdown.optimizerAndGradGb} GB`}
                        />
                        <div
                          style={{ width: wPct(trainingAudit.breakdown.activationsAndLogitsGb) }}
                          className="h-full bg-amber-500"
                          title={`Activations & Logits: ${trainingAudit.breakdown.activationsAndLogitsGb} GB`}
                        />
                        <div
                          style={{ width: wPct(trainingAudit.breakdown.runtimeOverheadGb) }}
                          className="h-full bg-slate-500"
                          title={`Runtime Overhead: ${trainingAudit.breakdown.runtimeOverheadGb} GB`}
                        />
                        <div
                          style={{ left: capPct }}
                          className="absolute top-0 bottom-0 w-0.5 bg-rose-400"
                          title={`Usable Cap: ${trainingAudit.effectiveCapGb} GB`}
                        />
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 font-mono text-[10px] tabular-nums text-slate-600 dark:text-slate-300">
                        <span>W: {trainingAudit.breakdown.weightsResidentGb}G</span>
                        <span>Opt: {trainingAudit.breakdown.optimizerAndGradGb}G</span>
                        <span>Act: {trainingAudit.breakdown.activationsAndLogitsGb}G</span>
                        <span>Sys: {trainingAudit.breakdown.runtimeOverheadGb}G</span>
                      </div>
                    </div>
                  );
                })()}

                <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-800/70 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                  <span>
                    Baseline {trainingAudit.baselinePeakGb}G &rarr;{' '}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {trainingAudit.prunedPeakGb}G
                    </strong>{' '}
                    ({trainingAudit.headroomGb >= 0 ? `+${trainingAudit.headroomGb}G free` : `${trainingAudit.headroomGb}G over`})
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200">
                    <Clock className="w-3 h-3" />
                    {trainingAudit.slowdownFactor}x time · ~{trainingAudit.estTokensPerSec} tok/s (~
                    {trainingAudit.estWallClockMinutesPer1MTokens}m/1M)
                  </span>
                </div>
              </div>
            </section>

            {/* Right: One-Click Local Export Bundle Explorer */}
            <section
              data-testid="export-bundle-panel"
              className="xl:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    Reproducible Local Training Export Bundle (6 Files)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Includes verified datasets, vocab pruner, training YAML, runner script, and domain benchmarks.
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="export-zip-bundle-btn"
                  onClick={handleDownloadZipBundle}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export 6-File Bundle (.zip)</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {bundleFiles.map((file) => (
                  <button
                    key={file.filename}
                    type="button"
                    data-testid={`bundle-file-${file.filename.replace(/[^a-zA-Z0-9]/g, '_')}`}
                    onClick={() => setSelectedBundleFile(file.filename)}
                    className={`px-2.5 py-1.5 rounded-md font-mono text-xs border transition-colors ${
                      activeExportFile?.filename === file.filename
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/45 text-blue-800 dark:text-blue-200 font-semibold'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {file.filename}
                  </button>
                ))}
              </div>

              {activeExportFile && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-600 dark:text-slate-400">
                      {activeExportFile.description}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(activeExportFile.filename, activeExportFile.content)
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {copiedKey === activeExportFile.filename ? (
                          <Check className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedKey === activeExportFile.filename ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleDownloadText(activeExportFile.filename, activeExportFile.content)
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Download className="w-3 h-3" />
                        <span>Save</span>
                      </button>
                    </div>
                  </div>
                  <pre
                    data-testid="bundle-file-preview"
                    className="max-h-96 overflow-auto rounded-md border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-200 p-4 text-[11px] font-mono leading-relaxed"
                  >
                    {activeExportFile.content}
                  </pre>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
