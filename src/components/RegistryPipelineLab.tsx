import React, { useState } from 'react';
import {
  Archive,
  GitBranch,
  HardDrive,
  CheckCircle2,
  ShieldAlert,
  Play,
  RefreshCw,
  Fingerprint,
  Copy,
  Check,
} from 'lucide-react';
import type {
  ArtifactCommitRecord,
  EngineeringSubject,
  PipelineNode,
} from '../engine/contracts';
import { verifyModelOwnersHash } from '../engine/architecture';

interface RegistryPipelineLabProps {
  subjects: EngineeringSubject[];
  commits: ArtifactCommitRecord[];
  pipelineNodes: PipelineNode[];
  onApproveSubject: (subjectId: string) => void;
  onAdvanceCommit: (commitId: string) => void;
  onRunRecoverySweep: () => void;
  onAdvancePipelineNode: (nodeId: string) => void;
}

export const RegistryPipelineLab: React.FC<RegistryPipelineLabProps> = ({
  subjects,
  commits,
  pipelineNodes,
  onApproveSubject,
  onAdvanceCommit,
  onRunRecoverySweep,
  onAdvancePipelineNode,
}) => {
  const [search, setSearch] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState(subjects[0]?.id ?? '');
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null);
  const [copiedHashId, setCopiedHashId] = useState<string | null>(null);

  const q = search.toLowerCase();
  const filteredSubjects = subjects.filter(
    (s) =>
      s.identity.name.toLowerCase().includes(q) ||
      s.identity.family.toLowerCase().includes(q) ||
      s.maturity.toLowerCase().includes(q) ||
      s.ownership.ownerId.toLowerCase().includes(q) ||
      s.ownership.ownersHash.toLowerCase().includes(q)
  );

  const selectedSubject =
    subjects.find((s) => s.id === selectedSubjectId) ?? filteredSubjects[0] ?? subjects[0];
  const ownersHashVerification = selectedSubject
    ? verifyModelOwnersHash(selectedSubject)
    : null;

  const handleCopyOwnersHash = (subject: EngineeringSubject) => {
    navigator.clipboard?.writeText(subject.ownership.ownersHash).catch(() => {});
    setCopiedHashId(subject.id);
    setTimeout(() => setCopiedHashId(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          12. Registry &amp; Pipelines · LIN-001 Artifact Lineage, CAS-001 Crash-Safe Commits &amp; DAG Orchestrator
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Immutable Model Registry, CAS Recovery &amp; Pipeline Designer
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Inspect full SHA-256 lineage records, enforce human-gated release approval (blocking
          Research Lab artifacts from RELEASED), verify same-mount CAS-001 atomic commits, and step
          through versioned engineering pipelines.
        </p>
      </div>

      {/* Model Registry + LIN-001 Lineage Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              <Archive className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                EngineeringSubject Registry ({filteredSubjects.length})
              </h2>
            </div>
            <input
              type="search"
              aria-label="Filter registered subjects"
              placeholder="Filter name, owner, or hash..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 w-full sm:w-60"
            />
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredSubjects.map((s) => {
              const isSelected = selectedSubject?.id === s.id;
              const isResearch = s.trustTier === 'research_laboratory';
              return (
                <div
                  key={s.id}
                  className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 transition-colors ${
                    isSelected ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedSubjectId(s.id)}
                    className="text-left flex-1 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                  >
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {s.identity.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                      {s.identity.family} · {((s.resourceProfile.parameterCount ?? 0) / 1e9).toFixed(2)}B ·{' '}
                      {s.trustTier}
                    </div>
                    <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-blue-700 dark:text-blue-400 font-medium">
                        Owner&apos;s Hash: {s.ownership.ownersHash.slice(0, 16)}…
                      </span>
                      <span className="text-slate-400">·</span>
                      <span>Owner: {s.ownership.ownerId}</span>
                    </div>
                  </button>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`text-xs font-mono font-semibold ${
                        s.maturity === 'RELEASED' || s.maturity === 'APPROVED'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : s.maturity === 'EXPERIMENTAL'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-blue-700 dark:text-blue-400'
                      }`}
                    >
                      {s.maturity}
                    </span>
                    {!isResearch && s.maturity !== 'RELEASED' && (
                      <button
                        type="button"
                        onClick={() => onApproveSubject(s.id)}
                        className="px-2.5 py-1 text-xs font-medium bg-blue-700 hover:bg-blue-800 text-white rounded transition-colors"
                      >
                        {s.maturity === 'APPROVED' ? 'Release -> evrd' : 'Human Approve'}
                      </button>
                    )}
                    {isResearch && (
                      <span className="text-[11px] font-mono text-amber-700 dark:text-amber-400">
                        Release Blocked (Research Tier)
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* LIN-001 Lineage Inspector */}
        <section className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              LIN-001 Immutable Production Lineage
            </h2>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {selectedSubject?.maturity}
            </span>
          </div>
          {selectedSubject ? (
            <div className="space-y-3 text-xs">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Subject Identity</div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  {selectedSubject.identity.name} v{selectedSubject.identity.version}
                </div>
              </div>

              {/* Owner's Hash Verification Callout */}
              <div className="p-3 rounded-md bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold text-blue-900 dark:text-blue-200">
                    <Fingerprint className="w-3.5 h-3.5 shrink-0" />
                    <span>Owner&apos;s Hash (Canonical Model Hash)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyOwnersHash(selectedSubject)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-300 hover:underline shrink-0"
                  >
                    {copiedHashId === selectedSubject.id ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedHashId === selectedSubject.id ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <div className="font-mono text-[11px] text-slate-900 dark:text-slate-100 bg-white/80 dark:bg-slate-950/70 border border-blue-200/80 dark:border-blue-900 rounded px-2.5 py-1.5 break-all">
                  {selectedSubject.ownership.ownersHash}
                </div>
                <div className="space-y-1 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                  <div className="truncate">
                    <span className="text-slate-500 dark:text-slate-400">Owner: </span>
                    {selectedSubject.ownership.ownerId}
                  </div>
                  <div className="truncate">
                    <span className="text-slate-500 dark:text-slate-400">Minted: </span>
                    {selectedSubject.ownership.generatedAt}
                  </div>
                </div>
                {ownersHashVerification && (
                  <div className="pt-1.5 border-t border-blue-200/70 dark:border-blue-900/70 space-y-1">
                    <div
                      className={`text-[11px] font-semibold flex items-center gap-1.5 ${
                        ownersHashVerification.valid
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-700 dark:text-red-400'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {ownersHashVerification.valid
                          ? "Owner's Hash Verified · Co-generated with Model (model.sha256 === ownersHash)"
                          : "Owner's Hash Integrity Mismatch Detected"}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-[11px]">
                <div className="min-w-0">
                  <div className="font-sans text-slate-500 dark:text-slate-400">Producing Capability</div>
                  <div className="text-slate-800 dark:text-slate-200 break-all">
                    {selectedSubject.lineage.producingCapabilityId}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="font-sans text-slate-500 dark:text-slate-400">Lease / Fence</div>
                  <div className="text-slate-800 dark:text-slate-200 break-all">
                    {selectedSubject.lineage.leaseId} · #{selectedSubject.lineage.fencingToken}
                  </div>
                </div>
              </div>
              <div className="font-mono text-[11px] space-y-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded p-3 text-slate-700 dark:text-slate-300 break-all">
                <div>ownersHash: {selectedSubject.lineage.ownersHash}</div>
                <div>artifactSha256: {selectedSubject.lineage.artifactSha256}</div>
                <div>ownerId: {selectedSubject.lineage.ownerId}</div>
                <div>operatorBundleSha256: {selectedSubject.lineage.operatorBundleSha256}</div>
                <div>runtimeEnvHash: {selectedSubject.lineage.runtimeEnvironmentHash}</div>
                <div>sources: {selectedSubject.lineage.sourceArtifactHashes.join(', ')}</div>
              </div>
              {selectedSubject.trustTier === 'research_laboratory' && (
                <div className="p-2.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Research Laboratory artifacts cannot enter RELEASED maturity until promoted via
                    TierPromotionRecord in Domain 11.
                  </span>
                </div>
              )}
            </div>
          ) : null}
        </section>
      </div>

      {/* CAS-001 Crash-Recoverable Commit Coordinator */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              CAS-001 Same-Mount Staging-to-CAS Atomic Commit Ledger
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              onRunRecoverySweep();
              setRecoveryNotice(
                'Startup recovery sweep executed: verified staged SHA-256 digests and finalized interrupted PENDING_COMMIT entries atomically.'
              );
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Run Startup Recovery Sweep</span>
          </button>
        </div>

        {recoveryNotice && (
          <div className="px-5 py-2.5 bg-emerald-50 dark:bg-emerald-950/30 border-b border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200">
            {recoveryNotice}
          </div>
        )}

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {commits.map((c) => (
            <div
              key={c.commitId}
              className="px-5 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-xs"
            >
              <div className="space-y-0.5">
                <div className="font-medium text-slate-900 dark:text-slate-100">
                  {c.modelName}{' '}
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    ({(c.sizeBytes / 1e6).toFixed(0)} MB)
                  </span>
                </div>
                <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {c.commitId} · {c.stagingDirPath} → {c.casTargetPath} · Same Mount:{' '}
                  {c.sameFilesystemMount ? 'YES (atomic rename)' : 'NO'}
                </div>
                <div className="font-mono text-[11px] text-blue-700 dark:text-blue-400">
                  Owner&apos;s Hash: {(c.ownersHash ?? c.artifactSha256).slice(0, 24)}…
                  {c.ownerId ? ` · Owner: ${c.ownerId}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`font-mono font-semibold ${
                    c.commitState === 'COMMITTED'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {c.commitState}
                </span>
                {c.commitState !== 'COMMITTED' && (
                  <button
                    type="button"
                    onClick={() => onAdvanceCommit(c.commitId)}
                    className="px-2.5 py-1 text-xs font-medium bg-blue-700 hover:bg-blue-800 text-white rounded transition-colors"
                  >
                    Step Commit State
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Visual Pipeline Designer (Versioned Workflow DAG) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Visual Pipeline DAG (Import → Clean → TOK-001 → Train → Eval → Optimize → Human Gate → evrd)
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            DAG v1.4 · Deterministic Execution
          </span>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {pipelineNodes.map((node, idx) => (
            <div
              key={node.id}
              className="border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col justify-between gap-3 bg-slate-50/50 dark:bg-slate-950/60"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-slate-500 dark:text-slate-400">
                    Step {idx + 1} · D{node.domainId}
                  </span>
                  <span
                    className={`font-semibold ${
                      node.status === 'passed'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : node.status === 'awaiting_approval'
                        ? 'text-amber-700 dark:text-amber-400'
                        : node.status === 'running'
                        ? 'text-blue-700 dark:text-blue-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {node.status}
                  </span>
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {node.label}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {node.summary}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                  {node.engineId}
                </span>
                {node.status !== 'passed' ? (
                  <button
                    type="button"
                    onClick={() => onAdvancePipelineNode(node.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-blue-700 hover:bg-blue-800 text-white rounded shrink-0 transition-colors"
                  >
                    <Play className="w-3 h-3" />
                    <span>{node.category === 'approval' ? 'Approve Gate' : 'Complete'}</span>
                  </button>
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
