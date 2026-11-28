import { ArrowRight, Calendar, CheckSquare, ListChecks, Wallet } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTemplateById } from '../../data/templates';
import type { Workspace, WorkspaceModuleId } from '../../types/readyroom';
import {
  calculateWorkspaceStats,
  formatCurrency,
  formatDisplayDate,
  formatRelativeTime,
  getUpcomingItems,
} from '../../utils/calculations';

interface Props {
  workspace: Workspace;
  onSelectTab: (tab: WorkspaceModuleId) => void;
}

export function WorkspaceOverviewTab({ workspace, onSelectTab }: Props) {
  const { dataset, preferences } = useApp();
  const tpl = getTemplateById(workspace.templateId);
  const stats = calculateWorkspaceStats(
    workspace,
    dataset.tasks,
    dataset.checklists,
    dataset.expenses,
    dataset.timeline
  );

  const upcoming = getUpcomingItems(
    [workspace],
    dataset.tasks,
    dataset.timeline
  ).slice(0, 5);

  const recentActivity = dataset.activities
    .filter((a) => a.workspaceId === workspace.id)
    .slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Metric Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="flex h-full min-h-[108px] flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
          <p className="truncate text-xs text-[var(--text-muted)]">Overall Progress</p>
          <p className="mt-1.5 font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
            {stats.progressPercent}%
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${stats.progressPercent}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelectTab('tasks')}
          className="flex h-full min-h-[108px] flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-left shadow-[var(--shadow-card)] hover:border-[var(--border-strong)] transition-colors"
        >
          <div className="flex w-full items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
            <span className="truncate">{tpl.moduleLabels.tasks}</span>
            <CheckSquare size={14} className="shrink-0" />
          </div>
          <p className="mt-1.5 font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
            {stats.completedTasks}/{stats.totalTasks}
          </p>
          <p className="mt-1 truncate text-xs text-[var(--text-muted)]">Completed</p>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('checklist')}
          className="flex h-full min-h-[108px] flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-left shadow-[var(--shadow-card)] hover:border-[var(--border-strong)] transition-colors"
        >
          <div className="flex w-full items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
            <span className="truncate">{tpl.moduleLabels.checklist}</span>
            <ListChecks size={14} className="shrink-0" />
          </div>
          <p className="mt-1.5 font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
            {stats.completedChecklist}/{stats.totalChecklist}
          </p>
          <p className="mt-1 truncate text-xs text-[var(--text-muted)]">Checked off</p>
        </button>

        <button
          type="button"
          onClick={() =>
            onSelectTab(
              workspace.enabledModules.includes('budget') ? 'budget' : 'timeline'
            )
          }
          className="flex h-full min-h-[108px] flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-left shadow-[var(--shadow-card)] hover:border-[var(--border-strong)] transition-colors"
        >
          {workspace.enabledModules.includes('budget') ? (
            <>
              <div className="flex w-full items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                <span className="truncate">{tpl.moduleLabels.budget}</span>
                <Wallet size={14} className="shrink-0" />
              </div>
              <p className="mt-1.5 font-mono-num text-2xl font-semibold text-[var(--text-primary)] truncate">
                {formatCurrency(stats.totalSpent, preferences.currency)}
              </p>
              <p className="mt-1 truncate text-xs text-[var(--text-muted)]">
                {workspace.budgetTotal
                  ? `of ${formatCurrency(workspace.budgetTotal, preferences.currency)}`
                  : 'Total logged'}
              </p>
            </>
          ) : (
            <>
              <div className="flex w-full items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                <span className="truncate">Schedule</span>
                <Calendar size={14} className="shrink-0" />
              </div>
              <p className="mt-1.5 font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
                {stats.upcomingCount}
              </p>
              <p className="mt-1 truncate text-xs text-[var(--text-muted)]">Upcoming items</p>
            </>
          )}
        </button>
      </div>

      {/* Main 2-column content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Upcoming & Important Dates */}
        <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] lg:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Upcoming & Important Dates
            </h2>
            <button
              type="button"
              onClick={() => onSelectTab('timeline')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap"
            >
              Open {tpl.moduleLabels.timeline}
              <ArrowRight size={13} />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-[var(--border-hairline)] pb-3 text-xs text-[var(--text-muted)]">
            <span>
              Start: <strong className="font-medium text-[var(--text-secondary)]">{formatDisplayDate(workspace.startDate, preferences.dateFormat)}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Deadline: <strong className="font-medium text-[var(--text-secondary)]">{formatDisplayDate(workspace.deadline, preferences.dateFormat)}</strong>
            </span>
          </div>

          {upcoming.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-[var(--text-secondary)]">
                No dated tasks or timeline events scheduled yet.
              </p>
              <button
                type="button"
                onClick={() => onSelectTab('tasks')}
                className="mt-3 text-xs font-medium text-[var(--accent)] hover:underline"
              >
                Add a due date or schedule entry
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
              {upcoming.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() =>
                      onSelectTab(item.kind === 'timeline' ? 'timeline' : 'tasks')
                    }
                    className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-[var(--bg-surface-elevated)] px-2 -mx-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        {item.kind === 'timeline'
                          ? tpl.timelineEntryNoun
                          : item.kind === 'deadline'
                          ? 'Workspace Deadline'
                          : 'Task Due'}
                        {item.time ? ` · ${item.time}` : ''}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 font-mono-num text-xs ${
                        item.overdue
                          ? 'text-rose-500 font-medium'
                          : item.daysUntil <= 2
                          ? 'text-amber-500 font-medium'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {formatDisplayDate(item.date, preferences.dateFormat)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent Activity */}
        <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] lg:col-span-5">
          <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
            Recent Activity
          </h2>
          {recentActivity.length === 0 ? (
            <p className="mt-6 text-sm text-[var(--text-muted)]">
              Updates in this workspace will appear here as you add or complete items.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--border-hairline)]">
              {recentActivity.map((act) => (
                <li key={act.id} className="py-2.5">
                  <p className="text-sm text-[var(--text-primary)]">{act.label}</p>
                  <p className="mt-0.5 font-mono-num text-xs text-[var(--text-muted)]">
                    {formatRelativeTime(act.timestamp)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
