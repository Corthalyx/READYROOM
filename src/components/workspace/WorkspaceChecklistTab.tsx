import { useMemo, useState } from 'react';
import { Check, Edit3, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTemplateById } from '../../data/templates';
import type { ChecklistItem, Workspace } from '../../types/readyroom';

export function WorkspaceChecklistTab({ workspace }: { workspace: Workspace }) {
  const {
    dataset,
    createChecklistItem,
    updateChecklistItem,
    toggleChecklistItem,
    deleteChecklistItem,
    addToast,
  } = useApp();

  const tpl = getTemplateById(workspace.templateId);
  const items = useMemo(
    () => dataset.checklists.filter((c) => c.workspaceId === workspace.id),
    [dataset.checklists, workspace.id]
  );

  const [newTitle, setNewTitle] = useState('');
  const [newGroup, setNewGroup] = useState(tpl.defaultChecklistGroups[0] ?? 'General');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editGroup, setEditGroup] = useState('');
  const [error, setError] = useState('');

  const completedCount = items.filter((i) => i.completed).length;
  const percent = items.length === 0 ? 0 : Math.round((completedCount / items.length) * 100);

  const groups = useMemo(() => {
    const map = new Map<string, ChecklistItem[]>();
    for (const item of items) {
      const grp = item.group || 'General';
      if (!map.has(grp)) map.set(grp, []);
      map.get(grp)!.push(item);
    }
    return Array.from(map.entries());
  }, [items]);

  const knownGroupNames = useMemo(() => {
    const set = new Set([...tpl.defaultChecklistGroups, ...groups.map(([g]) => g)]);
    return Array.from(set);
  }, [tpl.defaultChecklistGroups, groups]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setError('Enter an item name before adding.');
      return;
    }
    await createChecklistItem(workspace.id, newTitle.trim(), newGroup.trim() || 'General');
    setNewTitle('');
    setError('');
    addToast('Item added to checklist');
  };

  const startEdit = (item: ChecklistItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditGroup(item.group);
  };

  const saveEdit = async (id: string) => {
    if (!editTitle.trim()) return;
    await updateChecklistItem(id, {
      title: editTitle.trim(),
      group: editGroup.trim() || 'General',
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-5">
      {/* Progress & Quick Add */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              {tpl.moduleLabels.checklist}
            </h2>
            <p className="mt-0.5 font-mono-num text-xs text-[var(--text-muted)]">
              {completedCount} of {items.length} items completed ({percent}%)
            </p>
          </div>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>

        <form onSubmit={handleAdd} className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => {
              setNewTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder={`Add ${tpl.moduleLabels.checklist.toLowerCase()} item...`}
            aria-label="New checklist item"
            className="flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <input
            type="text"
            list="checklist-groups-list"
            value={newGroup}
            onChange={(e) => setNewGroup(e.target.value)}
            placeholder="Group"
            aria-label="Checklist group"
            className="sm:w-48 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <datalist id="checklist-groups-list">
            {knownGroupNames.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
          <button
            type="submit"
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus size={15} />
            Add Item
          </button>
        </form>
        {error && (
          <p role="alert" className="text-xs font-medium text-rose-500">
            {error}
          </p>
        )}
      </div>

      {/* Grouped Sections */}
      {groups.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-12 text-center px-4 shadow-[var(--shadow-card)]">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            No checklist items yet
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Organize packing items, preparation steps, or room boxes by group above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {groups.map(([groupName, groupItems]) => {
            const doneInGroup = groupItems.filter((i) => i.completed).length;
            return (
              <section
                key={groupName}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]"
              >
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
                  <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    {groupName}
                  </h3>
                  <span className="font-mono-num text-xs text-[var(--text-muted)]">
                    {doneInGroup}/{groupItems.length}
                  </span>
                </div>

                <ul className="mt-2 divide-y divide-[var(--border-hairline)]">
                  {groupItems.map((item) => (
                    <li key={item.id} className="py-2.5">
                      {editingId === item.id ? (
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            aria-label="Edit item title"
                            className="flex-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                          />
                          <input
                            type="text"
                            value={editGroup}
                            onChange={(e) => setEditGroup(e.target.value)}
                            aria-label="Edit item group"
                            className="sm:w-32 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                          />
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => saveEdit(item.id)}
                              className="rounded-md bg-[var(--accent)] px-2.5 py-1.5 text-xs font-medium text-[var(--accent-fg)]"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              aria-label="Cancel edit"
                              className="rounded-md p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2.5">
                          <button
                            type="button"
                            onClick={() => toggleChecklistItem(item.id)}
                            className="flex min-w-0 flex-1 items-center gap-3 text-left"
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                                item.completed
                                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                                  : 'border-[var(--border-strong)] hover:border-[var(--accent)]'
                              }`}
                            >
                              {item.completed && <Check size={13} strokeWidth={2.5} />}
                            </span>
                            <span
                              className={`truncate text-sm ${
                                item.completed
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {item.title}
                            </span>
                          </button>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              aria-label={`Edit "${item.title}"`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteChecklistItem(item.id)}
                              aria-label={`Delete "${item.title}"`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
