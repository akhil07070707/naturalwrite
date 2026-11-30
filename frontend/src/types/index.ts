export type NavSection =
  | 'dashboard'
  | 'rewriter'
  | 'sentence-improver'
  | 'expression-review'
  | 'grammar'
  | 'compare'
  | 'history'
  | 'settings';

export type RewritingMode =
  | 'natural_academic'
  | 'simple_scientific'
  | 'journal_writing'
  | 'deep_restructuring';

export type SentenceAction =
  | 'simplify'
  | 'improve_flow'
  | 'make_direct'
  | 'reduce_repetition'
  | 'preserve_technical';

export type MeaningCheckStatus =
  | 'No obvious changes detected.'
  | 'Numerical values changed.'
  | 'Scientific terminology changed.'
  | 'Citation or reference changed.'
  | 'Possible change in scientific meaning.';

export interface MeaningCheckDetail {
  category: string;
  passed: boolean;
  message: string;
  original_items: string[];
  revised_items: string[];
}

export interface MeaningPreservationReport {
  overall_status: MeaningCheckStatus;
  statuses: MeaningCheckStatus[];
  details: MeaningCheckDetail[];
  disclaimer: string;
}

export interface RewriteResponse {
  original_text: string;
  revised_text: string;
  mode: RewritingMode;
  provider: string;
  model: string;
  meaning_report?: MeaningPreservationReport | null;
}

export interface DocumentRewriteResponse extends RewriteResponse {
  filename: string;
  file_type: string;
  sections_or_pages: number;
  chunks_processed: number;
}

export interface SentenceImproveResponse {
  original_sentence: string;
  improved_sentence: string;
  action: SentenceAction;
  provider: string;
  model: string;
}

export interface GrammarIssue {
  original: string;
  corrected: string;
  reason: string;
}

export interface GrammarResponse {
  original_text: string;
  corrected_text: string;
  issues: GrammarIssue[];
  provider: string;
  model: string;
}

export interface ExpressionFinding {
  id: string;
  category: string;
  original_expression: string;
  reason: string;
  natural_alternative: string;
  context_snippet: string;
}

export interface ExpressionReviewResponse {
  text: string;
  findings: ExpressionFinding[];
  summary: string;
  disclaimer: string;
}

export interface HealthResponse {
  status: string;
  version: string;
  provider: string;
  model: string;
  ai_configured: boolean;
}

export interface WritingHistoryItem {
  id: string;
  title: string;
  original_text: string;
  revised_text: string;
  mode: RewritingMode;
  meaning_status?: MeaningCheckStatus;
  created_at: string;
  source: 'supabase' | 'local';
}

export interface UserSettings {
  theme: 'light' | 'dark';
  defaultMode: RewritingMode;
  autoVerifyMeaning: boolean;
  preserveFormatting: boolean;
}
