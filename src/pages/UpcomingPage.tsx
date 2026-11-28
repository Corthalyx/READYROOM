import { useMemo, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  addDaysISO,
  formatDisplayDate,
  getTodayISO,
  getUpcomingItems,
} from '../utils/calculations';

export function UpcomingPage() {
  const { dataset, preferences, openWorkspace } = useApp();
  const [kindFilter, setKindFilter] = useState<'all' | 'task' | 'timeline' | 'deadline'>('all');

  const today = getTodayISO();
  const nextWeek = addDaysISO(today, 7);

  const items = useMemo(() => {
    const all = getUpcomingItems(
      dataset.workspaces,
      dataset.tasks,
      dataset.timeline,
      today
    );
    if (kindFilter === 'all') return all;
    return all.filter((i) => i.kind === kindFilter);
  }, [dataset.workspaces, dataset.tasks, dataset.timeline, today, kindFilter]);

  const sections = useMemo(() => {
    return [
      {
        title: 'Overdue',
        items: items.filter((i) => i.overdue),
        tone: 'text-rose-500',
      },
      {
        title: 'Next 7 Days',
        items: items.filter((i) => !i.overdue && i.date <= nextWeek),
        tone: 'text-amber-500',
      },
      {
        title: 'Later',
        items: items.filter((i) => !i.overdue && i.date > nextWeek),
        tone: 'text-[var(--text-secondary)]',
      },
    ].filter((s) => s.items.length > 0);
  }, [items, nextWeek]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Upcoming
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Chronological view of task due dates, milestones, itineraries, and workspace deadlines.
          </p>
        </div>

        <div className="grid grid-cols-4 sm:flex w-full sm:w-auto max-w-full overflow-x-auto no-scrollbar items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-xs shadow-[var(--shadow-card)]">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'task', label: 'Tasks' },
              { id: 'timeline', label: 'Timeline' },
              { id: 'deadline', label: 'Deadlines' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setKindFilter(f.id)}
              className={`rounded-md px-2.5 sm:px-3 py-1.5 font-medium transition-colors whitespace-nowrap text-center ${
                kindFilter === f.id
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {sections.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-14 px-4 text-center shadow-[var(--shadow-card)]">
          <CalendarClock size={24} className="mx-auto text-[var(--text-muted)]" />
          <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
            Nothing scheduled in this view
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Add due dates to tasks or entries to a workspace timeline to see them here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {sections.map((section) => (
            <section
              key={section.title}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden shadow-[var(--shadow-card)]"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-3">
                <h2 className={`font-display text-sm font-semibold ${section.tone}`}>
                  {section.title}
                </h2>
                <span className="font-mono-num text-xs text-[var(--text-muted)]">
                  {section.items.length}
                </span>
              </div>
              <ul className="divide-y divide-[var(--border-hairline)]">
                {section.items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() =>
                        openWorkspace(
                          item.workspaceId,
                          item.kind === 'timeline'
                            ? 'timeline'
                            : item.kind === 'deadline'
                            ? 'overview'
                            : 'tasks'
                        )
                      }
                      className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left hover:bg-[var(--bg-surface-elevated)] transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          {item.workspaceName} ·{' '}
                          {item.kind === 'timeline'
                            ? 'Timeline Entry'
                            : item.kind === 'deadline'
                            ? 'Workspace Deadline'
                            : 'Task Due'}
                          {item.time ? ` · ${item.time}` : ''}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p
                          className={`font-mono-num text-xs font-medium ${
                            item.overdue ? 'text-rose-500' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {formatDisplayDate(item.date, preferences.dateFormat)}
                        </p>
                        <p className="mt-0.5 font-mono-num text-[11px] text-[var(--text-muted)]">
                          {item.daysUntil === 0
                            ? 'Today'
                            : item.daysUntil === 1
                            ? 'Tomorrow'
                            : item.daysUntil < 0
                            ? `${Math.abs(item.daysUntil)}d overdue`
                            : `In ${item.daysUntil}d`}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
