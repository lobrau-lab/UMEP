import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { CheckCircle2, AlertTriangle, Sparkles, Filter } from 'lucide-react';
import type { DatasetRecord } from '../engine/contracts';

interface DatasetLabProps {
  datasets: DatasetRecord[];
  onCleanDataset: (datasetId: string) => void;
  onAddDataset: (ds: DatasetRecord) => void;
}

const LENGTH_HISTOGRAM = [
  { bucket: '0-512', samples: 1240 },
  { bucket: '512-1K', samples: 1680 },
  { bucket: '1K-2K', samples: 940 },
  { bucket: '2K-3.5K', samples: 360 },
  { bucket: '>3.5K', samples: 60 },
];

export const DatasetLab: React.FC<DatasetLabProps> = ({
  datasets,
  onCleanDataset,
  onAddDataset,
}) => {
  const [filterText, setFilterText] = useState('');
  const [newName, setNewName] = useState('');
  const [newModality, setNewModality] = useState<DatasetRecord['modality']>('Text / Instruction');

  const filtered = datasets.filter(
    (d) =>
      d.name.toLowerCase().includes(filterText.toLowerCase()) ||
      d.modality.toLowerCase().includes(filterText.toLowerCase())
  );

  const handleIngest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const id = `ds-${Date.now().toString(36)}`;
    onAddDataset({
      id,
      name: newName.trim(),
      format: 'JSONL',
      modality: newModality,
      samples: 1_500,
      estimatedTokensM: 2.3,
      duplicatePct: 1.8,
      piiFlags: 2,
      contaminationRisk: 'Low',
      qualityScore: 88.4,
      preferredNode: 'hp_slim_cpu',
      sha256: Math.random().toString(16).slice(2, 18),
      singleLineJsonlVerified: true,
    });
    setNewName('');
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          03. Dataset Engineering · Polars / PyArrow CPU Ingestion (HP Slim 32 GB)
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Dataset Workshop, Deduplication &amp; Contamination Audits
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          CPU-bound ingestion, MinHash near-duplicate removal, PII filtering, single-line JSONL
          verification for mlx_lm.lora data loaders, and benchmark contamination scanning.
        </p>
      </div>

      {/* Top Split: Dataset Table + Token Length Histogram */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Registered Datasets ({filtered.length})
            </h2>
            <div className="relative">
              <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter datasets..."
                aria-label="Filter datasets"
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Dataset &amp; Format</th>
                  <th className="px-4 py-2.5 font-medium text-right">Samples</th>
                  <th className="px-4 py-2.5 font-medium text-right">Est. Tokens</th>
                  <th className="px-4 py-2.5 font-medium text-right">Dup / PII</th>
                  <th className="px-4 py-2.5 font-medium">MLX JSONL / Contamination</th>
                  <th className="px-4 py-2.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((ds) => (
                  <tr key={ds.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {ds.name}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                        {ds.modality} · {ds.format} · {ds.preferredNode}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {ds.samples.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {ds.estimatedTokensM.toFixed(1)}M
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      <span
                        className={
                          ds.piiFlags > 0 || ds.duplicatePct > 1.0
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }
                      >
                        {ds.duplicatePct}% / {ds.piiFlags} PII
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {ds.singleLineJsonlVerified && ds.piiFlags === 0 ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                        )}
                        <span className="text-slate-700 dark:text-slate-300">
                          {ds.contaminationRisk}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onCleanDataset(ds.id)}
                        disabled={ds.duplicatePct === 0 && ds.piiFlags === 0 && ds.singleLineJsonlVerified}
                        className="px-2.5 py-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 disabled:text-slate-400 disabled:hover:bg-transparent rounded transition-colors whitespace-nowrap"
                      >
                        {ds.duplicatePct === 0 && ds.piiFlags === 0 ? 'Cleaned' : 'Run Dedup & PII'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Length Distribution & Ingest Form */}
        <div className="xl:col-span-4 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Token Length Distribution (M5 Seq Safety)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
              Keep samples under 2,048–3,500 tokens to avoid activation spikes past the 24 GB Metal working set.
            </p>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={LENGTH_HISTOGRAM}>
                  <XAxis dataKey="bucket" tick={{ fontSize: 11 }} stroke="#64748b" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                  <Tooltip />
                  <Bar dataKey="samples" fill="#1d4ed8" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <form
            onSubmit={handleIngest}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3"
          >
            <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-50">
              <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>Ingest Local JSONL Corpus</span>
            </div>
            <div>
              <label
                htmlFor="ds-new-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Dataset Name
              </label>
              <input
                id="ds-new-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. MLX-Coding-Curriculum-v1"
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="ds-new-mod"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Dataset Type
              </label>
              <select
                id="ds-new-mod"
                value={newModality}
                onChange={(e) => setNewModality(e.target.value as DatasetRecord['modality'])}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
              >
                <option value="Text / Instruction">Text / Instruction</option>
                <option value="Code / Unit-Test">Code / Unit-Test</option>
                <option value="Preference (DPO/ORPO)">Preference (DPO/ORPO)</option>
                <option value="Vision-Language">Vision-Language</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={!newName.trim()}
              className="w-full px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 rounded-md transition-colors"
            >
              Queue CPU Ingestion on HP Slim
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
