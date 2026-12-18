import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CornerDownLeft,
  Database,
  Download,
  Flame,
  Layers,
  Pin,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  DOMAIN_MAPPINGS,
  type DatasetRecord,
  type EngineeringSubject,
  type JobLeaseRecord,
} from '../engine/contracts';

export interface CommandPaletteItem {
  id: string;
  category: 'Lab' | 'Action' | 'Model' | 'Dataset' | 'Job';
  title: string;
  subtitle: string;
  keywords: string;
  pinned?: boolean;
  onSelect: () => void;
}

export interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  activeDomain: string;
  pinnedDomains: string[];
  subjects: EngineeringSubject[];
  datasets: DatasetRecord[];
  jobs: JobLeaseRecord[];
  onNavigateDomain: (domainId: string) => void;
  onPromoteSpecialization: () => void;
  onOpenRigBundle?: () => void;
  onExportBackup: () => void;
  onTriggerImportBackup: () => void;
  onToggleTheme: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  onClose,
  activeDomain,
  pinnedDomains,
  subjects,
  datasets,
  jobs,
  onNavigateDomain,
  onPromoteSpecialization,
  onOpenRigBundle,
  onExportBackup,
  onTriggerImportBackup,
  onToggleTheme,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<CommandPaletteItem[]>(() => {
    const pinnedSet = new Set(pinnedDomains);
    const list: CommandPaletteItem[] = [];

    // Quick workflow actions first
    list.push(
      {
        id: 'action-evr-omega-smart',
        category: 'Action',
        title: 'Run EVR Ω Maximum Smart Optimizer (Auto-Scan Device)',
        subtitle: 'Discover live hardware limits, compute exact M_W + M_KV + GRU feasibility, and pick Pareto-optimal English hybrid model',
        keywords: 'evr omega maximum smart preset optimizer hardware scan gru kv cache pareto teaching',
        onSelect: () => {
          onNavigateDomain('evr_omega');
          onClose();
        },
      },
      ...(onOpenRigBundle
        ? [
            {
              id: 'action-rig-bundle',
              category: 'Action' as const,
              title: 'Export One-Click Rig Deployment Bundle (.zip)',
              subtitle: 'Download 8-file Makefile, pruner, 20 GB QLoRA trainer, callback & local OpenAI launcher',
              keywords: 'rig bundle zip deploy makefile rtx 5070 m5 mlx hp slim cpu',
              onSelect: () => {
                onOpenRigBundle();
                onClose();
              },
            },
          ]
        : []),
      {
        id: 'action-promote-spec',
        category: 'Action',
        title: 'Promote Specialization Profile to Dataset & Training Job',
        subtitle: 'Creates a verified English+Code dataset and 20GB-capped QLoRA lease across labs',
        keywords: 'promote handoff pipeline specialization training dataset 20gb qlora',
        onSelect: () => {
          onPromoteSpecialization();
          onClose();
        },
      },
      {
        id: 'action-export-backup',
        category: 'Action',
        title: 'Export Full Workspace JSON Backup (SHA-256)',
        subtitle: 'Download subjects, datasets, jobs, pins, and specialization samples as signed JSON',
        keywords: 'export backup json snapshot download save',
        onSelect: () => {
          onExportBackup();
          onClose();
        },
      },
      {
        id: 'action-import-backup',
        category: 'Action',
        title: 'Import Workspace JSON Backup',
        subtitle: 'Restore and SHA-256 verify a saved UMEP Studio workspace archive',
        keywords: 'import restore backup json upload load',
        onSelect: () => {
          onTriggerImportBackup();
          onClose();
        },
      },
      {
        id: 'action-toggle-theme',
        category: 'Action',
        title: 'Toggle Light / Dark Theme',
        subtitle: 'Switch workspace visual surface theme',
        keywords: 'theme dark light mode appearance',
        onSelect: () => {
          onToggleTheme();
          onClose();
        },
      }
    );

    // 17 Engineering Labs
    for (const d of DOMAIN_MAPPINGS) {
      list.push({
        id: `lab-${d.id}`,
        category: 'Lab',
        title: d.name,
        subtitle: `${d.shortName} · ${d.minLevel} tier${d.id === activeDomain ? ' · Current' : ''}`,
        keywords: `${d.id} ${d.name} ${d.shortName} ${d.group} ${d.minLevel}`,
        pinned: pinnedSet.has(d.id),
        onSelect: () => {
          onNavigateDomain(d.id);
          onClose();
        },
      });
    }

    // Registered Subjects
    for (const s of subjects.slice(0, 8)) {
      list.push({
        id: `subj-${s.id}`,
        category: 'Model',
        title: s.identity.name,
        subtitle: `${s.maturity} · ${s.identity.family} · ${s.ownership.ownersHash.slice(0, 10)}`,
        keywords: `model subject registry ${s.identity.name} ${s.identity.family} ${s.maturity}`,
        onSelect: () => {
          onNavigateDomain('registry');
          onClose();
        },
      });
    }

    // Datasets
    for (const ds of datasets.slice(0, 6)) {
      list.push({
        id: `ds-${ds.id}`,
        category: 'Dataset',
        title: ds.name,
        subtitle: `${ds.contaminationRisk} · Quality ${ds.qualityScore} · ${ds.estimatedTokensM}M tokens`,
        keywords: `dataset corpus data ${ds.name} ${ds.id}`,
        onSelect: () => {
          onNavigateDomain('dataset');
          onClose();
        },
      });
    }

    // Jobs
    for (const job of jobs.slice(0, 6)) {
      list.push({
        id: `job-${job.jobId}`,
        category: 'Job',
        title: `${job.jobId} · ${job.method}`,
        subtitle: `${job.outcome} · Step ${job.currentStep}/${job.totalSteps} · ${job.nodeId}`,
        keywords: `job training lease ${job.jobId} ${job.method} ${job.outcome} ${job.modelName}`,
        onSelect: () => {
          onNavigateDomain('training');
          onClose();
        },
      });
    }

    return list;
  }, [
    activeDomain,
    pinnedDomains,
    subjects,
    datasets,
    jobs,
    onNavigateDomain,
    onPromoteSpecialization,
    onOpenRigBundle,
    onExportBackup,
    onTriggerImportBackup,
    onToggleTheme,
    onClose,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Prioritize pinned labs + actions + top labs
      return items.slice(0, 14);
    }
    const tokens = q.split(/\s+/).filter(Boolean);
    return items
      .filter((item) => {
        const hay = `${item.category} ${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase();
        return tokens.every((t) => hay.includes(t));
      })
      .slice(0, 14);
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((idx) => (filtered.length > 0 ? (idx + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((idx) =>
        filtered.length > 0 ? (idx - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      filtered[activeIndex].onSelect();
    }
  };

  const renderCategoryIcon = (cat: CommandPaletteItem['category']) => {
    switch (cat) {
      case 'Action':
        return <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />;
      case 'Model':
        return <Layers className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />;
      case 'Dataset':
        return <Database className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />;
      case 'Job':
        return <Flame className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />;
      default:
        return <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
    }
  };

  return (
    <div
      data-testid="command-palette-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Global Workspace Search and Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-slate-950/60"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            data-testid="command-palette-input"
            aria-label="Search labs, models, datasets, jobs, and commands"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to lab, model subject, dataset, training job, or backup action..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[56vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-slate-500">
              No matching labs, artifacts, or commands for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`cmd-item-${item.id}`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.onSelect}
                  className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                    selected
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-slate-900 dark:text-slate-50'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {renderCategoryIcon(item.category)}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-medium truncate">
                        <span className="truncate">{item.title}</span>
                        {item.pinned && (
                          <Pin className="w-3 h-3 text-amber-500 shrink-0" aria-label="Pinned" />
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono text-slate-400">
                    <span>{item.category}</span>
                    {selected && <CornerDownLeft className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-3 font-mono">
            <span>↑↓ Navigate</span>
            <span>Enter Open</span>
            <span>Esc Close</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                onExportBackup();
                onClose();
              }}
              className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
            >
              <Download className="w-3 h-3" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => {
                onTriggerImportBackup();
                onClose();
              }}
              className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
            >
              <Upload className="w-3 h-3" />
              Import JSON
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
