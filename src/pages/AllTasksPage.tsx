import { useMemo, useState } from 'react';
import { Check, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { TaskPriority } from '../types/readyroom';
import { PRIORITY_ORDER, formatDisplayDate } from '../utils/calculations';

const PRIORITY_TEXT: Record<TaskPriority, string> = {
  urgent: 'text-rose-500 font-semibold',
  high: 'text-amber-500 font-medium',
  medium: 'text-[var(--accent)] font-medium',
  low: 'text-[var(--text-muted)]',
};

export function AllTasksPage({ onQuickAddTask }: { onQuickAddTask: () => void }) {
  const {
    dataset,
    preferences,
    toggleTaskComplete,
    deleteTask,
    openWorkspace,
  } = useApp();

  const [search, setSearch] = useState('');
  const [workspaceFilter, setWorkspaceFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'done'>('open');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [sortBy, setSortBy] = useState<'priority' | 'dueDate' | 'recent'>('priority');

  const activeWorkspaces = useMemo(
    () => dataset.workspaces.filter((w) => !w.archived),
    [dataset.workspaces]
  );

  const wsMap = useMemo(
    () => new Map(activeWorkspaces.map((w) => [w.id, w])),
    [activeWorkspaces]
  );

  const filtered = useMemo(() => {
    return dataset.tasks
      .filter((t) => {
        if (!wsMap.has(t.workspaceId)) return false;
        if (workspaceFilter !== 'all' && t.workspaceId !== workspaceFilter) return false;
        if (statusFilter === 'open' && t.completed) return false;
        if (statusFilter === 'done' && !t.completed) return false;
        if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            t.title.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q) ||
            (wsMap.get(t.workspaceId)?.name.toLowerCase().includes(q) ?? false)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (sortBy === 'priority') return PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority];
        if (sortBy === 'dueDate') {
          if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
          if (a.dueDate) return -1;
          if (b.dueDate) return 1;
        }
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [dataset.tasks, wsMap, workspaceFilter, statusFilter, priorityFilter, search, sortBy]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
            All Tasks
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Every task across your active workspaces in one prioritized view.
          </p>
        </div>

        <button
          type="button"
          onClick={onQuickAddTask}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus size={16} />
          Add Task
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-xs">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks or workspaces..."
            aria-label="Search all tasks"
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="grid grid-cols-3 sm:flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-0.5 text-xs">
            {(['open', 'all', 'done'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-2.5 py-1.5 font-medium transition-colors ${
                  statusFilter === st
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {st === 'open' ? 'Open' : st === 'all' ? 'All' : 'Completed'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <select
              value={workspaceFilter}
              onChange={(e) => setWorkspaceFilter(e.target.value)}
              aria-label="Filter by workspace"
              className="col-span-2 sm:col-span-1 w-full sm:w-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="all">All Workspaces</option>
              {activeWorkspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
              aria-label="Filter by priority"
              className="w-full sm:w-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'priority' | 'dueDate' | 'recent')}
              aria-label="Sort all tasks"
              className="w-full sm:w-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="priority">Sort: Priority</option>
              <option value="dueDate">Sort: Due Date</option>
              <option value="recent">Sort: Updated</option>
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-14 px-4 text-center shadow-[var(--shadow-card)]">
          <p className="text-sm font-medium text-[var(--text-primary)]">No tasks found</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Adjust your filters or add a new task to any workspace.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
          <ul className="divide-y divide-[var(--border-hairline)]">
            {filtered.map((task) => {
              const ws = wsMap.get(task.workspaceId);
              return (
                <li
                  key={task.id}
                  className="flex items-start justify-between gap-3 px-4 py-3.5 hover:bg-[var(--bg-surface-elevated)] transition-colors"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggleTaskComplete(task.id)}
                      aria-label={
                        task.completed
                          ? `Mark "${task.title}" incomplete`
                          : `Mark "${task.title}" complete`
                      }
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        task.completed
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'border-[var(--border-strong)] hover:border-[var(--accent)]'
                      }`}
                    >
                      {task.completed && <Check size={13} strokeWidth={2.5} />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium ${
                          task.completed
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                        {ws && (
                          <button
                            type="button"
                            onClick={() => openWorkspace(ws.id, 'tasks')}
                            className="font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] hover:underline"
                          >
                            {ws.name}
                          </button>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className={PRIORITY_TEXT[task.priority]}>
                          {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{task.category}</span>
                        {task.dueDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num">
                              Due {formatDisplayDate(task.dueDate, preferences.dateFormat)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteTask(task.id)}
                    aria-label={`Delete "${task.title}"`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
