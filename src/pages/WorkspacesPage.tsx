import { useMemo, useState } from 'react';
import { Archive, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { WorkspaceIcon, WORKSPACE_COLOR_MAP } from '../components/WorkspaceIcon';
import { useApp } from '../context/AppContext';
import { WORKSPACE_TEMPLATES, getTemplateById } from '../data/templates';
import type { WorkspaceTemplateId } from '../types/readyroom';
import {
  calculateWorkspaceStats,
  formatDisplayDate,
  formatRelativeTime,
} from '../utils/calculations';

export function WorkspacesPage() {
  const {
    dataset,
    preferences,
    openWorkspace,
    openCreateWizard,
    openEditWorkspace,
    toggleArchiveWorkspace,
    deleteWorkspace,
    requestConfirm,
  } = useApp();

  const [search, setSearch] = useState('');
  const [templateFilter, setTemplateFilter] = useState<'all' | WorkspaceTemplateId>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'name' | 'progress'>('updated');

  const activeWorkspaces = useMemo(() => {
    const filtered = dataset.workspaces.filter((ws) => {
      if (ws.archived) return false;
      if (templateFilter !== 'all' && ws.templateId !== templateFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          ws.name.toLowerCase().includes(q) ||
          ws.description.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'progress') {
        const sa = calculateWorkspaceStats(
          a,
          dataset.tasks,
          dataset.checklists,
          dataset.expenses,
          dataset.timeline
        );
        const sb = calculateWorkspaceStats(
          b,
          dataset.tasks,
          dataset.checklists,
          dataset.expenses,
          dataset.timeline
        );
        return sb.progressPercent - sa.progressPercent;
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [dataset, templateFilter, search, sortBy]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
            My Workspaces
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Dedicated rooms for every trip, event, study plan, and project.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateWizard()}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus size={16} />
          New Workspace
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter workspaces..."
            aria-label="Filter workspaces"
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <select
            value={templateFilter}
            onChange={(e) => setTemplateFilter(e.target.value as 'all' | WorkspaceTemplateId)}
            aria-label="Filter by template"
            className="w-full sm:w-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="all">All Types</option>
            {WORKSPACE_TEMPLATES.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.name}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'updated' | 'name' | 'progress')}
            aria-label="Sort workspaces"
            className="w-full sm:w-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="updated">Sort: Recently Updated</option>
            <option value="progress">Sort: Progress</option>
            <option value="name">Sort: Name</option>
          </select>
        </div>
      </div>

      {activeWorkspaces.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] py-14 px-4 text-center shadow-[var(--shadow-card)]">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            No matching workspaces
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Create a new workspace or clear your filters to see all active rooms.
          </p>
          <button
            type="button"
            onClick={() => openCreateWizard()}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)]"
          >
            <Plus size={14} />
            Create Workspace
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {activeWorkspaces.map((ws) => {
            const tpl = getTemplateById(ws.templateId);
            const stats = calculateWorkspaceStats(
              ws,
              dataset.tasks,
              dataset.checklists,
              dataset.expenses,
              dataset.timeline
            );
            const barClass =
              WORKSPACE_COLOR_MAP[ws.accentColor]?.bar ?? 'bg-[var(--accent)]';

            return (
              <article
                key={ws.id}
                className="flex h-full flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] hover:border-[var(--border-strong)] transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openWorkspace(ws.id, 'overview')}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left group"
                    >
                      <WorkspaceIcon icon={ws.icon} color={ws.accentColor} />
                      <div className="min-w-0">
                        <h2 className="truncate font-display text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                          {ws.name}
                        </h2>
                        <p className="text-xs text-[var(--text-muted)]">
                          {tpl.name} · {formatRelativeTime(ws.updatedAt)}
                        </p>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditWorkspace(ws)}
                        aria-label={`Edit "${ws.name}"`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleArchiveWorkspace(ws.id)}
                        aria-label={`Archive "${ws.name}"`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
                      >
                        <Archive size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          requestConfirm({
                            title: `Delete "${ws.name}"?`,
                            message:
                              'This permanently removes the workspace and all tasks, checklist items, timeline entries, expenses, and notes inside it.',
                            confirmLabel: 'Delete Workspace',
                            destructive: true,
                            onConfirm: () => deleteWorkspace(ws.id),
                          })
                        }
                        aria-label={`Delete "${ws.name}"`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {ws.description && (
                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {ws.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-3.5 border-t border-[var(--border-hairline)]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-num text-[var(--text-secondary)]">
                      {stats.completedTasks}/{stats.totalTasks} tasks ·{' '}
                      {stats.completedChecklist}/{stats.totalChecklist} items
                    </span>
                    <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                      {stats.progressPercent}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barClass}`}
                      style={{ width: `${stats.progressPercent}%` }}
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="font-mono-num text-[var(--text-muted)]">
                      {ws.deadline
                        ? `Due ${formatDisplayDate(ws.deadline, preferences.dateFormat)}`
                        : 'No deadline'}
                    </span>
                    <button
                      type="button"
                      onClick={() => openWorkspace(ws.id, 'overview')}
                      className="font-medium text-[var(--accent)] hover:underline"
                    >
                      Open Workspace
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
