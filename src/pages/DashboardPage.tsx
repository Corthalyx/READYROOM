import { useMemo } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckSquare,
  FolderPlus,
  ListChecks,
  Plus,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { WorkspaceIcon, WORKSPACE_COLOR_MAP } from '../components/WorkspaceIcon';
import { useApp } from '../context/AppContext';
import { getTemplateById } from '../data/templates';
import {
  calculateTaskCompletionTrend,
  calculateWorkspaceStats,
  formatDisplayDate,
  formatRelativeTime,
  getGreeting,
  getTodayISO,
  getUpcomingItems,
} from '../utils/calculations';

interface DashboardPageProps {
  onQuickCreate: (mode: 'task' | 'checklist') => void;
}

export function DashboardPage({ onQuickCreate }: DashboardPageProps) {
  const {
    dataset,
    preferences,
    openWorkspace,
    openCreateWizard,
    setActivePage,
  } = useApp();

  const activeWorkspaces = useMemo(
    () =>
      dataset.workspaces
        .filter((w) => !w.archived)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [dataset.workspaces]
  );

  const activeWsIds = useMemo(
    () => new Set(activeWorkspaces.map((w) => w.id)),
    [activeWorkspaces]
  );

  const activeTasks = useMemo(
    () => dataset.tasks.filter((t) => activeWsIds.has(t.workspaceId)),
    [dataset.tasks, activeWsIds]
  );

  const completedTasksCount = useMemo(
    () => activeTasks.filter((t) => t.completed).length,
    [activeTasks]
  );

  const upcomingItems = useMemo(
    () => getUpcomingItems(dataset.workspaces, dataset.tasks, dataset.timeline),
    [dataset.workspaces, dataset.tasks, dataset.timeline]
  );

  const todayDisplay = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
    []
  );

  const todayISO = getTodayISO();
  const upcomingDeadlinesCount = useMemo(
    () => upcomingItems.filter((item) => item.date >= todayISO || item.overdue).length,
    [upcomingItems, todayISO]
  );

  const greeting = getGreeting();
  const completionTrend = useMemo(
    () => calculateTaskCompletionTrend(dataset.tasks, dataset.workspaces, todayISO),
    [dataset.tasks, dataset.workspaces, todayISO]
  );
  const completedLast7Days = useMemo(
    () => completionTrend.reduce((sum, pt) => sum + pt.completed, 0),
    [completionTrend]
  );

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="flex flex-col gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono-num text-xs text-[var(--text-muted)]">{todayDisplay}</p>
          <h1 className="mt-1 font-display text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl text-balance">
            {preferences.userName.trim()
              ? `${greeting}, ${preferences.userName.trim()}`
              : greeting}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {activeWorkspaces.length > 0
              ? `You have ${activeWorkspaces.length} active ${
                  activeWorkspaces.length === 1 ? 'workspace' : 'workspaces'
                } and ${activeTasks.length - completedTasksCount} open tasks.`
              : 'Your personal room for organizing trips, events, projects, studies, and daily plans.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateWizard()}
          className="inline-flex min-h-[42px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus size={16} />
          Create Workspace
        </button>
      </section>

      {/* Overview Statistics */}
      <section aria-label="Overview statistics" className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setActivePage('workspaces')}
          className="flex h-full min-h-[100px] sm:min-h-[104px] flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 sm:p-4 text-left shadow-[var(--shadow-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-elevated)] transition-colors"
        >
          <p className="truncate text-[11px] sm:text-xs text-[var(--text-muted)]">Active Workspaces</p>
          <p className="mt-1.5 font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
            {activeWorkspaces.length}
          </p>
          <p className="mt-1 truncate text-[11px] sm:text-xs text-[var(--text-muted)]">Open rooms</p>
        </button>

        <button
          type="button"
          onClick={() => setActivePage('tasks')}
          className="flex h-full min-h-[100px] sm:min-h-[104px] flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 sm:p-4 text-left shadow-[var(--shadow-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-elevated)] transition-colors"
        >
          <p className="truncate text-[11px] sm:text-xs text-[var(--text-muted)]">Total Tasks</p>
          <p className="mt-1.5 font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
            {activeTasks.length}
          </p>
          <p className="mt-1 truncate text-[11px] sm:text-xs text-[var(--text-muted)]">In active rooms</p>
        </button>

        <button
          type="button"
          onClick={() => setActivePage('tasks')}
          className="flex h-full min-h-[100px] sm:min-h-[104px] flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 sm:p-4 text-left shadow-[var(--shadow-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-elevated)] transition-colors"
        >
          <p className="truncate text-[11px] sm:text-xs text-[var(--text-muted)]">Completed Tasks</p>
          <p className="mt-1.5 font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
            {completedTasksCount}
          </p>
          <p className="mt-1 truncate font-mono-num text-[11px] sm:text-xs text-[var(--text-muted)]">
            {activeTasks.length > 0
              ? `${Math.round((completedTasksCount / activeTasks.length) * 100)}% complete`
              : '0% complete'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActivePage('upcoming')}
          className="flex h-full min-h-[100px] sm:min-h-[104px] flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 sm:p-4 text-left shadow-[var(--shadow-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-elevated)] transition-colors"
        >
          <p className="truncate text-[11px] sm:text-xs text-[var(--text-muted)]">Upcoming Deadlines</p>
          <p className="mt-1.5 font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
            {upcomingDeadlinesCount}
          </p>
          <p className="mt-1 truncate text-[11px] sm:text-xs text-[var(--text-muted)]">Scheduled dates</p>
        </button>
      </section>

      {/* Active Workspaces + Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-3 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Active Workspaces
            </h2>
            {activeWorkspaces.length > 0 && (
              <button
                type="button"
                onClick={() => setActivePage('workspaces')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
              >
                View all
                <ArrowRight size={13} />
              </button>
            )}
          </div>

          {activeWorkspaces.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] py-12 px-6 text-center shadow-[var(--shadow-card)]">
              <p className="font-display text-base font-semibold text-[var(--text-primary)]">
                No active workspaces yet
              </p>
              <p className="mt-1.5 mx-auto max-w-md text-sm text-[var(--text-secondary)]">
                Create a workspace from a template—such as Trip Planning, Event Planning, Study Planner, or a custom room—to start organizing.
              </p>
              <button
                type="button"
                onClick={() => openCreateWizard()}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
              >
                <FolderPlus size={16} />
                Create Your First Workspace
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {activeWorkspaces.slice(0, 6).map((ws) => {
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
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => openWorkspace(ws.id, 'overview')}
                    className="group flex h-full flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-left shadow-[var(--shadow-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-elevated)] transition-colors duration-100"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <WorkspaceIcon icon={ws.icon} color={ws.accentColor} />
                          <div className="min-w-0">
                            <p className="truncate font-display text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                              {ws.name}
                            </p>
                            <p className="text-xs text-[var(--text-muted)]">
                              {tpl.category} · Updated {formatRelativeTime(ws.updatedAt)}
                            </p>
                          </div>
                        </div>
                      </div>

                      <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {ws.description || (
                          <span className="text-[var(--text-muted)]">
                            {tpl.shortTagline}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[var(--border-hairline)]">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono-num text-[var(--text-secondary)]">
                          {stats.completedTasks}/{stats.totalTasks} tasks
                          {ws.deadline
                            ? ` · Due ${formatDisplayDate(ws.deadline, preferences.dateFormat)}`
                            : ''}
                        </span>
                        <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                          {stats.progressPercent}%
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
                        <div
                          className={`h-full rounded-full transition-[width] duration-300 ${barClass}`}
                          style={{ width: `${stats.progressPercent}%` }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Productivity Insights Chart */}
          <div className="pt-3">
            <section
              aria-label="Productivity Insights"
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                    Productivity Insights
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    {completedLast7Days > 0
                      ? 'Tasks completed over the last 7 days'
                      : 'Complete tasks to track your 7-day completion trend'}
                  </p>
                </div>
                <span className="font-mono-num text-xs font-medium text-[var(--text-secondary)]">
                  {completedLast7Days} completed · 7d
                </span>
              </div>

              <div className="mt-4 h-52 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <AreaChart
                    data={completionTrend}
                    margin={{ top: 10, right: 16, left: -24, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="readyroomTrendFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke="var(--border-hairline)"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="shortLabel"
                      tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1 }}
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const point = payload[0].payload as {
                          label: string;
                          completed: number;
                        };
                        return (
                          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 shadow-lg">
                            <p className="text-xs font-medium text-[var(--text-primary)]">
                              {point.label}
                            </p>
                            <p className="mt-0.5 font-mono-num text-xs text-[var(--accent)]">
                              {point.completed} {point.completed === 1 ? 'task' : 'tasks'} completed
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="completed"
                      stroke="var(--accent)"
                      strokeWidth={2}
                      fill="url(#readyroomTrendFill)"
                      isAnimationActive={false}
                      dot={{ r: 3, fill: 'var(--accent)', strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: 'var(--accent)', strokeWidth: 0 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        </section>

        {/* Quick Actions + Upcoming + Recent Activity */}
        <aside className="space-y-6 lg:col-span-4">
          {/* Quick Actions */}
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
            <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Quick Actions
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => openCreateWizard()}
                className="flex items-center gap-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2.5 text-left text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
              >
                <FolderPlus size={15} className="text-[var(--accent)]" />
                Create a workspace
              </button>
              <button
                type="button"
                onClick={() => onQuickCreate('task')}
                className="flex items-center gap-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2.5 text-left text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
              >
                <CheckSquare size={15} className="text-[var(--accent)]" />
                Add a task
              </button>
              <button
                type="button"
                onClick={() => onQuickCreate('checklist')}
                className="flex items-center gap-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2.5 text-left text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
              >
                <ListChecks size={15} className="text-[var(--accent)]" />
                Add a checklist item
              </button>
            </div>
          </section>

          {/* Upcoming Chronological */}
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Upcoming
              </h2>
              <button
                type="button"
                onClick={() => setActivePage('upcoming')}
                className="text-xs font-medium text-[var(--accent)] hover:underline"
              >
                See schedule
              </button>
            </div>

            {upcomingItems.length === 0 ? (
              <div className="py-6 text-center">
                <CalendarClock size={20} className="mx-auto text-[var(--text-muted)]" />
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  No upcoming deadlines or scheduled entries.
                </p>
              </div>
            ) : (
              <ul className="mt-3 divide-y divide-[var(--border-hairline)]">
                {upcomingItems.slice(0, 5).map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() =>
                        openWorkspace(
                          item.workspaceId,
                          item.kind === 'timeline' ? 'timeline' : 'tasks'
                        )
                      }
                      className="flex w-full items-center justify-between gap-2 py-2.5 text-left hover:bg-[var(--bg-surface-elevated)] rounded px-1.5 -mx-1.5 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                          {item.title}
                        </p>
                        <p className="truncate text-[11px] text-[var(--text-muted)]">
                          {item.workspaceName}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 font-mono-num text-[11px] ${
                          item.overdue
                            ? 'text-rose-500 font-medium'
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
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
            <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Recent Activity
            </h2>
            {dataset.activities.length === 0 ? (
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Your local activity log will appear here as you make progress.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[var(--border-hairline)]">
                {dataset.activities.slice(0, 5).map((act) => (
                  <li key={act.id} className="py-2.5">
                    <p className="text-xs text-[var(--text-primary)]">{act.label}</p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {act.workspaceName} ·{' '}
                      <span className="font-mono-num">{formatRelativeTime(act.timestamp)}</span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
