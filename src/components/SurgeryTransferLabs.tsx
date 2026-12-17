import React, { useMemo, useState } from 'react';
import { Scissors, GitMerge, AlertTriangle, CheckCircle2, Sparkles, ArrowRightLeft } from 'lucide-react';
import type { EngineeringSubject } from '../engine/contracts';

interface SurgeryLabProps {
  subjects: EngineeringSubject[];
}

export const SurgeryLab: React.FC<SurgeryLabProps> = ({ subjects }) => {
  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[0]?.id ?? '');
  const [operation, setOperation] = useState<
    'layer_removal' | 'head_pruning' | 'ffn_pruning' | 'expert_pruning' | 'model_merge'
  >('layer_removal');
  const [removeLayers, setRemoveLayers] = useState(4);
  const [pruneRatioPct, setPruneRatioPct] = useState(15);
  const [mergeAlgorithm, setMergeAlgorithm] = useState<'SLERP' | 'TIES' | 'DARE' | 'TaskArithmetic'>('TIES');
  const [partnerSubjectId, setPartnerSubjectId] = useState(subjects[1]?.id ?? subjects[0]?.id ?? '');
  const [tiedEmbeddings, setTiedEmbeddings] = useState(false);
  const [stageExecuted, setStageExecuted] = useState<string | null>(null);

  const primary = subjects.find((s) => s.id === selectedSubjectId) ?? subjects[0];
  const partner = subjects.find((s) => s.id === partnerSubjectId) ?? subjects[1] ?? subjects[0];

  const analysis = useMemo(() => {
    const baseParamsB = (primary?.resourceProfile.parameterCount ?? 8e9) / 1e9;
    const baseSizeGb = (primary?.resourceProfile.staticFootprintBytes ?? 16e9) / 1e9;
    const warnings: string[] = [];
    const invariants: Array<{ label: string; ok: boolean; detail: string }> = [];

    let projectedParamsB = baseParamsB;
    let projectedSizeGb = baseSizeGb;

    if (operation === 'layer_removal') {
      const totalLayers = 36;
      const frac = Math.min(0.5, removeLayers / totalLayers);
      projectedParamsB = baseParamsB * (1 - frac * 0.88);
      projectedSizeGb = baseSizeGb * (1 - frac * 0.88);
      if (removeLayers >= 8) {
        warnings.push('Removing >=8 layers without post-surgery logit recovery typically exceeds +15% proxy PPL regression.');
      }
      invariants.push(
        { label: 'Residual Stream Dimension Consistency', ok: true, detail: 'Hidden dim preserved across splice boundary' },
        { label: 'Isolated Staging Copy (Non-Destructive)', ok: true, detail: 'Source CAS safetensors mounted read-only' },
        {
          label: 'Tied Embedding / LM-Head Guard',
          ok: !tiedEmbeddings,
          detail: tiedEmbeddings
            ? 'Tied input/output embeddings detected — surgical head slicing requires untying first'
            : 'Untied weights verified',
        }
      );
    } else if (operation === 'model_merge') {
      const sameArch = primary?.identity.architectureId === partner?.identity.architectureId;
      const sameTokenizer =
        primary?.tokenizerSha256 && partner?.tokenizerSha256 && primary.tokenizerSha256 === partner.tokenizerSha256;
      if (!sameArch) {
        warnings.push('Architecture ID mismatch between merge parents; SLERP/TIES requires identical tensor shapes.');
      }
      if (!sameTokenizer) {
        warnings.push('Tokenizer canonical SHA-256 differs or is absent; embedding rows cannot be merged blindly.');
      }
      invariants.push(
        { label: 'Architecture Compatibility', ok: Boolean(sameArch), detail: `${primary?.identity.architectureId} vs ${partner?.identity.architectureId}` },
        { label: 'TOK-001 Tokenizer Alignment', ok: Boolean(sameTokenizer), detail: sameTokenizer ? 'Canonical digests match' : 'Mismatch or unverified' },
        { label: 'Dtype Promotion to FP32 Accumulator', ok: true, detail: `${mergeAlgorithm} executes in FP32 staging buffer before re-packing` }
      );
    } else {
      const frac = pruneRatioPct / 100;
      projectedParamsB = baseParamsB * (1 - frac * 0.72);
      projectedSizeGb = baseSizeGb * (1 - frac * 0.72);
      if (pruneRatioPct > 25) {
        warnings.push('Pruning >25% width requires recovery distillation or SFT before COMP-001 behavioral re-validation.');
      }
      invariants.push(
        { label: 'GQA Head Divisibility Check', ok: operation !== 'head_pruning' || pruneRatioPct % 12.5 === 0 || pruneRatioPct <= 25, detail: 'Preserves numHeads % numKvHeads == 0' },
        { label: 'Tensor Shape Alignment (Multiple of 64)', ok: true, detail: 'Aligned for Metal 4 NAX & CUDA Tensor Core tiles' },
        { label: 'Non-Destructive Staged Emission', ok: true, detail: 'Writes new EngineeringSubject under CAS-001' }
      );
    }

    const canStage = invariants.every((i) => i.ok);
    return { baseParamsB, baseSizeGb, projectedParamsB, projectedSizeGb, warnings, invariants, canStage };
  }, [primary, partner, operation, removeLayers, pruneRatioPct, mergeAlgorithm, tiedEmbeddings]);

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          05. Model Surgery · Sub-Engines 08 (Model Surgery) &amp; 16 (Model Merging)
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Structural Surgery &amp; Tensor Merging Workbench
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Perform non-destructive layer removal, attention-head/FFN/expert pruning, and SLERP/TIES/DARE
          model merging inside isolated staging workspaces with strict tensor-shape and tied-embedding guards.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 border-b border-slate-200 dark:border-slate-800 pb-3">
            Surgery Plan Specification
          </h2>

          <div>
            <label htmlFor="surgery-subject" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Target Subject (Read-Only CAS Source)
            </label>
            <select
              id="surgery-subject"
              value={selectedSubjectId}
              onChange={(e) => {
                setSelectedSubjectId(e.target.value);
                setStageExecuted(null);
              }}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.identity.name} ({s.identity.architectureId})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="surgery-op" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Transformation Operation
            </label>
            <select
              id="surgery-op"
              value={operation}
              onChange={(e) => {
                setOperation(e.target.value as typeof operation);
                setStageExecuted(null);
              }}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
            >
              <option value="layer_removal">Depth Pruning (Transformer Layer Removal)</option>
              <option value="head_pruning">Attention Head Pruning (GQA-Safe)</option>
              <option value="ffn_pruning">FFN Intermediate Neuron Pruning</option>
              <option value="expert_pruning">MoE Expert Pruning / Router Re-Norm</option>
              <option value="model_merge">Tensor Weight Merging (SLERP / TIES / DARE)</option>
            </select>
          </div>

          {operation === 'layer_removal' && (
            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="remove-layers" className="font-medium text-slate-700 dark:text-slate-300">
                  Layers to Excise (Mid-Stack Cosine Similarity)
                </label>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {removeLayers} layers
                </span>
              </div>
              <input
                id="remove-layers"
                type="range"
                min={1}
                max={12}
                value={removeLayers}
                onChange={(e) => setRemoveLayers(Number(e.target.value))}
                className="w-full accent-blue-700"
              />
            </div>
          )}

          {(operation === 'head_pruning' || operation === 'ffn_pruning' || operation === 'expert_pruning') && (
            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="prune-ratio" className="font-medium text-slate-700 dark:text-slate-300">
                  Structural Prune Ratio
                </label>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {pruneRatioPct}%
                </span>
              </div>
              <input
                id="prune-ratio"
                type="range"
                min={5}
                max={40}
                step={5}
                value={pruneRatioPct}
                onChange={(e) => setPruneRatioPct(Number(e.target.value))}
                className="w-full accent-blue-700"
              />
            </div>
          )}

          {operation === 'model_merge' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="merge-partner" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Secondary Merge Subject
                </label>
                <select
                  id="merge-partner"
                  value={partnerSubjectId}
                  onChange={(e) => setPartnerSubjectId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.identity.name} ({s.identity.architectureId})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="merge-algo" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Merge Algorithm
                </label>
                <select
                  id="merge-algo"
                  value={mergeAlgorithm}
                  onChange={(e) => setMergeAlgorithm(e.target.value as typeof mergeAlgorithm)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                >
                  <option value="TIES">TIES-Merging (Trim, Elect Sign, Merge)</option>
                  <option value="SLERP">SLERP (Spherical Linear Interpolation)</option>
                  <option value="DARE">DARE (Drop And REscale)</option>
                  <option value="TaskArithmetic">Task Arithmetic Vector Sum</option>
                </select>
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={tiedEmbeddings}
              onChange={(e) => setTiedEmbeddings(e.target.checked)}
              className="rounded border-slate-300 text-blue-600"
            />
            <span>Simulate tied input/output embedding weights (triggers guard)</span>
          </label>

          <button
            type="button"
            disabled={!analysis.canStage}
            onClick={() =>
              setStageExecuted(
                `Staged ${operation.replace('_', ' ')} job on ${primary?.identity.name} in ~/umep/cas/.staging/surgery-${Date.now().toString().slice(-4)} (original weights untouched).`
              )
            }
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors"
          >
            {operation === 'model_merge' ? <GitMerge className="w-4 h-4" /> : <Scissors className="w-4 h-4" />}
            <span>Stage Surgical Transformation</span>
          </button>

          {stageExecuted && (
            <div className="p-3 text-xs bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded text-emerald-900 dark:text-emerald-200">
              {stageExecuted}
            </div>
          )}
        </div>

        <div className="xl:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Baseline Parameters</div>
              <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
                {analysis.baseParamsB.toFixed(2)}B
              </div>
              <div className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                {analysis.baseSizeGb.toFixed(2)} GB on disk
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Projected Output</div>
              <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-blue-700 dark:text-blue-400">
                {analysis.projectedParamsB.toFixed(2)}B
              </div>
              <div className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                {analysis.projectedSizeGb.toFixed(2)} GB projected
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Invariant Gate</div>
              <div
                className={`mt-1.5 text-xl font-semibold ${
                  analysis.canStage ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                }`}
              >
                {analysis.canStage ? 'READY' : 'BLOCKED'}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Pre-execution tensor guard
              </div>
            </div>
          </div>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Surgical Pre-Flight Invariants
              </h2>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {analysis.invariants.map((inv) => (
                <div key={inv.label} className="px-5 py-3.5 flex items-start gap-3">
                  {inv.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 mt-0.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
                  )}
                  <div className="text-xs">
                    <div className="font-medium text-slate-900 dark:text-slate-100">{inv.label}</div>
                    <div className="text-slate-500 dark:text-slate-400 mt-0.5">{inv.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {analysis.warnings.length > 0 && (
            <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg space-y-1.5">
              {analysis.warnings.map((w) => (
                <div key={w} className="flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface KnowledgeTransferLabProps {
  subjects: EngineeringSubject[];
}

export const KnowledgeTransferLab: React.FC<KnowledgeTransferLabProps> = ({ subjects }) => {
  const [teacherId, setTeacherId] = useState(subjects[2]?.id ?? subjects[0]?.id ?? '');
  const [studentId, setStudentId] = useState(subjects[0]?.id ?? '');
  const [mode, setMode] = useState<'logit_kl' | 'feature_hidden' | 'text_synthetic' | 'ensemble'>('text_synthetic');
  const [temperature, setTemperature] = useState(2.0);
  const [alpha, setAlpha] = useState(0.65);
  const [planStatus, setPlanStatus] = useState<string | null>(null);

  const teacher = subjects.find((s) => s.id === teacherId) ?? subjects[0];
  const student = subjects.find((s) => s.id === studentId) ?? subjects[0];

  const tokenizersMatch =
    Boolean(teacher?.tokenizerSha256) &&
    Boolean(student?.tokenizerSha256) &&
    teacher?.tokenizerSha256 === student?.tokenizerSha256;

  const requiresSameTokenizer = mode === 'logit_kl';
  const blockedByTokenizer = requiresSameTokenizer && !tokenizersMatch;

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          06. Knowledge Transfer · Sub-Engine 07 (Distillation &amp; Synthetic Supervision)
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Distillation &amp; Cross-Tokenizer Transfer Planner
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Transfer reasoning and coding capabilities from large teachers into compact local students.
          Enforces TOK-001 alignment for KL-logit distillation while supporting tokenizer-decoupled
          synthetic text supervision when vocabularies differ.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 border-b border-slate-200 dark:border-slate-800 pb-3">
            Teacher / Student Transfer Contract
          </h2>

          <div>
            <label htmlFor="kt-teacher" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Teacher Model
            </label>
            <select
              id="kt-teacher"
              value={teacherId}
              onChange={(e) => {
                setTeacherId(e.target.value);
                setPlanStatus(null);
              }}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.identity.name} ({((s.resourceProfile.parameterCount ?? 0) / 1e9).toFixed(1)}B)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="kt-student" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Student Model
            </label>
            <select
              id="kt-student"
              value={studentId}
              onChange={(e) => {
                setStudentId(e.target.value);
                setPlanStatus(null);
              }}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.identity.name} ({((s.resourceProfile.parameterCount ?? 0) / 1e9).toFixed(1)}B)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="kt-mode" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Distillation Regime
            </label>
            <select
              id="kt-mode"
              value={mode}
              onChange={(e) => {
                setMode(e.target.value as typeof mode);
                setPlanStatus(null);
              }}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
            >
              <option value="text_synthetic">Text-Level Synthetic Supervision (Tokenizer-Decoupled)</option>
              <option value="logit_kl">Forward/Reverse KL Logit Distillation (Requires Identical TOK-001)</option>
              <option value="feature_hidden">Intermediate Layer Projection Matching</option>
              <option value="ensemble">Multi-Teacher Curriculum Ensemble</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="kt-temp" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Softmax Temp (τ = {temperature.toFixed(1)})
              </label>
              <input
                id="kt-temp"
                type="range"
                min={1}
                max={4}
                step={0.5}
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="w-full accent-blue-700"
              />
            </div>
            <div>
              <label htmlFor="kt-alpha" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                KL Weight (α = {alpha.toFixed(2)})
              </label>
              <input
                id="kt-alpha"
                type="range"
                min={0.1}
                max={1.0}
                step={0.05}
                value={alpha}
                onChange={(e) => setAlpha(Number(e.target.value))}
                className="w-full accent-blue-700"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={blockedByTokenizer}
            onClick={() =>
              setPlanStatus(
                `Compiled ${mode} transfer manifest: ${teacher?.identity.name} -> ${student?.identity.name} (τ=${temperature}, α=${alpha}). Ready for Training Lab lease.`
              )
            }
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>Compile Transfer Manifest</span>
          </button>

          {planStatus && (
            <div className="p-3 text-xs bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded text-emerald-900 dark:text-emerald-200">
              {planStatus}
            </div>
          )}
        </div>

        <div className="xl:col-span-7 space-y-5">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Tokenizer &amp; Memory Decoupling Verification
                </h2>
              </div>
              <span
                className={`text-xs font-mono font-medium ${
                  blockedByTokenizer ? 'text-red-700 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {blockedByTokenizer ? 'BLOCKED_TOKENIZER_MISMATCH' : 'VALID_TRANSFER_PATH'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <div className="text-slate-500 dark:text-slate-400">Teacher Tokenizer Hash</div>
                <div className="font-mono text-slate-900 dark:text-slate-100">
                  {teacher?.tokenizerSha256 ?? 'none / non-standard (.evrbin)'}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-slate-500 dark:text-slate-400">Student Tokenizer Hash</div>
                <div className="font-mono text-slate-900 dark:text-slate-100">
                  {student?.tokenizerSha256 ?? 'none / non-standard (.evrbin)'}
                </div>
              </div>
            </div>

            {blockedByTokenizer ? (
              <div className="p-3 text-xs bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded text-red-800 dark:text-red-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Direct KL-logit distillation requires identical canonical TOK-001 vocabulary mappings.
                  Switch to Text-Level Synthetic Supervision or select a teacher/student pair sharing
                  canonicalSemanticsSha256 (e.g., Gemma-3-12B-IT-BF16 &amp; Gemma-3-4B-IT-ANE-Pal4).
                </span>
              </div>
            ) : (
              <div className="p-3 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-700 dark:text-slate-300 leading-relaxed">
                {mode === 'text_synthetic'
                  ? 'Text-level offline generation caches teacher traces on disk first, so teacher and student weights never reside simultaneously in 32 GB M5 unified memory or 12 GB RTX 5070 VRAM.'
                  : 'Teacher logits are cached top-k (k=64) in BF16 during an offline pre-pass before student adapter training begins, preventing 2x memory blowup on single-host hardware.'}
              </div>
            )}
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Single-Host Distillation Memory Strategy
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Method</th>
                    <th className="px-4 py-2.5 font-medium">Tokenizer Lock</th>
                    <th className="px-4 py-2.5 font-medium">Co-Resident Weights?</th>
                    <th className="px-4 py-2.5 font-medium">32 GB M5 Viability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  <tr>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">Text-Level Synthetic</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">Decoupled (Any pair)</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">No (2-phase offline)</td>
                    <td className="px-4 py-3 text-emerald-700 dark:text-emerald-400 font-medium">Optimal (up to 24B Q4)</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">Cached Top-K Logit KL</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">Required (TOK-001)</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">No (Top-64 Parquet cache)</td>
                    <td className="px-4 py-3 text-emerald-700 dark:text-emerald-400 font-medium">Viable (requires SSD space)</td>
                  </tr>
                  <tr>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">Online Dual-Model KL</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">Required (TOK-001)</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">Yes (Teacher + Student)</td>
                    <td className="px-4 py-3 text-amber-700 dark:text-amber-400 font-medium">Small models only (&lt;=7B Q4)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
