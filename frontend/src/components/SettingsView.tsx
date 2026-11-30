import React, { useState } from 'react';
import { LogIn, LogOut, Moon, Sun } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { HealthResponse, RewritingMode, UserSettings } from '../types';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (partial: Partial<UserSettings>) => void;
  userEmail: string | null;
  health: HealthResponse | null;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  userEmail,
  health,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthLoading(true);
    setAuthMessage(null);

    try {
      if (authMode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setAuthMessage('Signed in successfully.');
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setAuthMessage('Account created. Check your email if confirmation is enabled.');
      }
    } catch (err) {
      setAuthMessage(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setAuthMessage('Signed out.');
  };

  return (
    <div className="space-y-5">
      {/* Editor Preferences */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Editor Preferences
        </h2>
        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Appearance Theme
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Switch between light and dark academic workspace
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {settings.theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4" /> Light Mode
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4" /> Dark Mode
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Default Rewriting Mode
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Pre-selected mode when opening the Academic Rewriter
              </div>
            </div>
            <select
              value={settings.defaultMode}
              onChange={(e) =>
                onUpdateSettings({ defaultMode: e.target.value as RewritingMode })
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="natural_academic">Natural Academic</option>
              <option value="simple_scientific">Simple Scientific</option>
              <option value="journal_writing">Journal Writing</option>
              <option value="deep_restructuring">Deep Restructuring</option>
            </select>
          </div>

          <label className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Automatic Scientific Meaning Verification
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Run post-revision checks for numbers, terminology, citations, and causal claims
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.autoVerifyMeaning}
              onChange={(e) => onUpdateSettings({ autoVerifyMeaning: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
          </label>
        </div>
      </section>

      {/* Supabase Account Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Account & Cloud History (Supabase)
        </h2>

        {!isSupabaseConfigured ? (
          <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Supabase is not configured in this environment. You can use all rewriting features and
            browser-local Writing History without an account. To enable cloud accounts, set{' '}
            <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
            <code>frontend/.env</code>.
          </p>
        ) : userEmail ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-700 dark:text-slate-300">
              Signed in as <span className="font-semibold">{userEmail}</span>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        ) : (
          <form onSubmit={handleAuth} className="mt-4 max-w-md space-y-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAuthMode('signin')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  authMode === 'signin'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('signup')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  authMode === 'signup'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Create Account
              </button>
            </div>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Academic email address"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 6 characters)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="submit"
              disabled={authLoading}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <LogIn className="h-3.5 w-3.5" />
              {authMode === 'signin' ? 'Sign In' : 'Create Account'}
            </button>
            {authMessage && (
              <p className="text-xs text-slate-600 dark:text-slate-400">{authMessage}</p>
            )}
          </form>
        )}
      </section>

      {/* Backend Status */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Backend & AI Provider Status
        </h2>
        {health ? (
          <div className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-2 dark:text-slate-400">
            <div>
              Status: <span className="font-semibold text-emerald-600">{health.status}</span>
            </div>
            <div>
              Provider: <span className="font-semibold">{health.provider}</span>
            </div>
            <div>
              Model: <span className="font-semibold">{health.model}</span>
            </div>
            <div>
              Gemini API Key:{' '}
              <span
                className={`font-semibold ${
                  health.ai_configured ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {health.ai_configured ? 'Configured' : 'Not configured in backend/.env'}
              </span>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
            Backend server is currently unreachable. Start the FastAPI server on port 8000.
          </p>
        )}
      </section>
    </div>
  );
};
