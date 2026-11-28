import { useMemo, useState } from 'react';
import { Check, Clock, Edit3, MapPin, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTemplateById } from '../../data/templates';
import type { TimelineEntry, TimelineEntryType, Workspace } from '../../types/readyroom';
import { formatDisplayDate, getTodayISO } from '../../utils/calculations';

const TYPE_LABELS: Record<TimelineEntryType, string> = {
  activity: 'Scheduled Activity',
  milestone: 'Milestone',
  deadline: 'Deadline',
  session: 'Focus Session',
};

export function WorkspaceTimelineTab({ workspace }: { workspace: Workspace }) {
  const {
    dataset,
    preferences,
    createTimelineEntry,
    updateTimelineEntry,
    deleteTimelineEntry,
    addToast,
  } = useApp();

  const tpl = getTemplateById(workspace.templateId);
  const entries = useMemo(() => {
    return dataset.timeline
      .filter((t) => t.workspaceId === workspace.id)
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return (a.time ?? '').localeCompare(b.time ?? '');
      });
  }, [dataset.timeline, workspace.id]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimelineEntry | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(workspace.startDate || getTodayISO());
  const [time, setTime] = useState('');
  const [locationOrContext, setLocationOrContext] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<TimelineEntryType>('activity');
  const [error, setError] = useState('');

  const openNew = () => {
    setEditingEntry(null);
    setTitle('');
    setDate(workspace.startDate || getTodayISO());
    setTime('');
    setLocationOrContext('');
    setDescription('');
    setType(workspace.templateId === 'project' ? 'milestone' : 'activity');
    setError('');
    setFormOpen(true);
  };

  const openEdit = (entry: TimelineEntry) => {
    setEditingEntry(entry);
    setTitle(entry.title);
    setDate(entry.date);
    setTime(entry.time ?? '');
    setLocationOrContext(entry.locationOrContext ?? '');
    setDescription(entry.description);
    setType(entry.type);
    setError('');
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter an entry title.');
      return;
    }
    if (!date) {
      setError('Please select a date.');
      return;
    }

    if (editingEntry) {
      await updateTimelineEntry(editingEntry.id, {
        title: title.trim(),
        date,
        time: time || undefined,
        locationOrContext: locationOrContext.trim() || undefined,
        description: description.trim(),
        type,
      });
      addToast(`${tpl.timelineEntryNoun} updated`);
    } else {
      await createTimelineEntry(workspace.id, {
        title: title.trim(),
        date,
        time: time || undefined,
        locationOrContext: locationOrContext.trim() || undefined,
        description: description.trim(),
        type,
        completed: false,
      });
      addToast(`${tpl.timelineEntryNoun} added`);
    }
    setFormOpen(false);
  };

  // Group entries by date
  const groupedByDate = useMemo(() => {
    const groups: Array<{ date: string; items: TimelineEntry[] }> = [];
    for (const item of entries) {
      const last = groups[groups.length - 1];
      if (last && last.date === item.date) {
        last.items.push(item);
      } else {
        groups.push({ date: item.date, items: [item] });
      }
    }
    return groups;
  }, [entries]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3.5 shadow-[var(--shadow-card)]">
        <div>
          <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
            {tpl.moduleLabels.timeline}
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            {entries.length} {entries.length === 1 ? 'entry' : 'entries'} scheduled
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus size={15} />
          Add {tpl.timelineEntryNoun}
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              {editingEntry ? `Edit ${tpl.timelineEntryNoun}` : `New ${tpl.timelineEntryNoun}`}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close timeline form"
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
            <div className="sm:col-span-2">
              <label htmlFor="tl-title" className="block text-xs text-[var(--text-secondary)]">
                Title *
              </label>
              <input
                id="tl-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                placeholder={`e.g., ${
                  workspace.templateId === 'trip'
                    ? 'Museum visit & lunch'
                    : workspace.templateId === 'study'
                    ? 'Chapter 4 review session'
                    : 'Milestone check-in'
                }`}
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="tl-date" className="block text-xs text-[var(--text-secondary)]">
                Date *
              </label>
              <input
                id="tl-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="tl-time" className="block text-xs text-[var(--text-secondary)]">
                Time (optional)
              </label>
              <input
                id="tl-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="tl-type" className="block text-xs text-[var(--text-secondary)]">
                Entry Type
              </label>
              <select
                id="tl-type"
                value={type}
                onChange={(e) => setType(e.target.value as TimelineEntryType)}
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="activity">Scheduled Activity</option>
                <option value="milestone">Milestone</option>
                <option value="deadline">Deadline</option>
                <option value="session">Focus Session</option>
              </select>
            </div>

            <div>
              <label htmlFor="tl-loc" className="block text-xs text-[var(--text-secondary)]">
                Location or Context
              </label>
              <input
                id="tl-loc"
                type="text"
                value={locationOrContext}
                onChange={(e) => setLocationOrContext(e.target.value)}
                placeholder="e.g., Terminal 2 / Room B"
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="tl-desc" className="block text-xs text-[var(--text-secondary)]">
                Notes
              </label>
              <textarea
                id="tl-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Additional details..."
                className="mt-1 w-full resize-none rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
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
              {editingEntry ? 'Save Entry' : 'Add Entry'}
            </button>
          </div>
        </form>
      )}

      {groupedByDate.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-12 text-center px-4 shadow-[var(--shadow-card)]">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            No {tpl.moduleLabels.timeline.toLowerCase()} entries yet
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Map out key dates, time blocks, milestones, or itinerary stops chronologically.
          </p>
          <button
            type="button"
            onClick={openNew}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)]"
          >
            <Plus size={14} />
            Add First Entry
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {groupedByDate.map((group) => (
            <div key={group.date} className="space-y-2.5">
              <h3 className="font-mono-num text-xs font-semibold text-[var(--text-secondary)] px-1">
                {formatDisplayDate(group.date, preferences.dateFormat)}
              </h3>
              <div className="relative pl-5 before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-px before:bg-[var(--border-hairline)] space-y-2.5">
                {group.items.map((item) => (
                  <div
                    key={item.id}
                    className="relative rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]"
                  >
                    <span
                      className={`absolute -left-[18px] top-5 h-2.5 w-2.5 rounded-full border-2 border-[var(--bg-canvas)] ${
                        item.completed ? 'bg-emerald-500' : 'bg-[var(--accent)]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            updateTimelineEntry(item.id, { completed: !item.completed })
                          }
                          aria-label={
                            item.completed
                              ? `Mark "${item.title}" incomplete`
                              : `Mark "${item.title}" complete`
                          }
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                            item.completed
                              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                              : 'border-[var(--border-strong)] hover:border-[var(--accent)]'
                          }`}
                        >
                          {item.completed && <Check size={13} strokeWidth={2.5} />}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium ${
                              item.completed
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {item.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--text-muted)]">
                            <span>{TYPE_LABELS[item.type]}</span>
                            {item.time && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 font-mono-num">
                                  <Clock size={12} />
                                  {item.time}
                                </span>
                              </>
                            )}
                            {item.locationOrContext && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1">
                                  <MapPin size={12} />
                                  {item.locationOrContext}
                                </span>
                              </>
                            )}
                          </div>
                          {item.description && (
                            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          aria-label={`Edit "${item.title}"`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTimelineEntry(item.id)}
                          aria-label={`Delete "${item.title}"`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
