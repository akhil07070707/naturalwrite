import React from 'react';
import { Download, FileDiff, FileText, Trash2 } from 'lucide-react';
import { downloadAsDocx, downloadAsPdf, downloadAsTxt } from '../lib/exportDocx';
import { WritingHistoryItem } from '../types';

interface WritingHistoryProps {
  items: WritingHistoryItem[];
  onCompare: (item: WritingHistoryItem) => void;
  onDelete: (item: WritingHistoryItem) => Promise<void>;
  isAuthenticated: boolean;
}

export const WritingHistory: React.FC<WritingHistoryProps> = ({
  items,
  onCompare,
  onDelete,
  isAuthenticated,
}) => {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Writing History
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isAuthenticated
                ? 'Synced with your Supabase account.'
                : 'Stored locally in your browser. Sign in via Settings to sync across devices.'}
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {items.length} saved
          </span>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No saved revisions yet. Click “Save” in the Academic Rewriter to store a version here.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{new Date(item.created_at).toLocaleString()}</span>
                    <span>•</span>
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                      {item.mode.replace('_', ' ')}
                    </span>
                    {item.meaning_status && (
                      <>
                        <span>•</span>
                        <span>{item.meaning_status}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onCompare(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <FileDiff className="h-3.5 w-3.5" />
                    Compare
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadAsTxt(item.revised_text, `${item.title}.txt`)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    TXT
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadAsDocx(item.revised_text, item.title, `${item.title}.docx`)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    DOCX
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadAsPdf(item.revised_text, item.title, `${item.title}.pdf`)
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/50 dark:text-slate-400">
                  <div className="mb-1 font-semibold uppercase tracking-wider text-slate-500">
                    Original
                  </div>
                  <p className="line-clamp-4">{item.original_text}</p>
                </div>
                <div className="rounded-xl bg-blue-50/40 p-3 text-xs leading-relaxed text-slate-700 dark:bg-blue-950/20 dark:text-slate-300">
                  <div className="mb-1 font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    Revised
                  </div>
                  <p className="line-clamp-4">{item.revised_text}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
