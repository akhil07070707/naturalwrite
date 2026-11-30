import { useEffect, useState } from 'react';
import { CompareVersions } from './components/CompareVersions';
import { Dashboard } from './components/Dashboard';
import { ExpressionReview } from './components/ExpressionReview';
import { GrammarCorrection } from './components/GrammarCorrection';
import { Layout } from './components/Layout';
import { RewriterEditor } from './components/RewriterEditor';
import { SentenceImprover } from './components/SentenceImprover';
import { SettingsView } from './components/SettingsView';
import { WritingHistory } from './components/WritingHistory';
import { api } from './lib/api';
import { deleteHistoryItem, loadHistory, saveHistoryItem } from './lib/historyStore';
import { supabase } from './lib/supabase';
import {
  HealthResponse,
  NavSection,
  RewriteResponse,
  RewritingMode,
  UserSettings,
  WritingHistoryItem,
} from './types';

const SETTINGS_KEY = 'naturalwrite_settings_v1';

function loadInitialSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return JSON.parse(raw) as UserSettings;
  } catch {
    // ignore
  }
  return {
    theme: 'light',
    defaultMode: 'natural_academic',
    autoVerifyMeaning: true,
    preserveFormatting: true,
  };
}

export function App() {
  const [settings, setSettings] = useState<UserSettings>(loadInitialSettings);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [originalText, setOriginalText] = useState<string>('');
  const [revisedText, setRevisedText] = useState<string>('');
  const [mode, setMode] = useState<RewritingMode>(settings.defaultMode);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [history, setHistory] = useState<WritingHistoryItem[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    api
      .health()
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  useEffect(() => {
    if (!supabase) {
      loadHistory(null).then(setHistory);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user ?? null;
      setUserId(user?.id ?? null);
      setUserEmail(user?.email ?? null);
      loadHistory(user?.id ?? null).then(setHistory);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setUserId(user?.id ?? null);
      setUserEmail(user?.email ?? null);
      loadHistory(user?.id ?? null).then(setHistory);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleUpdateSettings = (partial: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
    if (partial.defaultMode) {
      setMode(partial.defaultMode);
    }
  };

  const handleSaveToHistory = async (result: RewriteResponse) => {
    const firstLine = result.original_text.trim().split('\n')[0].slice(0, 60);
    const title = firstLine.length >= 60 ? `${firstLine}...` : firstLine || 'Untitled Revision';
    const saved = await saveHistoryItem(
      {
        title,
        original_text: result.original_text,
        revised_text: result.revised_text,
        mode: result.mode,
        meaning_status: result.meaning_report?.overall_status,
      },
      userId
    );
    setHistory((prev) => [saved, ...prev]);
  };

  const handleDeleteHistory = async (item: WritingHistoryItem) => {
    await deleteHistoryItem(item.id, item.source, userId);
    setHistory((prev) => prev.filter((h) => h.id !== item.id));
  };

  const handleCompareFromHistory = (item: WritingHistoryItem) => {
    setOriginalText(item.original_text);
    setRevisedText(item.revised_text);
    setActiveSection('compare');
  };

  return (
    <Layout
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      theme={settings.theme}
      onToggleTheme={() =>
        handleUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
      }
      health={health}
      userEmail={userEmail}
    >
      {activeSection === 'dashboard' && (
        <Dashboard
          onNavigate={setActiveSection}
          onLoadSample={(sample) => {
            setOriginalText(sample);
            setRevisedText('');
          }}
          history={history}
        />
      )}

      {activeSection === 'rewriter' && (
        <RewriterEditor
          originalText={originalText}
          onOriginalTextChange={setOriginalText}
          revisedText={revisedText}
          onRevisedTextChange={setRevisedText}
          mode={mode}
          onModeChange={setMode}
          autoVerify={settings.autoVerifyMeaning}
          preserveFormatting={settings.preserveFormatting}
          onSaveToHistory={handleSaveToHistory}
          onNavigate={setActiveSection}
        />
      )}

      {activeSection === 'sentence-improver' && (
        <SentenceImprover text={originalText} onTextChange={setOriginalText} />
      )}

      {activeSection === 'expression-review' && (
        <ExpressionReview text={originalText} onTextChange={setOriginalText} />
      )}

      {activeSection === 'grammar' && (
        <GrammarCorrection text={originalText} onTextChange={setOriginalText} />
      )}

      {activeSection === 'compare' && (
        <CompareVersions
          originalText={originalText}
          revisedText={revisedText}
          onApplyMerged={(merged) => {
            setRevisedText(merged);
            setActiveSection('rewriter');
          }}
        />
      )}

      {activeSection === 'history' && (
        <WritingHistory
          items={history}
          onCompare={handleCompareFromHistory}
          onDelete={handleDeleteHistory}
          isAuthenticated={Boolean(userId)}
        />
      )}

      {activeSection === 'settings' && (
        <SettingsView
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          userEmail={userEmail}
          health={health}
        />
      )}
    </Layout>
  );
}

export default App;
