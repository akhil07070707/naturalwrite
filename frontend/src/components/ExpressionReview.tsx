import React, { useState } from 'react';
import { ArrowRightLeft, Check, Info, Loader2, ScanSearch } from 'lucide-react';
import { api } from '../lib/api';
import { ExpressionFinding, ExpressionReviewResponse } from '../types';

interface ExpressionReviewProps {
  text: string;
  onTextChange: (updated: string) => void;
}

export const ExpressionReview: React.FC<ExpressionReviewProps> = ({ text, onTextChange }) => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ExpressionReviewResponse | null>(null);
  const [replacedIds, setReplacedIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    if (!text.trim()) {
      setError('Please enter text to review.');
      return;
    }
    setLoading(true);
    setError(null);
    setReplacedIds(new Set());
    try {
      const res = await api.expressionReview({ text });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze expressions.');
    } finally {
      setLoading(false);
    }
  };

  const handleReplace = (finding: ExpressionFinding) => {
    if (!finding.natural_alternative) return;
    const escaped = finding.original_expression.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const updated = text.replace(regex, finding.natural_alternative);
    onTextChange(updated);
    setReplacedIds((prev) => new Set(prev).add(finding.id));
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              AI Expression Review
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Identifies repeated sentence openings, formulaic expressions, unnecessary complexity,
              repeated transitions, and unclear passive constructions.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading || !text.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ScanSearch className="h-4 w-4" />
            )}
            Review Expressions
          </button>
        </div>

        <textarea
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          rows={6}
          placeholder="Paste academic text here to scan for formulaic or repetitive phrasing..."
          className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-sm leading-relaxed text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-100"
        />

        {error && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}
      </div>

      {result && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Review Summary
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{result.summary}</p>
            <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{result.disclaimer}</span>
            </div>
          </div>

          {result.findings.length === 0 ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
              No repetitive or formulaic expressions were flagged in this passage.
            </div>
          ) : (
            <div className="grid gap-3">
              {result.findings.map((finding) => {
                const isReplaced = replacedIds.has(finding.id);
                return (
                  <div
                    key={finding.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <span className="inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                          {finding.category}
                        </span>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">
                          “{finding.original_expression}”
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {finding.reason}
                        </p>
                      </div>

                      {finding.natural_alternative && (
                        <button
                          type="button"
                          onClick={() => handleReplace(finding)}
                          disabled={isReplaced}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                            isReplaced
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-800 hover:bg-blue-600 hover:text-white dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-blue-600'
                          }`}
                        >
                          {isReplaced ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Replaced
                            </>
                          ) : (
                            <>
                              <ArrowRightLeft className="h-3.5 w-3.5" />
                              Replace with “{finding.natural_alternative}”
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
