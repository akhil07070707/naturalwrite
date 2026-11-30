import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, RotateCcw, X } from 'lucide-react';
import { buildDiffHunks, computeWordDiff, DiffHunk, reconstructFromHunks } from '../lib/diff';

interface CompareVersionsProps {
  originalText: string;
  revisedText: string;
  onApplyMerged: (mergedText: string) => void;
}

export const CompareVersions: React.FC<CompareVersionsProps> = ({
  originalText,
  revisedText,
  onApplyMerged,
}) => {
  const tokens = useMemo(
    () => computeWordDiff(originalText, revisedText),
    [originalText, revisedText]
  );

  const [hunks, setHunks] = useState<DiffHunk[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setHunks(buildDiffHunks(tokens));
  }, [tokens]);

  const changeHunks = hunks.filter((h) => h.type === 'change');
  const mergedText = useMemo(() => reconstructFromHunks(hunks), [hunks]);

  const toggleHunkStatus = (id: string, status: 'accepted' | 'rejected') => {
    setHunks((prev) => prev.map((h) => (h.id === id ? { ...h, status } : h)));
  };

  const acceptAll = () => {
    setHunks((prev) => prev.map((h) => (h.type === 'change' ? { ...h, status: 'accepted' } : h)));
  };

  const resetAll = () => {
    setHunks(buildDiffHunks(tokens));
  };

  const handleCopyMerged = async () => {
    await navigator.clipboard.writeText(mergedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!originalText && !revisedText) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Compare Versions
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Rewrite a passage in the Academic Rewriter or select a saved revision from Writing History
          to inspect word-level additions, removals, and changes.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Compare Original vs. Revised
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {changeHunks.length} modified expression{changeHunks.length === 1 ? '' : 's'} detected.
            Accept or reject individual changes below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={acceptAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Check className="h-3.5 w-3.5 text-emerald-500" />
            Accept All
          </button>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => onApplyMerged(mergedText)}
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Apply Merged to Editor
          </button>
        </div>
      </div>

      {/* Inline Visual Diff */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-200 dark:bg-emerald-800" />
            Added
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-red-200 dark:bg-red-800" />
            Removed
          </span>
        </div>

        <div className="whitespace-pre-wrap text-sm leading-loose text-slate-800 dark:text-slate-200">
          {hunks.map((hunk) => {
            if (hunk.type === 'unchanged') {
              return <span key={hunk.id}>{hunk.originalTokens.join('')}</span>;
            }
            const isRejected = hunk.status === 'rejected';
            return (
              <span key={hunk.id} className="inline">
                {hunk.originalTokens.length > 0 && (
                  <span
                    className={`rounded-xs px-0.5 ${
                      isRejected
                        ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                        : 'bg-red-100 text-red-800 line-through dark:bg-red-950/60 dark:text-red-300'
                    }`}
                  >
                    {hunk.originalTokens.join('')}
                  </span>
                )}
                {hunk.revisedTokens.length > 0 && !isRejected && (
                  <span className="rounded-xs bg-emerald-100 px-0.5 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300">
                    {hunk.revisedTokens.join('')}
                  </span>
                )}
              </span>
            );
          })}
        </div>
      </div>

      {/* Individual Change Controls */}
      {changeHunks.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
            Individual Changes
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {changeHunks.map((hunk, i) => (
              <div
                key={hunk.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="font-medium text-slate-500">Change #{i + 1}</div>
                  {hunk.originalTokens.length > 0 && (
                    <div className="truncate text-red-600 line-through dark:text-red-400">
                      {hunk.originalTokens.join('')}
                    </div>
                  )}
                  {hunk.revisedTokens.length > 0 && (
                    <div className="truncate font-medium text-emerald-600 dark:text-emerald-400">
                      {hunk.revisedTokens.join('')}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleHunkStatus(hunk.id, 'accepted')}
                    title="Accept change"
                    className={`rounded-lg p-1.5 transition ${
                      hunk.status !== 'rejected'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleHunkStatus(hunk.id, 'rejected')}
                    title="Reject change (keep original)"
                    className={`rounded-lg p-1.5 transition ${
                      hunk.status === 'rejected'
                        ? 'bg-red-600 text-white'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resulting Merged Preview */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Merged Result Preview
          </h3>
          <button
            type="button"
            onClick={handleCopyMerged}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy Merged'}
          </button>
        </div>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
          {mergedText}
        </p>
      </div>
    </div>
  );
};
