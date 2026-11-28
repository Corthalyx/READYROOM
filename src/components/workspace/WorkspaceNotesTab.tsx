import { useEffect, useMemo, useState } from 'react';
import { Eye, FileEdit, Pin, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { NoteItem, Workspace } from '../../types/readyroom';
import { formatRelativeTime } from '../../utils/calculations';

function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trimEnd();
        if (!line.trim()) {
          return <div key={idx} className="h-2" />;
        }
        if (line.startsWith('### ')) {
          return (
            <h4 key={idx} className="font-display text-sm font-semibold text-[var(--text-primary)] pt-1">
              {line.slice(4)}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={idx} className="font-display text-base font-semibold text-[var(--text-primary)] pt-2">
              {line.slice(3)}
            </h3>
          );
        }
        if (line.startsWith('# ')) {
          return (
            <h2 key={idx} className="font-display text-lg font-bold text-[var(--text-primary)] pt-2">
              {line.slice(2)}
            </h2>
          );
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
              <span>{renderInline(line.slice(2))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInline(line)}</p>;
      })}
    </div>
  );
}

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[var(--text-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="rounded bg-[var(--bg-surface-subtle)] px-1.5 py-0.5 font-mono-num text-xs text-[var(--text-primary)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export function WorkspaceNotesTab({ workspace }: { workspace: Workspace }) {
  const { dataset, createNote, updateNote, deleteNote, addToast } = useApp();

  const notes = useMemo(() => {
    return dataset.notes
      .filter((n) => n.workspaceId === workspace.id)
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [dataset.notes, workspace.id]);

  const [selectedId, setSelectedId] = useState<string | null>(notes[0]?.id ?? null);
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [saveIndicator, setSaveIndicator] = useState<'saved' | 'saving'>('saved');

  useEffect(() => {
    if (notes.length > 0 && (!selectedId || !notes.some((n) => n.id === selectedId))) {
      setSelectedId(notes[0].id);
    } else if (notes.length === 0) {
      setSelectedId(null);
    }
  }, [notes, selectedId]);

  const activeNote: NoteItem | undefined = notes.find((n) => n.id === selectedId);

  const handleNewNote = async () => {
    const created = await createNote(workspace.id, 'Untitled Note', '');
    setSelectedId(created.id);
    setMode('edit');
    addToast('Note created');
  };

  const handleFieldChange = (patch: Partial<NoteItem>) => {
    if (!activeNote) return;
    setSaveIndicator('saving');
    void updateNote(activeNote.id, patch).then(() => {
      setTimeout(() => setSaveIndicator('saved'), 180);
    });
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Notes Sidebar List */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 shadow-[var(--shadow-card)] lg:col-span-4">
        <div className="flex items-center justify-between pb-2.5 border-b border-[var(--border-hairline)]">
          <span className="font-display text-xs font-semibold text-[var(--text-primary)]">
            Notes ({notes.length})
          </span>
          <button
            type="button"
            onClick={handleNewNote}
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-xs font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            <Plus size={13} />
            New Note
          </button>
        </div>

        {notes.length === 0 ? (
          <p className="py-8 text-center text-xs text-[var(--text-muted)]">
            No notes yet. Create one to keep important details handy.
          </p>
        ) : (
          <ul className="mt-2 space-y-1">
            {notes.map((note) => {
              const selected = note.id === activeNote?.id;
              return (
                <li key={note.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(note.id)}
                    className={`w-full rounded-lg px-3 py-2.5 text-left transition-colors ${
                      selected
                        ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'hover:bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">
                        {note.title || 'Untitled Note'}
                      </span>
                      {note.pinned && (
                        <Pin size={12} className="shrink-0 text-[var(--accent)]" />
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                      {formatRelativeTime(note.updatedAt)}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Editor / Preview Area */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] lg:col-span-8">
        {!activeNote ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Select or create a note
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Notes support Markdown formatting and save automatically in your browser.
            </p>
            <button
              type="button"
              onClick={handleNewNote}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)]"
            >
              <Plus size={14} />
              Create First Note
            </button>
          </div>
        ) : (
          <div className="flex h-full flex-col space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
              <input
                type="text"
                value={activeNote.title}
                onChange={(e) => handleFieldChange({ title: e.target.value })}
                aria-label="Note title"
                placeholder="Note title..."
                className="min-w-0 flex-1 bg-transparent font-display text-base font-semibold text-[var(--text-primary)] focus:outline-none"
              />

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-[var(--text-muted)] mr-1">
                  {saveIndicator === 'saving' ? 'Saving...' : 'Saved'}
                </span>

                <div className="flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setMode('edit')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium ${
                      mode === 'edit'
                        ? 'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    <FileEdit size={12} />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('preview')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium ${
                      mode === 'preview'
                        ? 'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    <Eye size={12} />
                    Preview
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    updateNote(activeNote.id, { pinned: !activeNote.pinned })
                  }
                  aria-label={activeNote.pinned ? 'Unpin note' : 'Pin note'}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] transition-colors ${
                    activeNote.pinned
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Pin size={14} />
                </button>

                <button
                  type="button"
                  onClick={() => deleteNote(activeNote.id)}
                  aria-label={`Delete note "${activeNote.title}"`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {mode === 'edit' ? (
              <textarea
                value={activeNote.content}
                onChange={(e) => handleFieldChange({ content: e.target.value })}
                aria-label="Note content"
                placeholder="Write Markdown notes (# Heading, - Bullet, **Bold**, `code`)..."
                rows={13}
                className="w-full flex-1 resize-y rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            ) : (
              <div className="min-h-[280px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-4">
                {activeNote.content.trim() ? (
                  <MarkdownRenderer content={activeNote.content} />
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    Nothing written yet. Switch to Edit to start writing.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
