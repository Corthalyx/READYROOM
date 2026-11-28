import { useMemo } from 'react';
import { Archive, ArchiveRestore, Trash2 } from 'lucide-react';
import { WorkspaceIcon } from '../components/WorkspaceIcon';
import { useApp } from '../context/AppContext';
import { getTemplateById } from '../data/templates';
import { formatRelativeTime } from '../utils/calculations';

export function ArchivePage() {
  const {
    dataset,
    openWorkspace,
    toggleArchiveWorkspace,
    deleteWorkspace,
    requestConfirm,
  } = useApp();

  const archivedWorkspaces = useMemo(
    () =>
      dataset.workspaces
        .filter((w) => w.archived)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [dataset.workspaces]
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Archive
        </h1>
        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
          Completed or paused workspaces stored safely for reference.
        </p>
      </div>

      {archivedWorkspaces.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-14 px-4 text-center shadow-[var(--shadow-card)]">
          <Archive size={24} className="mx-auto text-[var(--text-muted)]" />
          <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
            No archived workspaces
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Archive completed trips, events, or projects to keep your active view clean.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {archivedWorkspaces.map((ws) => {
            const tpl = getTemplateById(ws.templateId);
            return (
              <article
                key={ws.id}
                className="flex h-full flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => openWorkspace(ws.id, 'overview')}
                    className="flex items-center gap-3 text-left group"
                  >
                    <WorkspaceIcon icon={ws.icon} color={ws.accentColor} />
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                        {ws.name}
                      </h2>
                      <p className="text-xs text-[var(--text-muted)]">
                        {tpl.name} · Archived {formatRelativeTime(ws.updatedAt)}
                      </p>
                    </div>
                  </button>
                  {ws.description && (
                    <p className="mt-3 line-clamp-2 text-xs text-[var(--text-secondary)]">
                      {ws.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3.5">
                  <button
                    type="button"
                    onClick={() => toggleArchiveWorkspace(ws.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors"
                  >
                    <ArchiveRestore size={14} />
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      requestConfirm({
                        title: `Permanently delete "${ws.name}"?`,
                        message:
                          'This action cannot be undone and removes all data inside this archived workspace.',
                        confirmLabel: 'Delete Permanently',
                        destructive: true,
                        onConfirm: () => deleteWorkspace(ws.id),
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-rose-500 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
