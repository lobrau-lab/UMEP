import React from 'react';
import { ArrowRight, CheckCircle2, ChevronDown, ChevronUp, Package, Radar, Sparkles } from 'lucide-react';

export interface WorkflowPipelineBarProps {
  activeDomain: string;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onNavigateDomain: (domainId: string) => void;
  onPromoteSpecialization: () => void;
  onOpenRigBundle?: () => void;
  specLabel: string;
  ramFitsCap: boolean;
  ramUsageText: string;
  datasetCount: number;
  activeJobCount: number;
  subjectCount: number;
  lastHandoffNote: string | null;
}

export const WorkflowPipelineBar: React.FC<WorkflowPipelineBarProps> = ({
  activeDomain,
  collapsed,
  onToggleCollapse,
  onNavigateDomain,
  onPromoteSpecialization,
  onOpenRigBundle,
  specLabel,
  ramFitsCap,
  ramUsageText,
  datasetCount,
  activeJobCount,
  subjectCount,
  lastHandoffNote,
}) => {
  const stages = [
    {
      step: '01',
      id: 'specialization',
      title: 'Specialize & Prune',
      meta: `${specLabel} · ${ramUsageText}`,
      ready: ramFitsCap,
    },
    {
      step: '02',
      id: 'dataset',
      title: 'Dataset & Filter',
      meta: `${datasetCount} audited corpora`,
      ready: datasetCount > 0,
    },
    {
      step: '03',
      id: 'training',
      title: '20G-Capped Train',
      meta: `${activeJobCount} tracked leases`,
      ready: activeJobCount > 0,
    },
    {
      step: '04',
      id: 'uai1',
      title: 'UAI-1 Audit WAL',
      meta: 'Crypto join · Wilson CI',
      ready: true,
    },
    {
      step: '05',
      id: 'sia',
      title: 'SIA-F1 Hardware',
      meta: `${subjectCount} subjects · Live bridge`,
      ready: subjectCount > 0,
    },
  ];

  return (
    <section
      data-testid="guided-pipeline-bar"
      aria-label="Guided End-to-End Model Pipeline"
      className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-6 py-2.5"
    >
      <div className="max-w-[1440px] mx-auto space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs min-w-0 flex-1">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-expanded={!collapsed}
              className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 whitespace-nowrap shrink-0"
            >
              {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              Guided End-to-End Pipeline
            </button>
            <span className="text-slate-300 dark:text-slate-700 shrink-0" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-500 dark:text-slate-400 truncate min-w-0">
              {lastHandoffNote ??
                'Promote your English+Code specialization straight into Dataset, 20 GB-capped Training, UAI-1 Audit, and SIA-F1.'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="pipeline-evr-omega-btn"
              onClick={() => onNavigateDomain('evr_omega')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                activeDomain === 'evr_omega'
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Radar className="w-3.5 h-3.5" />
              EVR Ω Smart
            </button>
            {onOpenRigBundle && (
              <button
                type="button"
                data-testid="pipeline-rig-bundle-btn"
                onClick={onOpenRigBundle}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <Package className="w-3.5 h-3.5" />
                Rig Bundle (.zip)
              </button>
            )}
            <button
              type="button"
              data-testid="pipeline-promote-spec-btn"
              onClick={onPromoteSpecialization}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Promote Spec to Pipeline
            </button>
          </div>
        </div>

        {!collapsed && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {stages.map((stage, idx) => {
              const isCurrent = activeDomain === stage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  data-testid={`pipeline-stage-${stage.id}`}
                  onClick={() => onNavigateDomain(stage.id)}
                  className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-md border text-left transition-colors ${
                    isCurrent
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/50 text-slate-900 dark:text-slate-50'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold truncate">
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {stage.step}
                      </span>
                      <span className="truncate">{stage.title}</span>
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {stage.meta}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <CheckCircle2
                      className={`w-3.5 h-3.5 ${
                        stage.ready
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-500'
                      }`}
                    />
                    {idx < stages.length - 1 && (
                      <ArrowRight className="w-3 h-3 text-slate-300 dark:text-slate-700 hidden xl:block" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
