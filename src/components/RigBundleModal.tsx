import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Package, X } from 'lucide-react';
import {
  RIG_TARGET_SPECS,
  generateRigDeploymentBundle,
  type RigTargetId,
} from '../engine/rigBundle';
import type {
  SpecializationMode,
  SupportedCodeLanguage,
  TrainingBundleConfig,
  VocabPrunerConfig,
} from '../engine/specialization';

export interface RigBundleModalProps {
  open: boolean;
  onClose: () => void;
  mode: SpecializationMode;
  selectedLanguages: SupportedCodeLanguage[];
  prunerCfg: VocabPrunerConfig;
  trainingCfg: TrainingBundleConfig;
}

export const RigBundleModal: React.FC<RigBundleModalProps> = ({
  open,
  onClose,
  mode,
  selectedLanguages,
  prunerCfg,
  trainingCfg,
}) => {
  const [rigTarget, setRigTarget] = useState<RigTargetId>('rtx5070_cuda');
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);
  const [copiedFile, setCopiedFile] = useState(false);
  const [downloadReceipt, setDownloadReceipt] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const bridgeBaseUrl =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:3000';

  const artifact = useMemo(
    () =>
      generateRigDeploymentBundle({
        rigTarget,
        mode,
        selectedLanguages,
        prunerCfg,
        trainingCfg,
        bridgeBaseUrl,
      }),
    [rigTarget, mode, selectedLanguages, prunerCfg, trainingCfg, bridgeBaseUrl]
  );

  if (!open) return null;

  const activeFile = artifact.files[selectedFileIndex] ?? artifact.files[0];

  const handleDownloadZip = () => {
    const bytesCopy = new Uint8Array(artifact.zipBytes.length);
    bytesCopy.set(artifact.zipBytes);
    const blob = new Blob([bytesCopy.buffer], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = artifact.filename;
    a.click();
    URL.revokeObjectURL(url);
    setDownloadReceipt(
      `Downloaded ${artifact.filename} (${artifact.files.length} files · SHA-256 ${artifact.manifestSha256.slice(0, 16)}…)`
    );
  };

  const handleCopyFile = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopiedFile(true);
      window.setTimeout(() => setCopiedFile(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      data-testid="rig-bundle-modal"
      role="dialog"
      aria-modal="true"
      aria-label="One-Click Rig Deployment Bundle Exporter"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Package className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                One-Click Rig Deployment Bundle (.zip)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Self-contained 8-file rig package: Makefile, English+Code pruner, 20 GB QLoRA trainer, telemetry callback, collector &amp; OpenAI launcher.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rig bundle modal"
            className="p-1.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Rig Target Switcher */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(RIG_TARGET_SPECS) as RigTargetId[]).map((id) => (
              <button
                key={id}
                type="button"
                data-testid={`rig-target-${id}`}
                onClick={() => {
                  setRigTarget(id);
                  setSelectedFileIndex(0);
                  setDownloadReceipt(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap ${
                  rigTarget === id
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {RIG_TARGET_SPECS[id].shortLabel}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="rig-bundle-download-btn"
            onClick={handleDownloadZip}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .zip ({artifact.files.length} files)</span>
          </button>
        </div>

        {downloadReceipt && (
          <div
            data-testid="rig-bundle-receipt"
            className="px-5 py-2 border-b border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40 text-xs font-mono text-emerald-800 dark:text-emerald-300"
          >
            {downloadReceipt}
          </div>
        )}

        {/* File Inspector */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
            {artifact.files.map((file, idx) => (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedFileIndex(idx)}
                className={`w-full px-4 py-2.5 text-left text-xs font-mono transition-colors ${
                  selectedFileIndex === idx
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="truncate">{file.path}</div>
                <div className="text-[10px] text-slate-400 font-sans mt-0.5">
                  {file.language} · {file.content.split('\n').length} lines
                </div>
              </button>
            ))}
          </div>

          <div className="md:col-span-8 flex flex-col min-h-0 bg-slate-50 dark:bg-slate-950">
            <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
              <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 truncate">
                {activeFile.path}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyFile()}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
              >
                {copiedFile ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copiedFile ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="flex-1 p-4 text-[11px] font-mono text-slate-800 dark:text-slate-200 overflow-auto leading-relaxed">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
          <span className="truncate">{artifact.rigTitle}</span>
          <span className="shrink-0">Manifest SHA-256: {artifact.manifestSha256.slice(0, 16)}…</span>
        </div>
      </div>
    </div>
  );
};
