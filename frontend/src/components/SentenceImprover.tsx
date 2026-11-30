import React, { useMemo, useState } from 'react';
import { Check, Loader2, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import { splitIntoSentences } from '../lib/textStats';
import { SentenceAction } from '../types';

interface SentenceImproverProps {
  text: string;
  onTextChange: (updated: string) => void;
}

const ACTIONS: { id: SentenceAction; label: string; desc: string }[] = [
  { id: 'simplify', label: 'Simplify Sentence', desc: 'Reduce unnecessary wordiness' },
  { id: 'improve_flow', label: 'Improve Academic Flow', desc: 'Smooth phrasing and rhythm' },
  { id: 'make_direct', label: 'Make More Direct', desc: 'Use active, direct structure' },
  { id: 'reduce_repetition', label: 'Reduce Repetition', desc: 'Remove redundant terms' },
  { id: 'preserve_technical', label: 'Preserve Technical Language', desc: 'Polish while keeping all terms' },
];

export const SentenceImprover: React.FC<SentenceImproverProps> = ({ text, onTextChange }) => {
  const sentences = useMemo(() => splitIntoSentences(text), [text]);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [action, setAction] = useState<SentenceAction>('improve_flow');
  const [loading, setLoading] = useState(false);
  const [improved, setImproved] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState(false);

  const selectedSentence = sentences[selectedIndex] ?? '';

  const handleImprove = async () => {
    if (!selectedSentence) return;
    setLoading(true);
    setError(null);
    setApplied(false);

    try {
      const res = await api.improveSentence({
        sentence: selectedSentence,
        action,
        context: text,
      });
      setImproved(res.improved_sentence);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to improve sentence.');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyToParagraph = () => {
    if (!selectedSentence || !improved) return;
    const updated = text.replace(selectedSentence, improved);
    onTextChange(updated);
    setApplied(true);
    setTimeout(() => setApplied(false), 2000);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Sentence-Level Improver
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Select any sentence from your draft to refine it individually without rewriting the entire
          paragraph.
        </p>

        <textarea
          value={text}
          onChange={(e) => {
            onTextChange(e.target.value);
            setSelectedIndex(0);
          }}
          rows={4}
          placeholder="Paste a paragraph here to break it into selectable sentences..."
          className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-100"
        />
      </div>

      {sentences.length > 0 && (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Sentence List */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Select a Sentence ({sentences.length})
            </h3>
            <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {sentences.map((sentence, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <button
                    key={`${idx}-${sentence.slice(0, 16)}`}
                    type="button"
                    onClick={() => {
                      setSelectedIndex(idx);
                      setImproved('');
                      setApplied(false);
                    }}
                    className={`w-full rounded-xl border p-3 text-left text-xs leading-relaxed transition ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/80 text-slate-900 dark:border-blue-500 dark:bg-blue-950/40 dark:text-slate-100'
                        : 'border-slate-100 bg-slate-50/50 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300'
                    }`}
                  >
                    <span className="mr-2 font-semibold text-blue-600 dark:text-blue-400">
                      #{idx + 1}
                    </span>
                    {sentence}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action & Result Panel */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Selected Sentence
              </h3>
              <p className="mt-2 rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-800 dark:bg-slate-800/60 dark:text-slate-200">
                {selectedSentence}
              </p>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Improvement Goal
              </h3>
              <div className="flex flex-wrap gap-2">
                {ACTIONS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setAction(a.id)}
                    title={a.desc}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      action === a.id
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleImprove}
              disabled={loading || !selectedSentence}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Improve Selected Sentence
            </button>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}

            {improved && (
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Improved Sentence
                </div>
                <p className="text-sm leading-relaxed text-slate-900 dark:text-slate-100">
                  {improved}
                </p>
                <button
                  type="button"
                  onClick={handleApplyToParagraph}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                >
                  <Check className="h-3.5 w-3.5" />
                  {applied ? 'Applied to Paragraph' : 'Replace in Paragraph'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
