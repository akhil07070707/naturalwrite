import { supabase, isSupabaseConfigured } from './supabase';
import { MeaningCheckStatus, RewritingMode, WritingHistoryItem } from '../types';

const LOCAL_STORAGE_KEY = 'naturalwrite_history_v1';

function readLocalHistory(): WritingHistoryItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as WritingHistoryItem[];
  } catch {
    return [];
  }
}

function writeLocalHistory(items: WritingHistoryItem[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items.slice(0, 100)));
  } catch {
    // ignore quota errors
  }
}

export async function loadHistory(userId?: string | null): Promise<WritingHistoryItem[]> {
  if (isSupabaseConfigured && supabase && userId) {
    const { data, error } = await supabase
      .from('writing_history')
      .select('id, title, original_text, revised_text, mode, meaning_status, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100);

    if (!error && data) {
      return data.map((row) => ({
        id: row.id,
        title: row.title,
        original_text: row.original_text,
        revised_text: row.revised_text,
        mode: row.mode as RewritingMode,
        meaning_status: row.meaning_status as MeaningCheckStatus | undefined,
        created_at: row.created_at,
        source: 'supabase' as const,
      }));
    }
  }

  return readLocalHistory();
}

export async function saveHistoryItem(
  item: {
    title: string;
    original_text: string;
    revised_text: string;
    mode: RewritingMode;
    meaning_status?: MeaningCheckStatus;
  },
  userId?: string | null
): Promise<WritingHistoryItem> {
  if (isSupabaseConfigured && supabase && userId) {
    const { data, error } = await supabase
      .from('writing_history')
      .insert({
        user_id: userId,
        title: item.title,
        original_text: item.original_text,
        revised_text: item.revised_text,
        mode: item.mode,
        meaning_status: item.meaning_status ?? null,
      })
      .select('id, title, original_text, revised_text, mode, meaning_status, created_at')
      .single();

    if (!error && data) {
      return {
        id: data.id,
        title: data.title,
        original_text: data.original_text,
        revised_text: data.revised_text,
        mode: data.mode as RewritingMode,
        meaning_status: data.meaning_status as MeaningCheckStatus | undefined,
        created_at: data.created_at,
        source: 'supabase',
      };
    }
  }

  const localItem: WritingHistoryItem = {
    id: crypto.randomUUID(),
    title: item.title,
    original_text: item.original_text,
    revised_text: item.revised_text,
    mode: item.mode,
    meaning_status: item.meaning_status,
    created_at: new Date().toISOString(),
    source: 'local',
  };
  const existing = readLocalHistory();
  writeLocalHistory([localItem, ...existing]);
  return localItem;
}

export async function deleteHistoryItem(
  id: string,
  source: 'supabase' | 'local',
  userId?: string | null
): Promise<void> {
  if (source === 'supabase' && isSupabaseConfigured && supabase && userId) {
    await supabase.from('writing_history').delete().eq('id', id).eq('user_id', userId);
    return;
  }

  const existing = readLocalHistory();
  writeLocalHistory(existing.filter((item) => item.id !== id));
}
