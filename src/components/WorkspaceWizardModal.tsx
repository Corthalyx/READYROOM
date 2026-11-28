import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { WORKSPACE_TEMPLATES, getTemplateById } from '../data/templates';
import type {
  AccentColorId,
  WorkspaceIconId,
  WorkspaceModuleId,
  WorkspaceTemplateId,
} from '../types/readyroom';
import {
  WORKSPACE_COLOR_MAP,
  WORKSPACE_ICON_OPTIONS,
  WorkspaceIcon,
} from './WorkspaceIcon';

const ALL_MODULES: Array<{ id: WorkspaceModuleId; label: string; required?: boolean }> = [
  { id: 'overview', label: 'Overview', required: true },
  { id: 'tasks', label: 'Tasks' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'checklist', label: 'Checklist' },
  { id: 'budget', label: 'Budget' },
  { id: 'notes', label: 'Notes' },
];

export function WorkspaceWizardModal() {
  const {
    wizardOpen,
    wizardInitialTemplate,
    editingWorkspace,
    closeWizard,
    createWorkspace,
    updateWorkspace,
  } = useApp();

  const isEditMode = Boolean(editingWorkspace);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [templateId, setTemplateId] = useState<WorkspaceTemplateId>('project');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState<WorkspaceIconId>('folder');
  const [accentColor, setAccentColor] = useState<AccentColorId>('violet');
  const [startDate, setStartDate] = useState('');
  const [deadline, setDeadline] = useState('');
  const [budgetInput, setBudgetInput] = useState('');
  const [enabledModules, setEnabledModules] = useState<WorkspaceModuleId[]>([
    'overview',
    'tasks',
    'timeline',
    'checklist',
    'budget',
    'notes',
  ]);
  const [includeStarterItems, setIncludeStarterItems] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!wizardOpen) return;
    setError('');
    setSubmitting(false);

    if (editingWorkspace) {
      setStep(2);
      setTemplateId(editingWorkspace.templateId);
      setName(editingWorkspace.name);
      setDescription(editingWorkspace.description);
      setIcon(editingWorkspace.icon);
      setAccentColor(editingWorkspace.accentColor);
      setStartDate(editingWorkspace.startDate ?? '');
      setDeadline(editingWorkspace.deadline ?? '');
      setBudgetInput(
        typeof editingWorkspace.budgetTotal === 'number'
          ? String(editingWorkspace.budgetTotal)
          : ''
      );
      setEnabledModules(editingWorkspace.enabledModules);
      setIncludeStarterItems(false);
    } else if (wizardInitialTemplate) {
      const tpl = getTemplateById(wizardInitialTemplate);
      setStep(2);
      setTemplateId(tpl.id);
      setName('');
      setDescription('');
      setIcon(tpl.defaultIcon);
      setAccentColor(tpl.defaultColor);
      setStartDate('');
      setDeadline('');
      setBudgetInput('');
      setEnabledModules(tpl.defaultModules);
      setIncludeStarterItems(false);
    } else {
      const tpl = getTemplateById('trip');
      setStep(1);
      setTemplateId(tpl.id);
      setName('');
      setDescription('');
      setIcon(tpl.defaultIcon);
      setAccentColor(tpl.defaultColor);
      setStartDate('');
      setDeadline('');
      setBudgetInput('');
      setEnabledModules(tpl.defaultModules);
      setIncludeStarterItems(false);
    }
  }, [wizardOpen, wizardInitialTemplate, editingWorkspace]);

  useEffect(() => {
    if (!wizardOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeWizard();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wizardOpen, closeWizard]);

  const handleSelectTemplate = (id: WorkspaceTemplateId) => {
    const tpl = getTemplateById(id);
    setTemplateId(id);
    setIcon(tpl.defaultIcon);
    setAccentColor(tpl.defaultColor);
    setEnabledModules(tpl.defaultModules);
    setIncludeStarterItems(false);
    setError('');
  };

  const toggleModule = (modId: WorkspaceModuleId) => {
    if (modId === 'overview') return;
    setEnabledModules((prev) =>
      prev.includes(modId) ? prev.filter((m) => m !== modId) : [...prev, modId]
    );
  };

  const validateStep2 = (): boolean => {
    if (!name.trim()) {
      setError('Please enter a workspace name.');
      return false;
    }
    if (startDate && deadline && deadline < startDate) {
      setError('Deadline cannot be earlier than the start date.');
      return false;
    }
    if (budgetInput.trim() && (Number.isNaN(Number(budgetInput)) || Number(budgetInput) < 0)) {
      setError('Budget must be a valid positive number.');
      return false;
    }
    setError('');
    return true;
  };

  const handleSubmit = async () => {
    if (!validateStep2() || submitting) return;
    setSubmitting(true);
    const parsedBudget = budgetInput.trim() ? Number(budgetInput) : undefined;

    try {
      if (editingWorkspace) {
        await updateWorkspace(editingWorkspace.id, {
          name: name.trim(),
          description: description.trim(),
          icon,
          accentColor,
          startDate: startDate || undefined,
          deadline: deadline || undefined,
          budgetTotal: parsedBudget && parsedBudget > 0 ? parsedBudget : undefined,
          enabledModules: enabledModules.includes('overview')
            ? enabledModules
            : ['overview', ...enabledModules],
        });
        closeWizard();
      } else {
        await createWorkspace({
          name: name.trim(),
          description: description.trim(),
          templateId,
          icon,
          accentColor,
          startDate: startDate || undefined,
          deadline: deadline || undefined,
          budgetTotal: parsedBudget,
          enabledModules,
          includeStarterItems,
        });
        closeWizard();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const selectedTemplate = getTemplateById(templateId);

  return (
    <AnimatePresence>
      {wizardOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wizard-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={closeWizard}
            className="fixed inset-0 bg-black/65"
          />

          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl sm:h-auto sm:max-h-[86vh] sm:max-w-2xl sm:rounded-xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
              <div>
                <h2
                  id="wizard-modal-title"
                  className="font-display text-lg font-semibold text-[var(--text-primary)]"
                >
                  {isEditMode ? 'Edit Workspace' : 'Create Workspace'}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  {isEditMode
                    ? 'Update workspace details, schedule, and active modules'
                    : `Step ${step} of 3 · ${
                        step === 1
                          ? 'Choose a workspace type'
                          : step === 2
                          ? 'Configure workspace'
                          : 'Review and launch'
                      }`}
                </p>
              </div>
              <button
                type="button"
                onClick={closeWizard}
                aria-label="Close workspace modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Step Indicator (Create Mode) */}
            {!isEditMode && (
              <div className="grid grid-cols-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] text-xs font-medium">
                {[
                  { num: 1, label: '1. Template' },
                  { num: 2, label: '2. Configure' },
                  { num: 3, label: '3. Review' },
                ].map((s) => (
                  <div
                    key={s.num}
                    className={`flex items-center justify-center py-2.5 border-b-2 transition-colors ${
                      step === s.num
                        ? 'border-[var(--accent)] text-[var(--text-primary)]'
                        : step > s.num
                        ? 'border-transparent text-[var(--accent)]'
                        : 'border-transparent text-[var(--text-muted)]'
                    }`}
                  >
                    {s.label}
                  </div>
                ))}
              </div>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {step === 1 && !isEditMode && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {WORKSPACE_TEMPLATES.map((tpl) => {
                    const active = templateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleSelectTemplate(tpl.id)}
                        className={`flex items-start gap-3.5 rounded-xl border p-4 text-left transition-colors duration-100 ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <WorkspaceIcon icon={tpl.defaultIcon} color={tpl.defaultColor} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-semibold text-[var(--text-primary)]">
                              {tpl.name}
                            </span>
                            {active && <Check size={15} className="shrink-0 text-[var(--accent)]" />}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {tpl.shortTagline}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  {error && (
                    <div
                      role="alert"
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-400"
                    >
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="ws-name"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        Workspace Name *
                      </label>
                      <input
                        id="ws-name"
                        type="text"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (error) setError('');
                        }}
                        placeholder={`e.g., ${
                          templateId === 'trip'
                            ? 'Lisbon Spring Escape'
                            : templateId === 'event'
                            ? 'Summer Garden Dinner'
                            : templateId === 'study'
                            ? 'Linear Algebra Finals'
                            : templateId === 'moving'
                            ? 'Maple Street Apartment Move'
                            : templateId === 'daily'
                            ? 'Daily Focus Room'
                            : 'Q1 Product Build'
                        }`}
                        className="mt-1.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="ws-desc"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        Description
                      </label>
                      <textarea
                        id="ws-desc"
                        rows={2}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="What are you planning or organizing here?"
                        className="mt-1.5 w-full resize-none rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="ws-start"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        Start Date
                      </label>
                      <input
                        id="ws-start"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="ws-deadline"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        Deadline (optional)
                      </label>
                      <input
                        id="ws-deadline"
                        type="date"
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="ws-budget"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        Target Budget (optional)
                      </label>
                      <input
                        id="ws-budget"
                        type="number"
                        min="0"
                        step="any"
                        value={budgetInput}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBudgetInput(val);
                          const num = Number(val);
                          if (val.trim() && !Number.isNaN(num) && num > 0 && !enabledModules.includes('budget')) {
                            setEnabledModules((prev) => [...prev, 'budget']);
                          }
                        }}
                        placeholder="e.g., 1500"
                        className="mt-1.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-sm font-mono-num text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Icon & Accent Picker */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <span className="block text-xs font-medium text-[var(--text-secondary)]">
                        Workspace Icon
                      </span>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {WORKSPACE_ICON_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setIcon(opt.id)}
                            aria-label={`Select ${opt.label} icon`}
                            className={`rounded-lg p-1 border transition-colors ${
                              icon === opt.id
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                                : 'border-transparent hover:bg-[var(--bg-surface-subtle)]'
                            }`}
                          >
                            <WorkspaceIcon icon={opt.id} color={accentColor} size="sm" />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-medium text-[var(--text-secondary)]">
                        Color Accent
                      </span>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {(Object.keys(WORKSPACE_COLOR_MAP) as AccentColorId[]).map((col) => (
                          <button
                            key={col}
                            type="button"
                            onClick={() => setAccentColor(col)}
                            className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                              accentColor === col
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                                : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]'
                            }`}
                          >
                            <span
                              className={`h-2.5 w-2.5 rounded-full ${WORKSPACE_COLOR_MAP[col].bar}`}
                            />
                            <span>{WORKSPACE_COLOR_MAP[col].label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Modules */}
                  <div>
                    <span className="block text-xs font-medium text-[var(--text-secondary)]">
                      Enabled Modules
                    </span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {ALL_MODULES.map((mod) => {
                        const active = enabledModules.includes(mod.id);
                        return (
                          <button
                            key={mod.id}
                            type="button"
                            disabled={mod.required}
                            onClick={() => toggleModule(mod.id)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                              active
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                                : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            } ${mod.required ? 'opacity-75 cursor-default' : ''}`}
                          >
                            {selectedTemplate.moduleLabels[mod.id] || mod.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {!isEditMode && selectedTemplate.id !== 'custom' && (
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5">
                      <input
                        type="checkbox"
                        checked={includeStarterItems}
                        onChange={(e) => setIncludeStarterItems(e.target.checked)}
                        className="h-4 w-4 rounded accent-[var(--accent)]"
                      />
                      <span className="text-xs text-[var(--text-secondary)]">
                        Populate with recommended starter tasks, checklist groups, and template notes
                      </span>
                    </label>
                  )}
                </div>
              )}

              {step === 3 && !isEditMode && (
                <div className="space-y-5">
                  <div className="flex items-start gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-5">
                    <WorkspaceIcon icon={icon} color={accentColor} size="lg" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-[var(--text-muted)]">
                        {selectedTemplate.name} · {selectedTemplate.category}
                      </p>
                      <h3 className="mt-0.5 font-display text-lg font-semibold text-[var(--text-primary)]">
                        {name.trim()}
                      </h3>
                      {description.trim() && (
                        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                          {description.trim()}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border border-[var(--border-hairline)] p-3.5">
                      <p className="text-xs text-[var(--text-muted)]">Timeline</p>
                      <p className="mt-1 font-mono-num text-sm font-medium text-[var(--text-primary)]">
                        {startDate || 'Flexible'} {deadline ? `→ ${deadline}` : ''}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[var(--border-hairline)] p-3.5">
                      <p className="text-xs text-[var(--text-muted)]">Budget Target</p>
                      <p className="mt-1 font-mono-num text-sm font-medium text-[var(--text-primary)]">
                        {budgetInput.trim() ? Number(budgetInput).toLocaleString() : 'Not set'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[var(--border-hairline)] p-3.5">
                      <p className="text-xs text-[var(--text-muted)]">Starter Items</p>
                      <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                        {includeStarterItems ? 'Included' : 'Blank slate'}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      Active Workspace Modules
                    </p>
                    <p className="mt-1.5 text-sm text-[var(--text-primary)]">
                      {enabledModules
                        .map((m) => selectedTemplate.moduleLabels[m] || m)
                        .join(' · ')}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-5 py-3.5">
              {!isEditMode && step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3.5 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors"
                >
                  <ArrowLeft size={15} />
                  Back
                </button>
              ) : (
                <button
                  type="button"
                  onClick={closeWizard}
                  className="min-h-[40px] rounded-lg border border-[var(--border-hairline)] px-3.5 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors"
                >
                  Cancel
                </button>
              )}

              {isEditMode ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmit}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 transition-colors"
                >
                  Save Changes
                </button>
              ) : step === 1 ? (
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors"
                >
                  Continue
                  <ArrowRight size={15} />
                </button>
              ) : step === 2 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (validateStep2()) setStep(3);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors"
                >
                  Review
                  <ArrowRight size={15} />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmit}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 transition-colors"
                >
                  <Check size={15} />
                  Create Workspace
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
