import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Cpu,
  Download,
  GitBranch,
  Layers,
  Shield,
  Workflow,
  XCircle,
} from 'lucide-react';
import {
  EVOLUTION_LOOP_STAGES,
  PARETO_CANDIDATES,
  SEVE_PRESETS,
  UAES_LEVELS,
  UCRE_PRESETS,
  UGIR_PROPERTIES,
  UIEF_DIMENSIONS,
  UPLOADED_LINEAGE_SCRIPTS,
  USM_SUBSYSTEMS,
  evaluateSeveTransformation,
  evaluateUaesAuthorization,
  runUcreReasoningCycle,
  scheduleUriWorkload,
  simulateSiaAcceptanceRun,
  type UaesAuthLevel,
  type UaesGateRequest,
  type UriWorkloadInput,
  type UsmSubsystem,
} from '../engine/sia';
import { SiaLineageCatalog } from './SiaLineageCatalog';
import { SiaHardwareProfiler } from './SiaHardwareProfiler';
import { SiaBatchParetoSimulator } from './SiaBatchParetoSimulator';
import type { AppliedFoundryPreset } from '../engine/closedLoop';

type SiaTab = 'ucre' | 'acceptance' | 'governance' | 'batch_pareto' | 'lineage';

export interface SiaWorkbenchProps {
  appliedFoundryPreset?: AppliedFoundryPreset | null;
}

const STATUS_TEXT_CLASS: Record<string, string> = {
  PASSED: 'text-emerald-700 dark:text-emerald-400',
  VERIFIED: 'text-emerald-700 dark:text-emerald-400',
  RETAINED: 'text-emerald-700 dark:text-emerald-400',
  CONVERGED: 'text-emerald-700 dark:text-emerald-400',
  AUTHORIZED: 'text-emerald-700 dark:text-emerald-400',
  PROMOTED_WITH_ROLLBACK: 'text-emerald-700 dark:text-emerald-400',
  KNOWN: 'text-emerald-700 dark:text-emerald-400',
  PRESERVED_OPAQUE: 'text-sky-700 dark:text-sky-400',
  INFERRED: 'text-sky-700 dark:text-sky-400',
  GUARDED: 'text-amber-700 dark:text-amber-400',
  BLOCKED: 'text-amber-700 dark:text-amber-400',
  AWAITING_HUMAN_APPROVAL: 'text-amber-700 dark:text-amber-400',
  BLOCKED_BY_POLICY: 'text-amber-700 dark:text-amber-400',
  UNKNOWN: 'text-amber-700 dark:text-amber-400',
  SKIPPED: 'text-slate-500 dark:text-slate-400',
  PRUNED_LOW_EVIDENCE: 'text-slate-500 dark:text-slate-400',
  FAILED: 'text-rose-700 dark:text-rose-400',
  REJECTED: 'text-rose-700 dark:text-rose-400',
  REJECTED_DEVIATION: 'text-rose-700 dark:text-rose-400',
  ROLLED_BACK: 'text-rose-700 dark:text-rose-400',
  CONTRADICTORY: 'text-rose-700 dark:text-rose-400',
  PRUNED_CONTRADICTION: 'text-rose-700 dark:text-rose-400',
  PRUNED_RISK_GUARD: 'text-rose-700 dark:text-rose-400',
  DENIED_INSUFFICIENT_LEVEL: 'text-rose-700 dark:text-rose-400',
  DENIED_UNVERIFIED_MUTATION: 'text-rose-700 dark:text-rose-400',
  DENIED_MISSING_HUMAN_APPROVAL: 'text-amber-700 dark:text-amber-400',
};

export const SiaWorkbench: React.FC<SiaWorkbenchProps> = ({
  appliedFoundryPreset = null,
}) => {
  const [activeTab, setActiveTab] = useState<SiaTab>('ucre');

  // Tab 1: UCRE / CECI state
  const [prompt, setPrompt] = useState(UCRE_PRESETS[0].prompt);
  const [contextNote, setContextNote] = useState(UCRE_PRESETS[0].contextNote);
  const [maxBranches, setMaxBranches] = useState(6);
  const [maxDepth, setMaxDepth] = useState(6);
  const [seed, setSeed] = useState(42);
  const [counterfactualMode, setCounterfactualMode] = useState(false);

  // Tab 2: SIA-F1 13-Step Acceptance & USM state
  const [targetMemReduction, setTargetMemReduction] = useState(30);
  const [maxAccDrop, setMaxAccDrop] = useState(0.5);
  const [authLevel, setAuthLevel] = useState<UaesAuthLevel>('P4');
  const [humanApproved, setHumanApproved] = useState(true);
  const [simulateSeveFailure, setSimulateSeveFailure] = useState(false);
  const [showEnvelopeJson, setShowEnvelopeJson] = useState(false);
  const [usmLayerFilter, setUsmLayerFilter] = useState<'All' | UsmSubsystem['layer']>('All');

  // Tab 3: URI, SEVE, UGIR, UAES state
  const [uriInput, setUriInput] = useState<UriWorkloadInput>({
    modelSizeGb: 7.4,
    activationMb: 512,
    computeGflops: 4200,
    payloadTransferMb: 120,
    budgetCapUsd: 0.05,
    preferLowPower: false,
    allowCloudBurst: false,
  });
  const [sevePresetId, setSevePresetId] = useState<string>(SEVE_PRESETS[0].id);
  const [seveTolPct, setSeveTolPct] = useState<number>(0.5);
  const [showUgirTable, setShowUgirTable] = useState(true);
  const [gateReq, setGateReq] = useState<UaesGateRequest>({
    level: 'P4',
    action: 'PROMOTE_TO_PRODUCTION',
    seveVerified: true,
    independentEvalPassed: true,
    humanApproved: false,
  });

  const ucreResult = useMemo(
    () =>
      runUcreReasoningCycle({
        prompt,
        contextNote,
        maxBranches,
        maxDepth,
        counterfactualMode,
        seed,
      }),
    [prompt, contextNote, maxBranches, maxDepth, counterfactualMode, seed]
  );

  const acceptanceResult = useMemo(
    () =>
      simulateSiaAcceptanceRun({
        workloadId: 'gemma3-12b-evrd-v1',
        targetMemoryReductionPct: targetMemReduction,
        maxAccuracyDropPct: maxAccDrop,
        authorizationLevel: authLevel,
        humanApproved,
        simulateSeveFailure,
      }),
    [targetMemReduction, maxAccDrop, authLevel, humanApproved, simulateSeveFailure]
  );

  const filteredUsm = useMemo(
    () =>
      usmLayerFilter === 'All'
        ? USM_SUBSYSTEMS
        : USM_SUBSYSTEMS.filter((s) => s.layer === usmLayerFilter),
    [usmLayerFilter]
  );

  const uriDecision = useMemo(() => scheduleUriWorkload(uriInput), [uriInput]);
  const seveRecord = useMemo(
    () => evaluateSeveTransformation(sevePresetId, seveTolPct),
    [sevePresetId, seveTolPct]
  );
  const gateDecision = useMemo(() => evaluateUaesAuthorization(gateReq), [gateReq]);

  const handleDownloadEnvelope = () => {
    const blob = new Blob([JSON.stringify(acceptanceResult.envelope, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${acceptanceResult.envelope.execution_id}_uec_envelope.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header & Navigation Tabs */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-blue-700 dark:text-blue-400">
              Domain 16 · Foundation Release 1 (SIA-F1) &amp; CECI
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              Sovereign Intelligence Architecture &amp; Conditional Reasoning
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-3xl">
              Connective foundation linking Nova-Claw, EVRD, UMEP, Local Spark, dtevolve, UAI, and Obsidian
              through bounded conditional reasoning (UCRE), canonical execution envelopes (UEC), semantic verification
              (SEVE), cost-aware hardware routing (URI), and graduated autonomy governance (P0–P4).
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 border border-slate-200 dark:border-slate-800 rounded-md px-4 py-2.5 bg-slate-50 dark:bg-slate-950 font-mono text-xs tabular-nums shrink-0">
            <div>
              <div className="text-[10px] uppercase text-slate-500">USM Subsystems</div>
              <div className="font-semibold text-slate-900 dark:text-slate-100">{USM_SUBSYSTEMS.length}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-slate-500">Acceptance Flow</div>
              <div className="font-semibold text-slate-900 dark:text-slate-100">13 Steps</div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-slate-500">Lineage Scripts</div>
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                {UPLOADED_LINEAGE_SCRIPTS.length} .py
              </div>
            </div>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="SIA-F1 Workbench Sections"
          className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2"
        >
          {(
            [
              { id: 'ucre', label: 'UCRE & CECI Engine', icon: GitBranch },
              { id: 'acceptance', label: 'SIA-F1 Acceptance & UEC', icon: Workflow },
              { id: 'governance', label: 'UGIR, SEVE, URI & Governance', icon: Shield },
              { id: 'batch_pareto', label: 'Batch Pareto Simulator', icon: Layers },
              { id: 'lineage', label: `Python Lineage (${UPLOADED_LINEAGE_SCRIPTS.length})`, icon: Compass },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`sia-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs rounded-md border transition-colors whitespace-nowrap ${
                  active
                    ? 'border-blue-600 bg-blue-600 text-white font-semibold'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {appliedFoundryPreset && (
        <div
          data-testid="sia-foundry-preset-banner"
          className="px-4 py-2.5 rounded-lg border border-blue-200 dark:border-blue-900/70 bg-blue-50/70 dark:bg-blue-950/30 flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
        >
          <span className="text-blue-900 dark:text-blue-200">
            <strong>EVR-Ω Preset Synced ({appliedFoundryPreset.presetId}):</strong>{' '}
            {appliedFoundryPreset.candidateName} · Target Node {appliedFoundryPreset.siaTargetNodeId} · Footprint {appliedFoundryPreset.siaModelFootprintGb} GB · Max Latency ≤ {appliedFoundryPreset.siaConstraints.maxLatencyMs}ms
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            SHA-256 {appliedFoundryPreset.presetSha256.slice(0, 12)}…
          </span>
        </div>
      )}

      {/* Real-Time Local Hardware Profiler (VRAM, Unified Bandwidth & Thermal Throttles) */}
      <SiaHardwareProfiler
        onOpenBatchPareto={() => setActiveTab('batch_pareto')}
        appliedFoundryPreset={appliedFoundryPreset}
      />

      {/* TAB 1: UCRE & CECI 6-Layer Engine */}
      {activeTab === 'ucre' && (
        <div className="space-y-5">
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Universal Conditional Reasoning Engine (UCRE · 6-Layer CECI Cycle)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Evaluates bounded competing hypotheses with contradiction scanning, risk guards, counterfactual probes, and explicit epistemic tagging.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {UCRE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`ucre-preset-${preset.id}`}
                    onClick={() => {
                      setPrompt(preset.prompt);
                      setContextNote(preset.contextNote);
                    }}
                    className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 space-y-3">
                <div>
                  <label
                    htmlFor="ucre-prompt-input"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Conditional Objective / Task Statement
                  </label>
                  <textarea
                    id="ucre-prompt-input"
                    rows={3}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ucre-context-input"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Hardware / Policy Context Note
                  </label>
                  <input
                    id="ucre-context-input"
                    type="text"
                    value={contextNote}
                    onChange={(e) => setContextNote(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="lg:col-span-4 border border-slate-200 dark:border-slate-800 rounded-md p-3.5 bg-slate-50 dark:bg-slate-950 space-y-3 text-xs">
                <div className="font-medium text-slate-800 dark:text-slate-200">
                  Bounded Search Budget
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <label className="block">
                    <span className="text-[11px] text-slate-500">Branches</span>
                    <input
                      type="number"
                      min={2}
                      max={6}
                      value={maxBranches}
                      onChange={(e) => setMaxBranches(Number(e.target.value) || 6)}
                      className="mt-1 w-full px-2 py-1.5 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-slate-500">Max Depth</span>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={maxDepth}
                      onChange={(e) => setMaxDepth(Number(e.target.value) || 6)}
                      className="mt-1 w-full px-2 py-1.5 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-slate-500">RNG Seed</span>
                    <input
                      type="number"
                      value={seed}
                      onChange={(e) => setSeed(Number(e.target.value) || 0)}
                      className="mt-1 w-full px-2 py-1.5 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </label>
                </div>
                <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={counterfactualMode}
                    onChange={(e) => setCounterfactualMode(e.target.checked)}
                    className="rounded border-slate-400 text-blue-600 focus:ring-blue-600"
                  />
                  <span className="text-slate-700 dark:text-slate-300">
                    Enable Counterfactual Stress Probe
                  </span>
                </label>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                  Invariant: <span className="font-mono text-slate-700 dark:text-slate-300">exhaustiveEnumerationClaimed = false</span>
                </div>
              </div>
            </div>

            {/* Deterministic Summary Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-md divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="p-3">
                <div className="text-[11px] text-slate-500">Epistemic State</div>
                <div
                  data-testid="ucre-epistemic-state"
                  className={`mt-0.5 text-sm font-mono font-semibold ${
                    STATUS_TEXT_CLASS[ucreResult.epistemicSummary] ?? 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {ucreResult.epistemicSummary}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                  {ucreResult.wordCount} words · {ucreResult.shannonEntropy} bits entropy
                </div>
              </div>
              <div className="p-3">
                <div className="text-[11px] text-slate-500">Winning Hypothesis</div>
                <div className="mt-0.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {ucreResult.winningHypothesis}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                  Retained {ucreResult.retainedCount} · Pruned {ucreResult.prunedCount}
                </div>
              </div>
              <div className="p-3">
                <div className="text-[11px] text-slate-500">Arbiter Decision</div>
                <div
                  data-testid="ucre-arbiter-decision"
                  className="mt-0.5 text-xs font-mono text-slate-900 dark:text-slate-100 break-words"
                >
                  {ucreResult.arbiterDecision}
                </div>
              </div>
              <div className="p-3">
                <div className="text-[11px] text-slate-500">Replay Digest (SHA-256)</div>
                <div className="mt-0.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {ucreResult.cycleHash}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Oscillation Guard: {ucreResult.oscillationDetected ? 'Engaged' : 'Clear'}
                </div>
              </div>
            </div>

            {(ucreResult.contradictions.length > 0 || ucreResult.riskFlags.length > 0) && (
              <div className="border border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 rounded-md p-3.5 text-xs space-y-1.5">
                <div className="flex items-center gap-2 font-semibold text-rose-800 dark:text-rose-300">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Deterministic Verification Guards Triggered
                </div>
                {ucreResult.contradictions.map((c) => (
                  <div key={c} className="text-rose-700 dark:text-rose-300 font-mono">
                    CONTRADICTION: {c}
                  </div>
                ))}
                {ucreResult.riskFlags.map((r) => (
                  <div key={r} className="text-rose-700 dark:text-rose-300 font-mono">
                    RISK_GUARD: {r}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 6-Layer CECI Pipeline Trace */}
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                CECI 6-Layer Execution Trace
              </h3>
              <span className="text-xs font-mono text-slate-500">Bounded Possibility Space</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-950 text-[11px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Layer</th>
                    <th className="px-4 py-2.5 font-medium">Mechanism</th>
                    <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">In -&gt; Out</th>
                    <th className="px-4 py-2.5 font-medium whitespace-nowrap">Verdict</th>
                    <th className="px-4 py-2.5 font-medium">Measured Cycle Trace</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {ucreResult.layers.map((layer) => (
                    <tr key={layer.layerNumber} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        L{layer.layerNumber} · {layer.name}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">{layer.role}</td>
                      <td className="px-4 py-2.5 font-mono tabular-nums text-right text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {layer.inputCount} -&gt; {layer.outputCount}
                      </td>
                      <td
                        className={`px-4 py-2.5 font-mono font-semibold whitespace-nowrap ${
                          STATUS_TEXT_CLASS[layer.verdict] ?? ''
                        }`}
                      >
                        {layer.verdict}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{layer.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Competing Hypotheses Table */}
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Competing Hypotheses &amp; Pruning Ledger
              </h3>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {ucreResult.branches.length} branches evaluated
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-950 text-[11px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Branch</th>
                    <th className="px-4 py-2.5 font-medium whitespace-nowrap">Epistemic</th>
                    <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Evidence</th>
                    <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Confidence</th>
                    <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Risk Pen.</th>
                    <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Net Utility</th>
                    <th className="px-4 py-2.5 font-medium whitespace-nowrap">Status</th>
                    <th className="px-4 py-2.5 font-medium">Rationale</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {ucreResult.branches.map((br) => {
                    const isWinner = br.id === ucreResult.winningBranchId;
                    return (
                      <tr
                        key={br.id}
                        className={
                          isWinner
                            ? 'bg-blue-50/50 dark:bg-blue-950/30'
                            : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                        }
                      >
                        <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {br.name}
                          {isWinner && (
                            <span className="ml-2 text-[10px] font-mono uppercase text-blue-700 dark:text-blue-400">
                              [SELECTED]
                            </span>
                          )}
                        </td>
                        <td
                          className={`px-4 py-2.5 font-mono whitespace-nowrap ${
                            STATUS_TEXT_CLASS[br.epistemicState] ?? ''
                          }`}
                        >
                          {br.epistemicState}
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                          {br.evidenceScore.toFixed(3)}
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                          {br.confidence.toFixed(3)}
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-right whitespace-nowrap text-rose-600 dark:text-rose-400">
                          {br.riskPenalty > 0 ? `-${br.riskPenalty.toFixed(2)}` : '0.00'}
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-right font-semibold whitespace-nowrap">
                          {br.netUtility.toFixed(3)}
                        </td>
                        <td
                          className={`px-4 py-2.5 font-mono font-semibold whitespace-nowrap ${
                            STATUS_TEXT_CLASS[br.status] ?? ''
                          }`}
                        >
                          {br.status}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">{br.rationale}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SIA-F1 13-Step Acceptance Demonstration, UEC & USM */}
      {activeTab === 'acceptance' && (
        <div className="space-y-5">
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  First Real Cross-Project Acceptance Demonstration (13-Step UEC-1.0 Run)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Objective: Reduce memory consumption of an existing supported inference workload without exceeding accuracy tolerance.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowEnvelopeJson((v) => !v)}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  {showEnvelopeJson ? 'Hide UEC JSON' : 'Inspect UEC Envelope'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadEnvelope}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export UEC JSON
                </button>
              </div>
            </div>

            {/* Interactive Acceptance Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 p-3.5 border border-slate-200 dark:border-slate-800 rounded-md bg-slate-50 dark:bg-slate-950 text-xs items-end">
              <label className="block lg:col-span-2">
                <span className="text-[11px] text-slate-500">Memory Target (%)</span>
                <input
                  type="number"
                  min={10}
                  max={45}
                  value={targetMemReduction}
                  onChange={(e) => setTargetMemReduction(Number(e.target.value) || 30)}
                  className="mt-1 w-full px-2.5 py-1.5 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="block lg:col-span-2">
                <span className="text-[11px] text-slate-500">Max Acc Drop (%)</span>
                <input
                  type="number"
                  step={0.1}
                  min={0.1}
                  max={3}
                  value={maxAccDrop}
                  onChange={(e) => setMaxAccDrop(Number(e.target.value) || 0.5)}
                  className="mt-1 w-full px-2.5 py-1.5 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="block sm:col-span-2 lg:col-span-4">
                <span className="text-[11px] text-slate-500">UAES Tier</span>
                <select
                  value={authLevel}
                  onChange={(e) => setAuthLevel(e.target.value as UaesAuthLevel)}
                  className="mt-1 w-full px-2.5 py-1.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {UAES_LEVELS.map((l) => (
                    <option key={l.level} value={l.level}>
                      {l.level} · {l.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 py-2 cursor-pointer lg:col-span-2 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={humanApproved}
                  onChange={(e) => setHumanApproved(e.target.checked)}
                  className="rounded border-slate-400 text-blue-600"
                />
                <span className="text-slate-700 dark:text-slate-300">Human Sign-Off</span>
              </label>
              <label className="flex items-center gap-2 py-2 cursor-pointer lg:col-span-2 whitespace-nowrap">
                <input
                  type="checkbox"
                  data-testid="acceptance-simulate-seve-fail"
                  checked={simulateSeveFailure}
                  onChange={(e) => setSimulateSeveFailure(e.target.checked)}
                  className="rounded border-slate-400 text-rose-600"
                />
                <span className="text-rose-700 dark:text-rose-400 font-medium">
                  Inject SEVE Failure
                </span>
              </label>
            </div>

            {/* Outcome Summary Strip */}
            <div className="grid grid-cols-1 md:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-md divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="p-3">
                <div className="text-[11px] text-slate-500">Final UEC Status</div>
                <div
                  data-testid="acceptance-final-status"
                  className={`mt-0.5 text-xs font-mono font-semibold ${
                    STATUS_TEXT_CLASS[acceptanceResult.envelope.final_status] ?? ''
                  }`}
                >
                  {acceptanceResult.envelope.final_status}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                  {acceptanceResult.envelope.execution_id}
                </div>
              </div>
              <div className="p-3">
                <div className="text-[11px] text-slate-500">Measured VRAM / Accuracy</div>
                <div className="mt-0.5 text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  -{acceptanceResult.envelope.verification_results.measured_memory_reduction_pct}% VRAM · -
                  {acceptanceResult.envelope.verification_results.measured_accuracy_drop_pct}% Acc
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                  Peak {acceptanceResult.envelope.cost_and_resource_metrics.peak_vram_gb} GB ·{' '}
                  {acceptanceResult.envelope.cost_and_resource_metrics.wall_time_ms} ms
                </div>
              </div>
              <div className="p-3 md:col-span-2">
                <div className="text-[11px] text-slate-500">Deterministic Governance Verdict</div>
                <div className="mt-0.5 text-xs text-slate-800 dark:text-slate-200">
                  {acceptanceResult.summaryVerdict}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-0.5 truncate">
                  Rollback: {acceptanceResult.envelope.verification_results.rollback_reference}
                </div>
              </div>
            </div>

            {showEnvelopeJson && (
              <pre
                data-testid="uec-envelope-json"
                className="p-4 rounded-md bg-slate-950 text-slate-200 text-[11px] font-mono overflow-auto max-h-80 border border-slate-800"
              >
                {JSON.stringify(acceptanceResult.envelope, null, 2)}
              </pre>
            )}
          </div>

          {/* 13-Step Acceptance Workflow Table */}
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                13-Step End-to-End Cross-Project Execution Sequence
              </h3>
              <span className="text-xs font-mono text-slate-500">
                Trace: {acceptanceResult.envelope.trace_id}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-950 text-[11px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5 font-medium whitespace-nowrap">#</th>
                    <th className="px-4 py-2.5 font-medium whitespace-nowrap">Subsystem</th>
                    <th className="px-4 py-2.5 font-medium">Action</th>
                    <th className="px-4 py-2.5 font-medium">Contract Output &amp; Evidence</th>
                    <th className="px-4 py-2.5 font-medium whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {acceptanceResult.steps.map((s) => (
                    <tr key={s.step} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {String(s.step).padStart(2, '0')}
                      </td>
                      <td className="px-4 py-2 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {s.subsystem}
                      </td>
                      <td className="px-4 py-2 text-slate-700 dark:text-slate-300">{s.action}</td>
                      <td className="px-4 py-2 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                        {s.contractOutput}
                      </td>
                      <td
                        className={`px-4 py-2 font-mono font-semibold whitespace-nowrap ${
                          STATUS_TEXT_CLASS[s.status] ?? ''
                        }`}
                      >
                        {s.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Universal System Model (USM) 13-Subsystem Contract Registry */}
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Universal System Model (USM) · Common Ecosystem Contract
                </h3>
                <p className="text-[11px] text-slate-500">
                  capabilities -&gt; inputs -&gt; execution -&gt; outputs -&gt; evidence -&gt; status
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    'All',
                    'Connective Foundation',
                    'Execution & Serving',
                    'Reasoning & Evolution',
                    'Knowledge & Governance',
                  ] as const
                ).map((layer) => (
                  <button
                    key={layer}
                    type="button"
                    onClick={() => setUsmLayerFilter(layer)}
                    className={`px-2.5 py-1 text-[11px] rounded border whitespace-nowrap ${
                      usmLayerFilter === layer
                        ? 'border-blue-600 bg-blue-600 text-white font-medium'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {layer}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-950 text-[11px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5 font-medium whitespace-nowrap">Subsystem</th>
                    <th className="px-4 py-2.5 font-medium">Capabilities</th>
                    <th className="px-4 py-2.5 font-medium">Existing Foundation</th>
                    <th className="px-4 py-2.5 font-medium">Remaining SIA-F1 Requirement</th>
                    <th className="px-4 py-2.5 font-medium whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredUsm.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">{sub.name}</div>
                        <div className="text-[11px] text-slate-500">{sub.layer}</div>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                        {sub.commonInterface.capabilities}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400">
                        {sub.existingFoundation}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                        {sub.remainingRequirement}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {sub.commonInterface.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: UGIR, SEVE, URI Scheduler & UAES Governance */}
      {activeTab === 'governance' && (
        <div className="space-y-5">
          {/* URI 4-Node Cost-Aware Scheduler */}
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Universal Resource Intelligence (URI) · Transfer vs Local Placement Scheduler
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Evaluates compute, model load, transfer overhead, energy, and USD cost across your 4 hardware tiers. Explicitly flags when distribution is slower than local execution.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  data-testid="uri-preset-local"
                  onClick={() =>
                    setUriInput({
                      modelSizeGb: 7.4,
                      activationMb: 512,
                      computeGflops: 4200,
                      payloadTransferMb: 120,
                      budgetCapUsd: 0.05,
                      preferLowPower: false,
                      allowCloudBurst: false,
                    })
                  }
                  className="px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  7.4 GB Local Task
                </button>
                <button
                  type="button"
                  data-testid="uri-preset-m5"
                  onClick={() =>
                    setUriInput({
                      modelSizeGb: 18.0,
                      activationMb: 1024,
                      computeGflops: 9500,
                      payloadTransferMb: 85,
                      budgetCapUsd: 0.05,
                      preferLowPower: false,
                      allowCloudBurst: false,
                    })
                  }
                  className="px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  18 GB Unified (M5)
                </button>
                <button
                  type="button"
                  data-testid="uri-preset-burst"
                  onClick={() =>
                    setUriInput({
                      modelSizeGb: 28.0,
                      activationMb: 2048,
                      computeGflops: 36000,
                      payloadTransferMb: 160,
                      budgetCapUsd: 0.25,
                      preferLowPower: false,
                      allowCloudBurst: true,
                    })
                  }
                  className="px-2.5 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  28 GB Cloud Burst
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 p-3.5 border border-slate-200 dark:border-slate-800 rounded-md bg-slate-50 dark:bg-slate-950 text-xs">
              <label className="block">
                <span className="text-[11px] text-slate-500">Model Size (GB)</span>
                <input
                  type="number"
                  step={0.5}
                  min={0.5}
                  max={44}
                  value={uriInput.modelSizeGb}
                  onChange={(e) => setUriInput((p) => ({ ...p, modelSizeGb: Number(e.target.value) || 1 }))}
                  className="mt-1 w-full px-2 py-1.5 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-500">Compute (GFLOPs)</span>
                <input
                  type="number"
                  step={500}
                  min={100}
                  value={uriInput.computeGflops}
                  onChange={(e) => setUriInput((p) => ({ ...p, computeGflops: Number(e.target.value) || 100 }))}
                  className="mt-1 w-full px-2 py-1.5 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-500">Payload (MB)</span>
                <input
                  type="number"
                  step={20}
                  min={1}
                  value={uriInput.payloadTransferMb}
                  onChange={(e) => setUriInput((p) => ({ ...p, payloadTransferMb: Number(e.target.value) || 1 }))}
                  className="mt-1 w-full px-2 py-1.5 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-500">Budget Cap ($)</span>
                <input
                  type="number"
                  step={0.01}
                  min={0}
                  value={uriInput.budgetCapUsd}
                  onChange={(e) => setUriInput((p) => ({ ...p, budgetCapUsd: Number(e.target.value) || 0 }))}
                  className="mt-1 w-full px-2 py-1.5 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </label>
              <label className="flex items-center gap-2 pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={uriInput.preferLowPower}
                  onChange={(e) => setUriInput((p) => ({ ...p, preferLowPower: e.target.checked }))}
                  className="rounded border-slate-400 text-blue-600"
                />
                <span>Low Power</span>
              </label>
              <label className="flex items-center gap-2 pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={uriInput.allowCloudBurst}
                  onChange={(e) => setUriInput((p) => ({ ...p, allowCloudBurst: e.target.checked }))}
                  className="rounded border-slate-400 text-blue-600"
                />
                <span>Allow Burst</span>
              </label>
            </div>

            <div className="p-3.5 border border-slate-200 dark:border-slate-800 rounded-md bg-slate-50 dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <span className="text-slate-500">Recommended Placement: </span>
                <strong
                  data-testid="uri-recommended-node"
                  className="font-mono text-slate-900 dark:text-slate-100"
                >
                  {uriDecision.recommendedNodeName}
                </strong>
                <p className="text-slate-600 dark:text-slate-400 mt-0.5">{uriDecision.rationale}</p>
              </div>
              <div className="font-mono text-[11px] whitespace-nowrap shrink-0 text-slate-700 dark:text-slate-300">
                Offload Worthwhile: {uriDecision.distributionWorthwhile ? 'YES' : 'NO (STAY LOCAL)'}
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-md">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-950 text-[11px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Hardware Node</th>
                    <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Transfer</th>
                    <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Load</th>
                    <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Compute</th>
                    <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Total Time</th>
                    <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Energy</th>
                    <th className="px-4 py-2.5 font-medium text-right whitespace-nowrap">Est. USD</th>
                    <th className="px-4 py-2.5 font-medium">Feasibility</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {uriDecision.evaluations.map((ev) => {
                    const isBest = ev.nodeId === uriDecision.recommendedNodeId;
                    return (
                      <tr
                        key={ev.nodeId}
                        className={
                          isBest
                            ? 'bg-blue-50/50 dark:bg-blue-950/30'
                            : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                        }
                      >
                        <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {ev.nodeName}
                          {isBest && (
                            <span className="ml-2 text-[10px] font-mono text-blue-700 dark:text-blue-400">
                              [SELECTED]
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                          {ev.transferMs.toFixed(1)} ms
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                          {ev.loadMs.toFixed(1)} ms
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                          {ev.computeMs.toFixed(1)} ms
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-right font-semibold whitespace-nowrap">
                          {ev.totalMs.toFixed(1)} ms
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                          {ev.energyJoules.toFixed(1)} J
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                          ${ev.estimatedCostUsd.toFixed(4)}
                        </td>
                        <td className="px-4 py-2.5 text-xs">
                          {ev.rejectionReason ? (
                            <span className="text-rose-700 dark:text-rose-400">{ev.rejectionReason}</span>
                          ) : (
                            <span className="text-emerald-700 dark:text-emerald-400 font-mono">FEASIBLE</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* SEVE 8-Dimension Verifier & UGIR 9-Property Specification */}
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  SEVE 8-Dimension Verification &amp; UGIR 9-Property Contract
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Verifies every UCGI/UGIR graph transformation numerically and behaviorally while preserving opaque operators safely.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  aria-label="Select SEVE transformation preset"
                  value={sevePresetId}
                  onChange={(e) => setSevePresetId(e.target.value)}
                  className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  {SEVE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-1.5">
                  <span className="text-slate-500">Acc Tol %</span>
                  <input
                    type="number"
                    step={0.1}
                    min={0.1}
                    max={5}
                    value={seveTolPct}
                    onChange={(e) => setSeveTolPct(Number(e.target.value) || 0.5)}
                    className="w-16 px-2 py-1.5 font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-md divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 bg-slate-50 dark:bg-slate-950 text-xs">
              <div className="p-3">
                <div className="text-[11px] text-slate-500">SEVE Status</div>
                <div
                  data-testid="seve-status"
                  className={`mt-0.5 font-mono font-semibold ${
                    STATUS_TEXT_CLASS[seveRecord.verificationStatus] ?? ''
                  }`}
                >
                  {seveRecord.verificationStatus}
                </div>
                <div className="text-[11px] font-mono text-slate-500">{seveRecord.transformationId}</div>
              </div>
              <div className="p-3">
                <div className="text-[11px] text-slate-500">UGIR Graph Hash Pair</div>
                <div className="mt-0.5 font-mono text-[11px] text-slate-800 dark:text-slate-200 truncate">
                  {seveRecord.originalGraphHash} -&gt; {seveRecord.modifiedGraphHash}
                </div>
                <div className="text-[11px] text-slate-500">{seveRecord.backend}</div>
              </div>
              <div className="p-3">
                <div className="text-[11px] text-slate-500">Memory Saved / Acc Delta</div>
                <div className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  -{seveRecord.taskLevelEvaluation.memorySavedPct.toFixed(1)}% ·{' '}
                  {seveRecord.taskLevelEvaluation.accuracyDeltaPct.toFixed(2)}%
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-500">
                  KL {seveRecord.numericalDeviation.klDivergence.toFixed(4)} · cos{' '}
                  {seveRecord.numericalDeviation.cosineSimilarity.toFixed(4)}
                </div>
              </div>
              <div className="p-3">
                <div className="text-[11px] text-slate-500">Rollback Reference</div>
                <div className="mt-0.5 font-mono text-[11px] text-slate-800 dark:text-slate-200 truncate">
                  {seveRecord.rollbackReference}
                </div>
                <div className="text-[11px] text-slate-500">{seveRecord.transformationType}</div>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-md">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-950 text-[11px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-2 font-medium">SEVE Dimension</th>
                    <th className="px-4 py-2 font-medium">Check Metric</th>
                    <th className="px-4 py-2 font-medium text-right whitespace-nowrap">Threshold</th>
                    <th className="px-4 py-2 font-medium text-right whitespace-nowrap">Measured</th>
                    <th className="px-4 py-2 font-medium whitespace-nowrap">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {seveRecord.dimensions.map((d) => (
                    <tr key={d.dimension}>
                      <td className="px-4 py-2 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {d.dimension}
                      </td>
                      <td className="px-4 py-2 text-slate-600 dark:text-slate-400">{d.metric}</td>
                      <td className="px-4 py-2 font-mono tabular-nums text-right whitespace-nowrap">
                        {d.threshold}
                      </td>
                      <td className="px-4 py-2 font-mono tabular-nums text-right whitespace-nowrap">
                        {d.measured}
                      </td>
                      <td className="px-4 py-2 font-mono font-semibold whitespace-nowrap">
                        <span
                          className={
                            d.passed
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }
                        >
                          {d.passed ? 'PASS' : 'FAIL'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowUgirTable((v) => !v)}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
              >
                {showUgirTable ? 'Hide UGIR 9-Property Specification' : 'Show UGIR 9-Property Specification'}
              </button>
              {showUgirTable && (
                <div className="mt-2 overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-md">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-slate-950 text-[11px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-2 font-medium whitespace-nowrap">UGIR Property</th>
                        <th className="px-4 py-2 font-medium">Formal Meaning</th>
                        <th className="px-4 py-2 font-medium">Deterministic Invariant</th>
                        <th className="px-4 py-2 font-medium">Opaque-Operator Preservation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {UGIR_PROPERTIES.map((prop) => (
                        <tr key={prop.property}>
                          <td className="px-4 py-2 font-mono font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                            {prop.property}
                          </td>
                          <td className="px-4 py-2 text-slate-600 dark:text-slate-400">{prop.meaning}</td>
                          <td className="px-4 py-2 text-slate-700 dark:text-slate-300">{prop.invariant}</td>
                          <td className="px-4 py-2 text-slate-600 dark:text-slate-400">{prop.opaqueRule}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* UAES P0-P4 Policy Gate, Evolution Loop, UIEF & 7-Objective Pareto Vector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  UAES Graduated Autonomy Gate (P0–P4)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Hard safety boundary: self-evolution never mutates production without SEVE + Eval + Human Sign-Off.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="block">
                  <span className="text-[11px] text-slate-500">Active Level</span>
                  <select
                    value={gateReq.level}
                    onChange={(e) => setGateReq((p) => ({ ...p, level: e.target.value as UaesAuthLevel }))}
                    className="mt-1 w-full px-2.5 py-1.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    {UAES_LEVELS.map((l) => (
                      <option key={l.level} value={l.level}>
                        {l.level} · {l.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-[11px] text-slate-500">Requested Action</span>
                  <select
                    value={gateReq.action}
                    onChange={(e) =>
                      setGateReq((p) => ({
                        ...p,
                        action: e.target.value as UaesGateRequest['action'],
                      }))
                    }
                    className="mt-1 w-full px-2.5 py-1.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    <option value="OBSERVE_TELEMETRY">OBSERVE_TELEMETRY (P0)</option>
                    <option value="PROPOSE_BRANCH">PROPOSE_BRANCH (P1)</option>
                    <option value="RUN_SANDBOX_EXPERIMENT">RUN_SANDBOX_EXPERIMENT (P2)</option>
                    <option value="EXECUTE_APPROVED_TASK">EXECUTE_APPROVED_TASK (P3)</option>
                    <option value="PROMOTE_TO_PRODUCTION">PROMOTE_TO_PRODUCTION (P4)</option>
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap gap-4 text-xs">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gateReq.seveVerified}
                    onChange={(e) => setGateReq((p) => ({ ...p, seveVerified: e.target.checked }))}
                  />
                  SEVE Verified
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gateReq.independentEvalPassed}
                    onChange={(e) => setGateReq((p) => ({ ...p, independentEvalPassed: e.target.checked }))}
                  />
                  Independent Eval Passed
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gateReq.humanApproved}
                    onChange={(e) => setGateReq((p) => ({ ...p, humanApproved: e.target.checked }))}
                  />
                  Human Approved
                </label>
              </div>
              <div className="p-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs flex items-start gap-2.5">
                {gateDecision.allowed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <div
                    data-testid="uaes-gate-verdict"
                    className={`font-mono font-semibold ${STATUS_TEXT_CLASS[gateDecision.verdict] ?? ''}`}
                  >
                    {gateDecision.verdict}
                  </div>
                  <div className="text-slate-600 dark:text-slate-400 mt-0.5">{gateDecision.reason}</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                5-Stage Bounded Evolution Loop &amp; 6 UIEF Dimensions
              </h3>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-md text-xs">
                {EVOLUTION_LOOP_STAGES.map((st) => (
                  <div key={st.stage} className="px-3 py-2 flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono font-semibold text-blue-700 dark:text-blue-400 mr-2">
                        0{st.stage} {st.name}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">{st.mechanism}</span>
                    </div>
                    <span className="text-[11px] text-slate-500 text-right shrink-0 max-w-[200px]">
                      {st.safeguard}
                    </span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
                {UIEF_DIMENSIONS.map((dim) => (
                  <div
                    key={dim.id}
                    className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                  >
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{dim.dimension}</div>
                    <div className="text-slate-500 mt-0.5">{dim.signal}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 7-Objective Pareto Fitness Table */}
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Multi-Objective Pareto Vector · Fitness = f(A, L, T, M, E, R, C)
              </h3>
              <span className="text-xs text-slate-500">
                All 7 objectives kept individually visible (no silent scalar collapse)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-950 text-[11px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Candidate Strategy</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">A · Acc</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">L · Latency</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">T · Tok/s</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">M · Mem</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">E · Energy</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">R · Reliab</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">C · Cost/1M</th>
                    <th className="px-4 py-2.5 font-medium whitespace-nowrap">Frontier / SEVE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {PARETO_CANDIDATES.map((cand) => (
                    <tr key={cand.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {cand.strategy}
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                        {cand.accuracyPct.toFixed(1)}%
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                        {cand.latencyMs.toFixed(1)} ms
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                        {cand.throughputTokSec}
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                        {cand.memoryGb.toFixed(1)} GB
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                        {cand.energyJoulesPer1k} J
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                        {cand.reliabilityPct.toFixed(1)}%
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums text-right whitespace-nowrap">
                        ${cand.costUsdPer1M.toFixed(2)}
                      </td>
                      <td className="px-4 py-2.5 font-mono whitespace-nowrap">
                        <span
                          className={
                            cand.seveStatus === 'VERIFIED'
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : 'text-rose-700 dark:text-rose-400 font-semibold'
                          }
                        >
                          {cand.paretoOptimal ? 'PARETO · ' : 'DOMINATED · '}
                          {cand.seveStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Multi-Target Batch Hardware Simulation vs Pareto Optimization Constraints */}
      {activeTab === 'batch_pareto' && (
        <SiaBatchParetoSimulator appliedFoundryPreset={appliedFoundryPreset} />
      )}

      {/* TAB 5: 15 Uploaded Python Lineage Scripts & Live Source Inspector */}
      {activeTab === 'lineage' && <SiaLineageCatalog />}
    </div>
  );
};
