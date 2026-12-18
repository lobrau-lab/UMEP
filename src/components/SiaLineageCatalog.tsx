import React, { useEffect, useMemo, useState } from 'react';
import { Code2, Download, FileCode, Search } from 'lucide-react';
import {
  UPLOADED_LINEAGE_SCRIPTS,
  type UploadedLineageScript,
} from '../engine/sia';

const CATEGORIES: Array<'All' | UploadedLineageScript['category']> = [
  'All',
  'Conditional Inference',
  'Agent & Containment',
  'Observability & DSP',
  'Combinatorial Text',
];

export const SiaLineageCatalog: React.FC = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | UploadedLineageScript['category']>('All');
  const [selectedId, setSelectedId] = useState<string>(UPLOADED_LINEAGE_SCRIPTS[0].id);
  const [sourceCache, setSourceCache] = useState<Record<string, string>>({});
  const [loadingSource, setLoadingSource] = useState(false);
  const [sourceError, setSourceError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return UPLOADED_LINEAGE_SCRIPTS.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.displayName.toLowerCase().includes(q) ||
        item.siaTargetSubsystem.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.extractedPatterns.some((p) => p.toLowerCase().includes(q))
      );
    });
  }, [search, category]);

  const selectedScript =
    filtered.find((s) => s.id === selectedId) ??
    UPLOADED_LINEAGE_SCRIPTS.find((s) => s.id === selectedId) ??
    UPLOADED_LINEAGE_SCRIPTS[0];

  useEffect(() => {
    let cancelled = false;
    if (!selectedScript) return;
    if (sourceCache[selectedScript.id] !== undefined) {
      setSourceError(null);
      setLoadingSource(false);
      return;
    }

    setLoadingSource(true);
    setSourceError(null);

    fetch(selectedScript.assetUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((text) => {
        if (cancelled) return;
        setSourceCache((prev) => ({ ...prev, [selectedScript.id]: text }));
        setLoadingSource(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setSourceError(err instanceof Error ? err.message : 'Unable to load source file');
        setLoadingSource(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedScript, sourceCache]);

  const activeSource = selectedScript ? sourceCache[selectedScript.id] : undefined;
  const lineCount = activeSource ? activeSource.split('\n').length : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter 15 uploaded Python scripts by filename, subsystem, or pattern..."
            aria-label="Filter uploaded Python scripts"
            className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => {
            const count =
              cat === 'All'
                ? UPLOADED_LINEAGE_SCRIPTS.length
                : UPLOADED_LINEAGE_SCRIPTS.filter((s) => s.category === cat).length;
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1.5 text-xs rounded-md border transition-colors whitespace-nowrap ${
                  active
                    ? 'border-blue-600 bg-blue-600 text-white font-medium'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {cat} <span className="font-mono tabular-nums opacity-80">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Catalog List */}
        <div className="lg:col-span-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-800 dark:text-slate-200">
              Lineage Artifacts Mapped to SIA-F1
            </span>
            <span className="font-mono tabular-nums">
              {filtered.length} / {UPLOADED_LINEAGE_SCRIPTS.length} files
            </span>
          </div>
          {filtered.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No uploaded scripts match your search filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategory('All');
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[640px] overflow-y-auto">
              {filtered.map((script) => {
                const isSelected = selectedScript?.id === script.id;
                return (
                  <button
                    key={script.id}
                    type="button"
                    data-testid={`lineage-script-${script.id}`}
                    onClick={() => setSelectedId(script.id)}
                    className={`w-full text-left px-4 py-3 transition-colors block ${
                      isSelected
                        ? 'bg-blue-50/80 dark:bg-blue-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 min-w-0">
                        <FileCode className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {script.displayName}
                        </span>
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                        {script.siaTargetSubsystem}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {script.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Live Source & Architectural Extraction Inspector */}
        {selectedScript && (
          <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <h3 className="text-sm font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {selectedScript.displayName}
                  </h3>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {selectedScript.category} · Target: {selectedScript.siaTargetSubsystem}
                  {lineCount > 0 && (
                    <span className="font-mono tabular-nums"> · {lineCount.toLocaleString()} lines</span>
                  )}
                </div>
              </div>
              <a
                href={selectedScript.assetUrl}
                download={selectedScript.displayName}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Download .py
              </a>
            </div>

            <div className="p-4 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Extracted SIA-F1 Patterns
                </div>
                <ul className="space-y-1 text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {selectedScript.extractedPatterns.map((pat) => (
                    <li key={pat}>{pat}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  Remaining SIA-F1 Integration Gap
                </div>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {selectedScript.architecturalGap}
                </p>
              </div>
            </div>

            <div className="bg-slate-950 text-slate-200">
              <div className="px-4 py-2 border-b border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span className="truncate">{selectedScript.assetUrl}</span>
                <span className="shrink-0">UTF-8 · Read-Only Artifact</span>
              </div>
              {loadingSource ? (
                <div className="p-4 space-y-2">
                  <div className="h-3.5 w-3/4 bg-slate-800 rounded" />
                  <div className="h-3.5 w-1/2 bg-slate-800 rounded" />
                  <div className="h-3.5 w-5/6 bg-slate-800 rounded" />
                </div>
              ) : sourceError ? (
                <div className="p-4 text-xs text-rose-400 font-mono">
                  Failed to load source artifact: {sourceError}
                </div>
              ) : (
                <pre
                  data-testid="lineage-source-viewer"
                  className="p-4 text-[11px] font-mono leading-relaxed overflow-auto max-h-[420px] text-slate-200"
                >
                  {activeSource}
                </pre>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
