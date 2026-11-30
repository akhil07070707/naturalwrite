import React, { useRef, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ClipboardPaste,
  Copy,
  Download,
  FileText,
  FileUp,
  Loader2,
  RefreshCw,
  Trash2,
  Wand2,
} from 'lucide-react';
import { api } from '../lib/api';
import { downloadAsDocx, downloadAsPdf, downloadAsTxt } from '../lib/exportDocx';
import { computeTextStats } from '../lib/textStats';
import {
  MeaningPreservationReport,
  NavSection,
  RewriteResponse,
  RewritingMode,
} from '../types';
import { MeaningReport } from './MeaningReport';

interface RewriterEditorProps {
  originalText: string;
  onOriginalTextChange: (text: string) => void;
  revisedText: string;
  onRevisedTextChange: (text: string) => void;
  mode: RewritingMode;
  onModeChange: (mode: RewritingMode) => void;
  autoVerify: boolean;
  preserveFormatting: boolean;
  onSaveToHistory: (result: RewriteResponse) => Promise<void>;
  onNavigate: (section: NavSection) => void;
}

const MODES: { id: RewritingMode; label: string; description: string }[] = [
  {
    id: 'natural_academic',
    label: 'Natural Academic',
    description: 'Straightforward academic English without repetitive phrases or inflated vocabulary.',
  },
  {
    id: 'simple_scientific',
    label: 'Simple Scientific',
    description: 'Clear, accessible scientific language while retaining all technical terminology.',
  },
  {
    id: 'journal_writing',
    label: 'Journal Writing',
    description: 'Formal manuscript style for peer-reviewed journals without exaggerated claims.',
  },
  {
    id: 'deep_restructuring',
    label: 'Deep Restructuring',
    description: 'Reorganise sentence and paragraph flow for readability while preserving meaning.',
  },
];

export const RewriterEditor: React.FC<RewriterEditorProps> = ({
  originalText,
  onOriginalTextChange,
  revisedText,
  onRevisedTextChange,
  mode,
  onModeChange,
  autoVerify,
  preserveFormatting,
  onSaveToHistory,
  onNavigate,
}) => {
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [meaningReport, setMeaningReport] = useState<MeaningPreservationReport | null>(null);
  const [lastResult, setLastResult] = useState<RewriteResponse | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const originalStats = computeTextStats(originalText);
  const revisedStats = computeTextStats(revisedText);

  const handleRewrite = async () => {
    if (!originalText.trim()) {
      setError('Please enter or paste academic text to rewrite.');
      return;
    }

    setLoading(true);
    setError(null);
    setSaved(false);

    try {
      const result = await api.rewrite({
        text: originalText,
        mode,
        preserve_formatting: preserveFormatting,
        run_verification: autoVerify,
      });
      onRevisedTextChange(result.revised_text);
      setMeaningReport(result.meaning_report ?? null);
      setLastResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const handlePaste = async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      if (clipText) {
        onOriginalTextChange(clipText);
        setError(null);
      }
    } catch {
      setError('Clipboard paste permission was denied. Please paste directly into the text box.');
    }
  };

  const handleClear = () => {
    onOriginalTextChange('');
    onRevisedTextChange('');
    setMeaningReport(null);
    setLastResult(null);
    setUploadedFileName(null);
    setError(null);
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    setError(null);
    setSaved(false);
    setUploadedFileName(file.name);

    try {
      const result = await api.rewriteDocument({
        file,
        mode,
        preserve_formatting: preserveFormatting,
        run_verification: autoVerify,
      });
      onOriginalTextChange(result.original_text);
      onRevisedTextChange(result.revised_text);
      setMeaningReport(result.meaning_report ?? null);
      setLastResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process uploaded document.');
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!revisedText) return;
    setExportingPdf(true);
    setError(null);
    try {
      const baseName = uploadedFileName
        ? `${uploadedFileName.replace(/\.(pdf|docx|txt)$/i, '')}-revised`
        : 'naturalwrite-revised';
      await downloadAsPdf(revisedText, baseName, `${baseName}.pdf`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF export failed.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleCopy = async () => {
    if (!revisedText) return;
    await navigator.clipboard.writeText(revisedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = async () => {
    if (!revisedText) return;
    const payload: RewriteResponse = lastResult ?? {
      original_text: originalText,
      revised_text: revisedText,
      mode,
      provider: 'gemini',
      model: 'gemini',
      meaning_report: meaningReport,
    };
    await onSaveToHistory(payload);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-5">
      {/* Mode Selector */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Rewriting Mode</h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Select a style suited to your manuscript section
          </span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onModeChange(m.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600 dark:border-blue-500 dark:bg-blue-950/40 dark:ring-blue-500'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:hover:border-slate-700 dark:hover:bg-slate-800/60'
                }`}
              >
                <div
                  className={`text-sm font-semibold ${
                    active ? 'text-blue-700 dark:text-blue-300' : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {m.label}
                </div>
                <p className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">
                  {m.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Upload PDF / Word Document Bar */}
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileUp className="h-5 w-5" />}
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Upload PDF or Word Document (.pdf, .docx, .txt)
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {uploading
                  ? `Extracting and revising ${uploadedFileName ?? 'document'}...`
                  : uploadedFileName
                    ? `Loaded: ${uploadedFileName} — revise or export back as DOCX or PDF below.`
                    : 'Automatically extracts text, revises in chunks using your selected mode, and lets you download back as Word or PDF.'}
              </div>
            </div>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              className="hidden"
              onChange={(e) => {
                const selected = e.target.files?.[0];
                if (selected) {
                  handleFileUpload(selected);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              disabled={uploading || loading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 transition hover:border-blue-400 hover:bg-blue-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-blue-600"
            >
              <FileUp className="h-4 w-4" />
              {uploading ? 'Processing...' : 'Choose File'}
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Two-Column Editor */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* LEFT COLUMN: Original Text */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Original Academic Text
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePaste}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ClipboardPaste className="h-3.5 w-3.5" />
                Paste
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={!originalText && !revisedText}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </div>

          <textarea
            value={originalText}
            onChange={(e) => onOriginalTextChange(e.target.value)}
            placeholder="Paste your abstract, methods, results, or discussion paragraph(s) here..."
            className="min-h-[320px] w-full flex-1 resize-y bg-transparent p-4 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <div className="flex items-center gap-3">
              <span>{originalStats.words} words</span>
              <span>{originalStats.characters} characters</span>
              <span>{originalStats.paragraphs} paragraphs</span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Revised Text */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Revised Output
            </span>
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!revisedText}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => downloadAsTxt(revisedText)}
                disabled={!revisedText}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
                title="Download as TXT"
              >
                <FileText className="h-3.5 w-3.5" />
                TXT
              </button>
              <button
                type="button"
                onClick={() => {
                  const baseName = uploadedFileName
                    ? `${uploadedFileName.replace(/\.(pdf|docx|txt)$/i, '')}-revised`
                    : 'naturalwrite-revised';
                  downloadAsDocx(revisedText, baseName, `${baseName}.docx`);
                }}
                disabled={!revisedText}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
                title="Download as DOCX"
              >
                <Download className="h-3.5 w-3.5" />
                DOCX
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={!revisedText || exportingPdf}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
                title="Download as PDF"
              >
                {exportingPdf ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                PDF
              </button>
              <button
                type="button"
                onClick={handleRewrite}
                disabled={loading || !originalText.trim()}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"
                title="Regenerate revision"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Regenerate
              </button>
            </div>
          </div>

          <textarea
            value={revisedText}
            onChange={(e) => onRevisedTextChange(e.target.value)}
            placeholder="Your revised academic text will appear here..."
            className="min-h-[320px] w-full flex-1 resize-y bg-transparent p-4 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <div className="flex items-center gap-3">
              <span>{revisedStats.words} words</span>
              <span>{revisedStats.characters} characters</span>
              <span>{revisedStats.paragraphs} paragraphs</span>
            </div>
            {revisedText && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('compare')}
                  className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  Compare Diff
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {saved ? <Check className="h-3 w-3 text-emerald-500" /> : <BookmarkPlus className="h-3 w-3" />}
                  {saved ? 'Saved' : 'Save'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Central Action Button */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={handleRewrite}
          disabled={loading || !originalText.trim()}
          className="inline-flex items-center gap-2.5 rounded-xl bg-blue-600 px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Revising Text...
            </>
          ) : (
            <>
              <Wand2 className="h-4 w-4" />
              Rewrite Text
            </>
          )}
        </button>
      </div>

      {/* Scientific Meaning Preservation Report */}
      {meaningReport && <MeaningReport report={meaningReport} />}
    </div>
  );
};
