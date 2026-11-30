import React from 'react';
import {
  ArrowRight,
  CheckCheck,
  FileDiff,
  History,
  PenLine,
  ScanSearch,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { NavSection, WritingHistoryItem } from '../types';

interface DashboardProps {
  onNavigate: (section: NavSection) => void;
  onLoadSample: (sampleText: string) => void;
  history: WritingHistoryItem[];
}

const SAMPLE_ABSTRACT = `In this context, it is worth noting that Plasmodium falciparum and Plasmodium vivax remain major contributors to malaria morbidity in endemic regions (Smith et al., 2022; WHO, 2023). Furthermore, the findings highlight the importance of early diagnostic screening, which plays a crucial role in reducing severe clinical outcomes. Moreover, in a cohort of 420 patients enrolled between January 2021 and December 2023, rapid antigen testing demonstrated a sensitivity of 94.2% (95% CI: 91.5%–96.4%, p < 0.001). Taken together, this clearly demonstrates that community-level surveillance serves as a key factor in improving timely treatment initiation.`;

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate, onLoadSample, history }) => {
  const quickTools: {
    id: NavSection;
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'rewriter',
      title: 'Academic Rewriter',
      description: 'Revise paragraphs into clear, natural scientific English with meaning verification.',
      icon: PenLine,
    },
    {
      id: 'sentence-improver',
      title: 'Sentence Improver',
      description: 'Refine individual sentences for flow, directness, or reduced repetition.',
      icon: Sparkles,
    },
    {
      id: 'expression-review',
      title: 'AI Expression Review',
      description: 'Identify formulaic phrasing, repeated openings, and unnecessary complexity.',
      icon: ScanSearch,
    },
    {
      id: 'grammar',
      title: 'Grammar Correction',
      description: 'Fix grammar, punctuation, and agreement while keeping scientific terminology intact.',
      icon: CheckCheck,
    },
    {
      id: 'compare',
      title: 'Compare Versions',
      description: 'Inspect word-level diffs and accept or reject individual edits.',
      icon: FileDiff,
    },
    {
      id: 'history',
      title: 'Writing History',
      description: 'Access, compare, and export your saved revisions.',
      icon: History,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Scientific Accuracy First
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Clear academic writing. Your meaning, preserved.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
            NaturalWrite helps researchers, clinicians, and students turn repetitive or overly
            formulaic drafts into clear, conventional academic English—without altering numbers,
            citations, or scientific claims.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('rewriter')}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
            >
              Open Academic Rewriter
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                onLoadSample(SAMPLE_ABSTRACT);
                onNavigate('rewriter');
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Try Sample Clinical Paragraph
            </button>
          </div>
        </div>
      </section>

      {/* Tool Grid */}
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Writing Tools
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onNavigate(tool.id)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:border-blue-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white dark:bg-blue-950/60 dark:text-blue-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                    {tool.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {tool.description}
                  </p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400">
                  Open tool
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent History Preview */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Recent Saved Revisions
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            View all ({history.length})
          </button>
        </div>
        {history.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            No saved revisions yet. Rewrite a paragraph in the Academic Rewriter and click Save to
            store it here.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {history.slice(0, 3).map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                    {item.title}
                  </div>
                  <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {item.revised_text}
                  </div>
                </div>
                <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {item.mode.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
