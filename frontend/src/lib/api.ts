import {
  DocumentRewriteResponse,
  ExpressionReviewResponse,
  GrammarResponse,
  HealthResponse,
  MeaningPreservationReport,
  RewriteResponse,
  RewritingMode,
  SentenceAction,
  SentenceImproveResponse,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '';

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers ?? {}),
      },
      ...options,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the NaturalWrite backend server. Please ensure the FastAPI server is running.',
      0
    );
  }

  if (!response.ok) {
    let detail = `Request failed with status ${response.status}`;
    try {
      const data = await response.json();
      if (typeof data?.detail === 'string') {
        detail = data.detail;
      }
    } catch {
      // ignore json parse failure
    }
    throw new ApiError(detail, response.status);
  }

  return response.json() as Promise<T>;
}

export const api = {
  health: () => request<HealthResponse>('/api/health'),

  rewrite: (payload: {
    text: string;
    mode: RewritingMode;
    preserve_formatting?: boolean;
    run_verification?: boolean;
  }) =>
    request<RewriteResponse>('/api/rewrite', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  improveSentence: (payload: {
    sentence: string;
    action: SentenceAction;
    context?: string;
  }) =>
    request<SentenceImproveResponse>('/api/sentence-improve', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  grammarCheck: (payload: { text: string }) =>
    request<GrammarResponse>('/api/grammar', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  expressionReview: (payload: { text: string }) =>
    request<ExpressionReviewResponse>('/api/expression-review', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyMeaning: (payload: { original_text: string; revised_text: string }) =>
    request<MeaningPreservationReport>('/api/verify-meaning', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  rewriteDocument: async (payload: {
    file: File;
    mode: RewritingMode;
    preserve_formatting?: boolean;
    run_verification?: boolean;
  }): Promise<DocumentRewriteResponse> => {
    const formData = new FormData();
    formData.append('file', payload.file);
    formData.append('mode', payload.mode);
    formData.append('preserve_formatting', String(payload.preserve_formatting ?? true));
    formData.append('run_verification', String(payload.run_verification ?? true));

    let response: Response;
    try {
      response = await fetch(`${API_BASE}/api/document-rewrite`, {
        method: 'POST',
        body: formData,
      });
    } catch {
      throw new ApiError(
        'Unable to reach the NaturalWrite backend server. Please ensure the server is running.',
        0
      );
    }

    if (!response.ok) {
      let detail = `Document upload failed with status ${response.status}`;
      try {
        const data = await response.json();
        if (typeof data?.detail === 'string') detail = data.detail;
      } catch {
        // ignore
      }
      throw new ApiError(detail, response.status);
    }

    return response.json() as Promise<DocumentRewriteResponse>;
  },

  exportPdf: async (payload: { text: string; title?: string }): Promise<Blob> => {
    const response = await fetch(`${API_BASE}/api/export-pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: payload.text,
        title: payload.title || 'NaturalWrite Revised Document',
      }),
    });
    if (!response.ok) {
      throw new ApiError(`PDF export failed with status ${response.status}`, response.status);
    }
    return response.blob();
  },
};

export { ApiError };
