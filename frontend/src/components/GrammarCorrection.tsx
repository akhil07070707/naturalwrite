import React, { useState } from 'react';
import { Check, CheckCheck, Copy, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { GrammarResponse } from '../types';

interface GrammarCorrectionProps {
  text: string;
  onTextChange: (updated: string) => void;
}

export const GrammarCorrection: React.FC<GrammarCorrectionProps> = ({ text, onTextChange }) => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GrammarResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCheckGrammar = async () => {
    if (!text.trim()) {
      setError('Please enter text to check.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.grammarCheck({ text });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Grammar check failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.corrected_text) return;
    await navigator.clipboard.writeText(result.corrected_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Academic Grammar Correction
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Corrects grammar, subject-verb agreement, punctuation, and articles while preserving
              scientific terms and numbers.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCheckGrammar}
            disabled={loading || !text.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCheck className="h-4 w-4" />
            )}
            Correct Grammar
          </button>
        </div>

        <textarea
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          rows={6}
          placeholder="Paste your academic text here for grammar correction..."
          className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-sm leading-relaxed text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-100"
        />

        {error && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}
      </div>

      {result && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Corrected Text
              </h3>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {result.corrected_text}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Corrections Made ({result.issues.length})
            </h3>
            {result.issues.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                No grammatical errors detected.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {result.issues.map((issue, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="line-through text-red-600 dark:text-red-400">
                        {issue.original}
                      </span>
                      <span className="text-slate-400">→</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {issue.corrected}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-400">{issue.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
