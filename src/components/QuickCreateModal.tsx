import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTemplateById } from '../data/templates';
import type { TaskPriority } from '../types/readyroom';

interface QuickCreateModalProps {
  open: boolean;
  mode: 'task' | 'checklist';
  onClose: () => void;
}

export function QuickCreateModal({ open, mode, onClose }: QuickCreateModalProps) {
  const {
    dataset,
    createTask,
    createChecklistItem,
    addToast,
    openCreateWizard,
  } = useApp();

  const activeWorkspaces = dataset.workspaces.filter((w) => !w.archived);
  const [workspaceId, setWorkspaceId] = useState('');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [groupOrCategory, setGroupOrCategory] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const firstWs = activeWorkspaces[0];
    setWorkspaceId(firstWs?.id ?? '');
    setTitle('');
    setPriority('medium');
    setDueDate('');
    setError('');
    if (firstWs) {
      const tpl = getTemplateById(firstWs.templateId);
      setGroupOrCategory(
        mode === 'task'
          ? tpl.defaultTaskCategories[0] ?? 'General'
          : tpl.defaultChecklistGroups[0] ?? 'General'
      );
    }
  }, [open, mode]);

  const handleWorkspaceChange = (nextId: string) => {
    setWorkspaceId(nextId);
    const ws = activeWorkspaces.find((w) => w.id === nextId);
    if (ws) {
      const tpl = getTemplateById(ws.templateId);
      setGroupOrCategory(
        mode === 'task'
          ? tpl.defaultTaskCategories[0] ?? 'General'
          : tpl.defaultChecklistGroups[0] ?? 'General'
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId) {
      setError('Please select a workspace first.');
      return;
    }
    if (!title.trim()) {
      setError(mode === 'task' ? 'Please enter a task title.' : 'Please enter a checklist item.');
      return;
    }

    if (mode === 'task') {
      await createTask(workspaceId, {
        title: title.trim(),
        priority,
        dueDate: dueDate || undefined,
        category: groupOrCategory || 'General',
      });
      addToast('Task added');
    } else {
      await createChecklistItem(workspaceId, title.trim(), groupOrCategory || 'General');
      addToast('Checklist item added');
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-create-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65"
          />
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full rounded-t-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl sm:max-w-md sm:rounded-xl"
          >
            <div className="flex items-center justify-between">
              <h3
                id="quick-create-title"
                className="font-display text-base font-semibold text-[var(--text-primary)]"
              >
                {mode === 'task' ? 'Quick Add Task' : 'Quick Add Checklist Item'}
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close quick create dialog"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
              >
                <X size={16} />
              </button>
            </div>

            {activeWorkspaces.length === 0 ? (
              <div className="mt-5 text-center py-4">
                <p className="text-sm text-[var(--text-secondary)]">
                  Create a workspace first before adding tasks or checklist items.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openCreateWizard();
                  }}
                  className="mt-4 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                >
                  Create Workspace
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                {error && (
                  <p role="alert" className="text-xs font-medium text-rose-500">
                    {error}
                  </p>
                )}

                <div>
                  <label
                    htmlFor="qc-workspace"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Workspace
                  </label>
                  <select
                    id="qc-workspace"
                    value={workspaceId}
                    onChange={(e) => handleWorkspaceChange(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    {activeWorkspaces.map((ws) => (
                      <option key={ws.id} value={ws.id}>
                        {ws.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="qc-title"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {mode === 'task' ? 'Task Title' : 'Item Title'}
                  </label>
                  <input
                    id="qc-title"
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder={
                      mode === 'task' ? 'e.g., Book train tickets' : 'e.g., Power adapter'
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="qc-group"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {mode === 'task' ? 'Category' : 'Group'}
                    </label>
                    <input
                      id="qc-group"
                      type="text"
                      value={groupOrCategory}
                      onChange={(e) => setGroupOrCategory(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>

                  {mode === 'task' && (
                    <div>
                      <label
                        htmlFor="qc-priority"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        Priority
                      </label>
                      <select
                        id="qc-priority"
                        value={priority}
                        onChange={(e) => setPriority(e.target.value as TaskPriority)}
                        className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>
                  )}
                </div>

                {mode === 'task' && (
                  <div>
                    <label
                      htmlFor="qc-due"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Due Date (optional)
                    </label>
                    <input
                      id="qc-due"
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[40px] rounded-lg border border-[var(--border-hairline)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[40px] rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                  >
                    {mode === 'task' ? 'Add Task' : 'Add Item'}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
