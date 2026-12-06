import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Moon,
  RefreshCw,
  Server,
  Sun,
  X,
  XCircle,
} from 'lucide-react';
import { api } from '../services/api';

const STATUS_BADGE_STYLES = {
  green: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/25',
  yellow: 'bg-amber-500/15 text-amber-500 border-amber-500/25',
  red: 'bg-rose-500/15 text-rose-500 border-rose-500/25',
};

const STATUS_DOT_STYLES = {
  green: 'bg-emerald-500',
  yellow: 'bg-amber-500',
  red: 'bg-rose-500',
};

export function SettingsModal({
  isOpen,
  onClose,
  isDark,
  onToggleTheme,
  temperature,
  onChangeTemperature,
  userName,
  onChangeUserName,
  healthStatus,
  onRefreshHealth,
  initialTestResult,
  onTestResultChange,
}) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(initialTestResult || null);

  useEffect(() => {
    if (initialTestResult) {
      setTestResult(initialTestResult);
    }
  }, [initialTestResult]);

  useEffect(() => {
    if (isOpen) {
      onRefreshHealth();
    }
  }, [isOpen, onRefreshHealth]);

  if (!isOpen) return null;

  const backendConnected = Boolean(healthStatus?.backend_connected);
  const keyConfigured = Boolean(healthStatus?.api_key_configured);

  const handleTestConnection = async () => {
    if (testing) return;
    setTesting(true);
    setTestResult(null);
    try {
      const res = await api.verifyOpenAI();
      const resultWithTime = {
        ...res,
        testedAt: new Date().toLocaleTimeString(),
      };
      setTestResult(resultWithTime);
      if (onTestResultChange) onTestResultChange(resultWithTime);
      await onRefreshHealth();
    } catch (err) {
      const errResult = {
        ok: false,
        status: err.code === 'BACKEND_UNAVAILABLE' ? 'backend_unavailable' : 'error',
        message:
          err.message ||
          'Cannot connect to the backend. Please start the FastAPI server.',
        testedAt: new Date().toLocaleTimeString(),
      };
      setTestResult(errResult);
      if (onTestResultChange) onTestResultChange(errResult);
      await onRefreshHealth();
    } finally {
      setTesting(false);
    }
  };

  // Determine OpenAI status badge (never green unless a real test succeeded)
  let openaiBadge = {
    tone: 'yellow',
    label: 'Configuration Required',
  };
  if (!backendConnected) {
    openaiBadge = {
      tone: 'red',
      label: 'Connection Failed',
    };
  } else if (!keyConfigured) {
    openaiBadge = {
      tone: 'yellow',
      label: 'Configuration Required',
    };
  } else if (testResult?.ok) {
    openaiBadge = {
      tone: 'green',
      label: 'Connected',
    };
  } else if (testResult && !testResult.ok) {
    openaiBadge = {
      tone: 'red',
      label: 'Connection Failed',
    };
  } else {
    openaiBadge = {
      tone: 'yellow',
      label: 'Ready to Test',
    };
  }

  const backendBadge = backendConnected
    ? { tone: 'green', label: 'Connected' }
    : { tone: 'red', label: 'Connection Failed' };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-300/80 dark:border-slate-800 bg-[#eef1f6] dark:bg-slate-900 shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Settings & Preferences
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* A. Display Name */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Display Name
            </label>
            <input
              type="text"
              value={userName}
              onChange={(e) => onChangeUserName(e.target.value)}
              placeholder="Enter your name"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          {/* B. Appearance Theme */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-white">
                Appearance Theme
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Switch between Dark and Light mode
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              {isDark ? (
                <Moon className="w-4 h-4 text-indigo-400" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
              <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
            </button>
          </div>

          {/* C. Response Creativity / Temperature */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-medium text-slate-900 dark:text-white">
                Response Creativity (Temperature)
              </span>
              <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-500 dark:text-indigo-300">
                {temperature.toFixed(1)}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1.2"
              step="0.1"
              value={temperature}
              onChange={(e) => onChangeTemperature(parseFloat(e.target.value))}
              className="w-full accent-indigo-500 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1">
              <span>0.0 (Precise)</span>
              <span>0.7 (Balanced)</span>
              <span>1.2 (Creative)</span>
            </div>
          </div>

          {/* E. Backend Connection Status */}
          <div className="p-4 rounded-xl border border-slate-300/70 dark:border-slate-800 bg-[#e5eaf1] dark:bg-slate-950/60 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Server className="w-4 h-4 text-slate-400" />
                <span>Backend Connection Status</span>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full border ${
                  STATUS_BADGE_STYLES[backendBadge.tone]
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    STATUS_DOT_STYLES[backendBadge.tone]
                  }`}
                />
                {backendBadge.label}
              </span>
            </div>

            {!backendConnected ? (
              <p className="text-xs text-rose-600 dark:text-rose-300 leading-relaxed">
                {healthStatus?.error ||
                  'Cannot connect to the backend. Please start the FastAPI server.'}
              </p>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                FastAPI server is reachable and SQLite storage is active.
              </p>
            )}
          </div>

          {/* D. OpenAI API Integration */}
          <div className="p-4 rounded-xl border border-slate-300/70 dark:border-slate-800 bg-[#e5eaf1] dark:bg-slate-950/60 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                OpenAI API Integration
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full border ${
                  STATUS_BADGE_STYLES[openaiBadge.tone]
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    STATUS_DOT_STYLES[openaiBadge.tone]
                  }`}
                />
                {openaiBadge.label}
              </span>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
              <div className="flex items-center justify-between">
                <span>Configured Model:</span>
                <code className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-indigo-500 dark:text-indigo-300 font-mono">
                  {healthStatus?.model || 'gpt-4o-mini'}
                </code>
              </div>
              <div className="flex items-center justify-between">
                <span>API Key Status:</span>
                <span
                  className={`font-medium ${
                    !backendConnected
                      ? 'text-rose-500'
                      : keyConfigured
                      ? 'text-emerald-500'
                      : 'text-amber-500'
                  }`}
                >
                  {!backendConnected
                    ? 'Unknown (Backend Offline)'
                    : keyConfigured
                    ? 'Configured in .env'
                    : 'Key Missing'}
                </span>
              </div>
              <div className="text-[11px] opacity-80">
                Key Storage: Secured on backend via <code className="font-mono">.env</code> (never exposed to browser)
              </div>
            </div>

            <button
              type="button"
              onClick={handleTestConnection}
              disabled={testing}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-medium transition-colors cursor-pointer"
            >
              {testing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Testing OpenAI Connection...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Test OpenAI Connection</span>
                </>
              )}
            </button>

            {testResult && (
              <div
                className={`p-3 rounded-xl text-xs leading-relaxed border ${
                  testResult.ok
                    ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-300'
                    : testResult.status === 'key_missing'
                    ? 'bg-amber-500/10 border-amber-500/25 text-amber-600 dark:text-amber-300'
                    : 'bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1 font-semibold">
                  <div className="flex items-center gap-1.5">
                    {testResult.ok ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : testResult.status === 'key_missing' ? (
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>Last Connection Test Result</span>
                  </div>
                  {testResult.testedAt && (
                    <span className="text-[10px] opacity-75 font-normal">
                      {testResult.testedAt}
                    </span>
                  )}
                </div>
                <p>{testResult.message}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
