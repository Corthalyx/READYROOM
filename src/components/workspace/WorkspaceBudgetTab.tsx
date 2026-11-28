import { useMemo, useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTemplateById } from '../../data/templates';
import type { ExpenseItem, Workspace } from '../../types/readyroom';
import {
  calculateWorkspaceStats,
  formatCurrency,
  formatDisplayDate,
  getTodayISO,
} from '../../utils/calculations';

export function WorkspaceBudgetTab({ workspace }: { workspace: Workspace }) {
  const {
    dataset,
    preferences,
    updateWorkspace,
    createExpense,
    updateExpense,
    deleteExpense,
    addToast,
  } = useApp();

  const tpl = getTemplateById(workspace.templateId);
  const expenses = useMemo(
    () =>
      dataset.expenses
        .filter((e) => e.workspaceId === workspace.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [dataset.expenses, workspace.id]
  );

  const stats = calculateWorkspaceStats(
    workspace,
    dataset.tasks,
    dataset.checklists,
    dataset.expenses,
    dataset.timeline
  );

  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(
    workspace.budgetTotal ? String(workspace.budgetTotal) : ''
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(tpl.defaultExpenseCategories[0] ?? 'General');
  const [date, setDate] = useState(getTodayISO());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const saveBudgetTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(budgetDraft);
    if (budgetDraft.trim() && (Number.isNaN(num) || num < 0)) return;
    await updateWorkspace(workspace.id, {
      budgetTotal: budgetDraft.trim() && num > 0 ? num : undefined,
    });
    setEditingBudget(false);
  };

  const openNewExpense = () => {
    setEditingExpense(null);
    setTitle('');
    setAmount('');
    setCategory(tpl.defaultExpenseCategories[0] ?? 'General');
    setDate(getTodayISO());
    setNotes('');
    setError('');
    setFormOpen(true);
  };

  const openEditExpense = (item: ExpenseItem) => {
    setEditingExpense(item);
    setTitle(item.title);
    setAmount(String(item.amount));
    setCategory(item.category);
    setDate(item.date);
    setNotes(item.notes ?? '');
    setError('');
    setFormOpen(true);
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Expense description is required.');
      return;
    }
    const parsedAmount = Number(amount);
    if (!amount.trim() || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }

    if (editingExpense) {
      await updateExpense(editingExpense.id, {
        title: title.trim(),
        amount: parsedAmount,
        category: category.trim() || 'General',
        date: date || getTodayISO(),
        notes: notes.trim() || undefined,
      });
      addToast('Expense updated');
    } else {
      await createExpense(workspace.id, {
        title: title.trim(),
        amount: parsedAmount,
        category: category.trim() || 'General',
        date: date || getTodayISO(),
        notes: notes.trim() || undefined,
      });
      addToast('Expense logged');
    }
    setFormOpen(false);
  };

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const exp of expenses) {
      map.set(exp.category, (map.get(exp.category) ?? 0) + exp.amount);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  const overBudget = stats.budgetRemaining !== null && stats.budgetRemaining < 0;
  const barWidth =
    stats.budgetPercent === null ? 0 : Math.min(100, Math.max(0, stats.budgetPercent));

  return (
    <div className="space-y-5">
      {/* Budget Summary */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 flex-1">
            <div>
              <p className="text-xs text-[var(--text-muted)]">Total Budget</p>
              {editingBudget ? (
                <form onSubmit={saveBudgetTarget} className="mt-1 flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={budgetDraft}
                    onChange={(e) => setBudgetDraft(e.target.value)}
                    aria-label="Total budget amount"
                    className="w-32 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2.5 py-1.5 font-mono-num text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-md bg-[var(--accent)] px-2.5 py-1.5 text-xs font-medium text-[var(--accent-fg)]"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingBudget(false)}
                    className="text-xs text-[var(--text-muted)]"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
                    {workspace.budgetTotal
                      ? formatCurrency(workspace.budgetTotal, preferences.currency)
                      : 'Not set'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setBudgetDraft(workspace.budgetTotal ? String(workspace.budgetTotal) : '');
                      setEditingBudget(true);
                    }}
                    className="text-xs font-medium text-[var(--accent)] hover:underline"
                  >
                    {workspace.budgetTotal ? 'Edit' : 'Set budget'}
                  </button>
                </div>
              )}
            </div>

            <div>
              <p className="text-xs text-[var(--text-muted)]">Total Spent</p>
              <p className="mt-1 font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
                {formatCurrency(stats.totalSpent, preferences.currency)}
              </p>
            </div>

            <div>
              <p className="text-xs text-[var(--text-muted)]">Remaining</p>
              <p
                className={`mt-1 font-mono-num text-2xl font-semibold ${
                  overBudget ? 'text-rose-500' : 'text-emerald-500'
                }`}
              >
                {stats.budgetRemaining !== null
                  ? formatCurrency(stats.budgetRemaining, preferences.currency)
                  : '—'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openNewExpense}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus size={15} />
            Log Expense
          </button>
        </div>

        {stats.budgetPercent !== null && (
          <div>
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-1.5">
              <span>Budget utilization</span>
              <span className={`font-mono-num ${overBudget ? 'text-rose-500 font-medium' : ''}`}>
                {stats.budgetPercent}% used
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  overBudget ? 'bg-rose-500' : 'bg-[var(--accent)]'
                }`}
                style={{ width: `${barWidth}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Expense Form */}
      {formOpen && (
        <form
          onSubmit={handleSaveExpense}
          className="rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              {editingExpense ? 'Edit Expense' : 'New Expense'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close expense form"
              className="rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X size={15} />
            </button>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-500">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="exp-title" className="block text-xs text-[var(--text-secondary)]">
                Item / Description *
              </label>
              <input
                id="exp-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g., Hotel booking deposit"
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="exp-amount" className="block text-xs text-[var(--text-secondary)]">
                Amount ({preferences.currency}) *
              </label>
              <input
                id="exp-amount"
                type="number"
                min="0"
                step="any"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (error) setError('');
                }}
                placeholder="0.00"
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 font-mono-num text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="exp-category" className="block text-xs text-[var(--text-secondary)]">
                Category
              </label>
              <input
                id="exp-category"
                list="exp-categories-list"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
              <datalist id="exp-categories-list">
                {tpl.defaultExpenseCategories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="exp-date" className="block text-xs text-[var(--text-secondary)]">
                Date
              </label>
              <input
                id="exp-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="exp-notes" className="block text-xs text-[var(--text-secondary)]">
                Notes (optional)
              </label>
              <input
                id="exp-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Receipt ref or split details"
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              {editingExpense ? 'Save Expense' : 'Add Expense'}
            </button>
          </div>
        </form>
      )}

      {/* Breakdown & Expense Table */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden shadow-[var(--shadow-card)] lg:col-span-8">
          <div className="border-b border-[var(--border-hairline)] px-4 py-3">
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Expenses ({expenses.length})
            </h3>
          </div>
          {expenses.length === 0 ? (
            <div className="py-10 text-center px-4">
              <p className="text-sm text-[var(--text-secondary)]">No expenses logged yet.</p>
              <button
                type="button"
                onClick={openNewExpense}
                className="mt-3 text-xs font-medium text-[var(--accent)] hover:underline"
              >
                Log your first expense
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {expenses.map((exp) => (
                <li
                  key={exp.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--bg-surface-elevated)] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {exp.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      {exp.category} ·{' '}
                      <span className="font-mono-num">
                        {formatDisplayDate(exp.date, preferences.dateFormat)}
                      </span>
                      {exp.notes ? ` · ${exp.notes}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono-num text-sm font-semibold text-[var(--text-primary)]">
                      {formatCurrency(exp.amount, preferences.currency)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditExpense(exp)}
                        aria-label={`Edit "${exp.title}"`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteExpense(exp.id)}
                        aria-label={`Delete "${exp.title}"`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] lg:col-span-4">
          <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
            By Category
          </h3>
          {byCategory.length === 0 ? (
            <p className="mt-4 text-xs text-[var(--text-muted)]">
              Category totals appear once expenses are added.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {byCategory.map(([cat, total]) => {
                const share =
                  stats.totalSpent > 0 ? Math.round((total / stats.totalSpent) * 100) : 0;
                return (
                  <li key={cat}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-secondary)]">{cat}</span>
                      <span className="font-mono-num font-medium text-[var(--text-primary)]">
                        {formatCurrency(total, preferences.currency)} ({share}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent)]"
                        style={{ width: `${share}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
