import { useRef, useState } from 'react';
import {
  Download,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { WORKSPACE_COLOR_MAP } from '../components/WorkspaceIcon';
import { useApp } from '../context/AppContext';
import type {
  AccentColorId,
  CurrencyCode,
  DateFormatPreference,
  DensityPreference,
  ThemeMode,
} from '../types/readyroom';
import { getPlatformService } from '../services/platform';
import { validateBackupDataset } from '../utils/calculations';

const CURRENCIES: Array<{ code: CurrencyCode; label: string }> = [
  { code: 'USD', label: 'USD ($) · US Dollar' },
  { code: 'INR', label: 'INR (₹) · Indian Rupee' },
  { code: 'BDT', label: 'BDT (৳) · Bangladeshi Taka' },
  { code: 'EUR', label: 'EUR (€) · Euro' },
  { code: 'GBP', label: 'GBP (£) · British Pound' },
  { code: 'JPY', label: 'JPY (¥) · Japanese Yen' },
  { code: 'CAD', label: 'CAD ($) · Canadian Dollar' },
  { code: 'AUD', label: 'AUD ($) · Australian Dollar' },
];

export function SettingsPage() {
  const {
    dataset,
    preferences,
    updatePreferences,
    importDataset,
    resetWorkspaceData,
    requestConfirm,
    addToast,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState('');

  const platform = getPlatformService();

  const handleExportJSON = async () => {
    const payload = {
      ...dataset,
      exportedAt: new Date().toISOString(),
    };
    const dateStamp = new Date().toISOString().slice(0, 10);
    const result = await platform.exportTextFile({
      filename: `readyroom-backup-${dateStamp}.json`,
      content: JSON.stringify(payload, null, 2),
      mimeType: 'application/json',
    });
    if (result.ok) {
      addToast(result.message ?? 'JSON backup exported');
    } else if (result.message && result.message !== 'Share cancelled.') {
      addToast(result.message, 'error');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError('');
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const validation = validateBackupDataset(parsed);
      if (validation.valid === false) {
        setImportError(validation.error);
        addToast(validation.error, 'error');
        return;
      }
      requestConfirm({
        title: 'Import READYROOM backup?',
        message: `This will replace your current local data with ${validation.data.workspaces.length} workspaces and ${validation.data.tasks.length} tasks from "${file.name}".`,
        confirmLabel: 'Import Backup',
        onConfirm: () => importDataset(validation.data),
      });
    } catch {
      const msg = 'Could not parse JSON file. Please select a valid READYROOM backup.';
      setImportError(msg);
      addToast(msg, 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
          Personalize your interface, formatting preferences, and local browser backups.
        </p>
      </div>

      {/* Appearance */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] space-y-5">
        <div>
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Appearance
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Choose how READYROOM looks on this device.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
              Theme
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'system', label: 'System', icon: Monitor },
                ] as Array<{ id: ThemeMode; label: string; icon: typeof Moon }>
              ).map((t) => {
                const Icon = t.icon;
                const active = preferences.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updatePreferences({ theme: t.id })}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border py-2.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]'
                    }`}
                  >
                    <Icon size={14} />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
              Interface Density
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'comfortable', label: 'Comfortable' },
                  { id: 'compact', label: 'Compact' },
                ] as Array<{ id: DensityPreference; label: string }>
              ).map((d) => {
                const active = preferences.density === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => updatePreferences({ density: d.id })}
                    className={`rounded-lg border py-2.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
            Accent Color
          </span>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {(Object.keys(WORKSPACE_COLOR_MAP) as AccentColorId[]).map((col) => {
              const active = preferences.accentColor === col;
              return (
                <button
                  key={col}
                  type="button"
                  onClick={() => updatePreferences({ accentColor: col })}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]'
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${WORKSPACE_COLOR_MAP[col].bar}`}
                  />
                  <span>{WORKSPACE_COLOR_MAP[col].label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Regional & Profile Preferences */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] space-y-4">
        <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
          Preferences
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="pref-name"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Local Profile Name
            </label>
            <input
              id="pref-name"
              type="text"
              value={preferences.userName}
              onChange={(e) => updatePreferences({ userName: e.target.value })}
              placeholder="Your name"
              className="mt-1.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="pref-currency"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Currency
            </label>
            <select
              id="pref-currency"
              value={preferences.currency}
              onChange={(e) =>
                updatePreferences({ currency: e.target.value as CurrencyCode })
              }
              className="mt-1.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="pref-date"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Date Display
            </label>
            <select
              id="pref-date"
              value={preferences.dateFormat}
              onChange={(e) =>
                updatePreferences({
                  dateFormat: e.target.value as DateFormatPreference,
                })
              }
              className="mt-1.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="medium">Nov 28, 2026</option>
              <option value="short">11/28/26</option>
              <option value="iso">2026-11-28</option>
            </select>
          </div>
        </div>
      </section>

      {/* Data Management & Local Privacy */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Data Management & Local Privacy
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              READYROOM runs entirely inside your browser. Workspaces, tasks, checklists, budgets, and notes are saved locally in IndexedDB, and preferences in LocalStorage—nothing is uploaded to any server.
            </p>
          </div>
          <ShieldCheck size={20} className="shrink-0 text-emerald-500" />
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-3.5 text-xs sm:grid-cols-4">
          <div>
            <p className="text-[var(--text-muted)]">Workspaces</p>
            <p className="mt-0.5 font-mono-num text-sm font-semibold text-[var(--text-primary)]">
              {dataset.workspaces.length}
            </p>
          </div>
          <div>
            <p className="text-[var(--text-muted)]">Tasks</p>
            <p className="mt-0.5 font-mono-num text-sm font-semibold text-[var(--text-primary)]">
              {dataset.tasks.length}
            </p>
          </div>
          <div>
            <p className="text-[var(--text-muted)]">Checklist Items</p>
            <p className="mt-0.5 font-mono-num text-sm font-semibold text-[var(--text-primary)]">
              {dataset.checklists.length}
            </p>
          </div>
          <div>
            <p className="text-[var(--text-muted)]">Notes & Expenses</p>
            <p className="mt-0.5 font-mono-num text-sm font-semibold text-[var(--text-primary)]">
              {dataset.notes.length + dataset.expenses.length}
            </p>
          </div>
        </div>

        {importError && (
          <p role="alert" className="text-xs font-medium text-rose-500">
            {importError}
          </p>
        )}

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExportJSON}
            aria-label="Download all data as JSON"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
          >
            <Download size={14} />
            Download JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Upload JSON backup"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
          >
            <Upload size={14} />
            Upload JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() =>
              requestConfirm({
                title: 'Reset all READYROOM data?',
                message:
                  'This clears all workspaces, tasks, checklists, timeline events, budgets, and notes from your browser.',
                confirmLabel: 'Clear Everything',
                destructive: true,
                onConfirm: () => resetWorkspaceData(),
              })
            }
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-500 hover:bg-rose-500/15 transition-colors"
          >
            <Trash2 size={14} />
            Reset All Data
          </button>
        </div>
      </section>

      {/* Keyboard Shortcuts & About */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Keyboard Shortcuts
          </h2>
          <ul className="mt-3 divide-y divide-[var(--border-hairline)] text-xs">
            <li className="flex items-center justify-between py-2.5">
              <span className="text-[var(--text-secondary)]">Open Global Search</span>
              <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2 py-0.5 font-mono-num text-[11px] text-[var(--text-primary)]">
                Ctrl / Cmd + K
              </kbd>
            </li>
            <li className="flex items-center justify-between py-2.5">
              <span className="text-[var(--text-secondary)]">Navigate Search Results</span>
              <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2 py-0.5 font-mono-num text-[11px] text-[var(--text-primary)]">
                ↑ / ↓ Arrows
              </kbd>
            </li>
            <li className="flex items-center justify-between py-2.5">
              <span className="text-[var(--text-secondary)]">Open Selected Result</span>
              <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2 py-0.5 font-mono-num text-[11px] text-[var(--text-primary)]">
                Enter
              </kbd>
            </li>
            <li className="flex items-center justify-between py-2.5">
              <span className="text-[var(--text-secondary)]">Close Modal / Palette</span>
              <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2 py-0.5 font-mono-num text-[11px] text-[var(--text-primary)]">
                Esc
              </kbd>
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] flex flex-col justify-between">
          <div>
            <BrandMark />
            <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              Your personal workspace for getting things done. Designed for calm, private, browser-local planning across trips, events, projects, studies, moves, and daily routines.
            </p>
          </div>
          <p className="mt-4 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-muted)]">
            Local-first storage · Runtime: {platform.target} ({platform.os}) · Offline-ready data
          </p>
        </section>
      </div>
    </div>
  );
}
