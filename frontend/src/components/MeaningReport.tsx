import React from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { MeaningPreservationReport } from '../types';

interface MeaningReportProps {
  report: MeaningPreservationReport;
}

export const MeaningReport: React.FC<MeaningReportProps> = ({ report }) => {
  const isClean = report.overall_status === 'No obvious changes detected.';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-lg ${
              isClean
                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
                : 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400'
            }`}
          >
            {isClean ? <ShieldCheck className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Scientific Meaning Preservation Report
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Post-revision verification of numbers, terms, citations, and causal claims
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
            isClean
              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800'
              : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800'
          }`}
        >
          {isClean ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
          {report.overall_status}
        </span>
      </div>

      {report.statuses.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {report.statuses.map((status) => (
            <span
              key={status}
              className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {status}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {report.details.map((detail) => (
          <div
            key={detail.category}
            className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                {detail.category}
              </span>
              <span
                className={`text-xs font-medium ${
                  detail.passed
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {detail.passed ? 'Preserved' : 'Review'}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{detail.message}</p>
            {!detail.passed && (detail.original_items.length > 0 || detail.revised_items.length > 0) && (
              <div className="mt-2 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                {detail.original_items.length > 0 && (
                  <div>
                    <span className="font-medium">Original:</span> {detail.original_items.join(', ')}
                  </div>
                )}
                {detail.revised_items.length > 0 && (
                  <div>
                    <span className="font-medium">Revised:</span> {detail.revised_items.join(', ')}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span>{report.disclaimer}</span>
      </div>
    </div>
  );
};
