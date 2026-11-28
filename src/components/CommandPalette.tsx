import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarClock,
  CheckSquare,
  Clock,
  FileText,
  FolderKanban,
  ListChecks,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  clearRecentSearches,
  loadRecentSearches,
  removeRecentSearchTerm,
  saveRecentSearchTerm,
} from '../services/storage';
import type { GlobalSearchResult } from '../types/readyroom';
import { searchAllData } from '../utils/calculations';

const KIND_META: Record<
  GlobalSearchResult['kind'],
  { label: string; icon: typeof FolderKanban }
> = {
  workspace: { label: 'Workspaces', icon: FolderKanban },
  task: { label: 'Tasks', icon: CheckSquare },
  checklist: { label: 'Checklist Items', icon: ListChecks },
  timeline: { label: 'Timeline & Milestones', icon: CalendarClock },
  note: { label: 'Notes', icon: FileText },
};

export function CommandPalette() {
  const {
    isCommandPaletteOpen,
    setCommandPaletteOpen,
    dataset,
    openWorkspace,
    setActivePage,
    openCreateWizard,
  } = useApp();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    loadRecentSearches()
  );
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(
    () =>
      searchAllData(
        query,
        dataset.workspaces,
        dataset.tasks,
        dataset.checklists,
        dataset.notes,
        dataset.timeline
      ),
    [query, dataset]
  );

  const grouped = useMemo(() => {
    const order: GlobalSearchResult['kind'][] = [
      'workspace',
      'task',
      'timeline',
      'checklist',
      'note',
    ];
    return order
      .map((kind) => ({
        kind,
        label: KIND_META[kind].label,
        items: results.filter((r) => r.kind === kind),
      }))
      .filter((g) => g.items.length > 0);
  }, [results]);

  const flatResults = useMemo(() => grouped.flatMap((g) => g.items), [grouped]);

  useEffect(() => {
    if (isCommandPaletteOpen) {
      setQuery('');
      setSelectedIndex(0);
      setRecentSearches(loadRecentSearches());
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [isCommandPaletteOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isCommandPaletteOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setCommandPaletteOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          flatResults.length === 0 ? 0 : (prev + 1) % flatResults.length
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          flatResults.length === 0
            ? 0
            : (prev - 1 + flatResults.length) % flatResults.length
        );
      } else if (e.key === 'Enter') {
        if (query.trim()) {
          setRecentSearches(saveRecentSearchTerm(query));
        }
        if (flatResults[selectedIndex]) {
          e.preventDefault();
          const item = flatResults[selectedIndex];
          openWorkspace(item.workspaceId, item.targetTab);
          setCommandPaletteOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isCommandPaletteOpen,
    flatResults,
    selectedIndex,
    query,
    openWorkspace,
    setCommandPaletteOpen,
  ]);

  const handleSelect = (item: GlobalSearchResult) => {
    if (query.trim()) {
      setRecentSearches(saveRecentSearchTerm(query));
    }
    openWorkspace(item.workspaceId, item.targetTab);
    setCommandPaletteOpen(false);
  };

  return (
    <AnimatePresence>
      {isCommandPaletteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center sm:pt-[12vh] p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Global search command palette"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setCommandPaletteOpen(false)}
            className="fixed inset-0 bg-black/65"
          />

          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex h-full w-full flex-col overflow-hidden bg-[var(--bg-surface)] sm:h-auto sm:max-h-[75vh] sm:max-w-xl sm:rounded-xl sm:border sm:border-[var(--border-hairline)] sm:shadow-2xl"
          >
            {/* Search input row */}
            <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] px-4 py-3.5">
              <Search size={18} className="shrink-0 text-[var(--text-muted)]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search workspaces, tasks, checklists, notes, milestones..."
                aria-label="Search across READYROOM"
                className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus-visible:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setCommandPaletteOpen(false)}
                aria-label="Close search"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
              >
                <X size={16} />
              </button>
            </div>

            {/* Results / Quick Jumps */}
            <div className="flex-1 overflow-y-auto p-3">
              {!query.trim() ? (
                <div className="space-y-4">
                  {recentSearches.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between px-2 pb-1.5">
                        <p className="text-xs font-medium text-[var(--text-muted)]">
                          Recent Searches
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            clearRecentSearches();
                            setRecentSearches([]);
                          }}
                          className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                        >
                          Clear
                        </button>
                      </div>
                      <div className="space-y-0.5">
                        {recentSearches.map((term) => (
                          <div
                            key={term}
                            className="flex items-center justify-between gap-2 rounded-lg hover:bg-[var(--bg-surface-subtle)] transition-colors pr-1.5"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setQuery(term);
                                setRecentSearches(saveRecentSearchTerm(term));
                                inputRef.current?.focus();
                              }}
                              className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-left text-sm text-[var(--text-primary)]"
                            >
                              <Clock
                                size={14}
                                className="shrink-0 text-[var(--text-muted)]"
                              />
                              <span className="truncate">{term}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setRecentSearches(removeRecentSearchTerm(term))
                              }
                              aria-label={`Remove recent search "${term}"`}
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="px-2 pb-1.5 text-xs font-medium text-[var(--text-muted)]">
                      Quick Jump
                    </p>
                    <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCommandPaletteOpen(false);
                          openCreateWizard();
                        }}
                        className="flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors"
                      >
                        <span>Create new workspace</span>
                        <span className="font-mono-num text-xs text-[var(--accent)]">New</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActivePage('upcoming');
                          setCommandPaletteOpen(false);
                        }}
                        className="flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors"
                      >
                        <span>View upcoming deadlines</span>
                        <span className="text-xs text-[var(--text-muted)]">Schedule</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActivePage('tasks');
                          setCommandPaletteOpen(false);
                        }}
                        className="flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors"
                      >
                        <span>Browse all tasks</span>
                        <span className="text-xs text-[var(--text-muted)]">Tasks</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActivePage('templates');
                          setCommandPaletteOpen(false);
                        }}
                        className="flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors"
                      >
                        <span>Explore template library</span>
                        <span className="text-xs text-[var(--text-muted)]">Templates</span>
                      </button>
                    </div>
                  </div>

                  {dataset.workspaces.filter((w) => !w.archived).length > 0 && (
                    <div>
                      <p className="px-2 pb-1.5 text-xs font-medium text-[var(--text-muted)]">
                        Active Workspaces
                      </p>
                      <div className="space-y-1">
                        {dataset.workspaces
                          .filter((w) => !w.archived)
                          .slice(0, 5)
                          .map((ws) => (
                            <button
                              key={ws.id}
                              type="button"
                              onClick={() => {
                                openWorkspace(ws.id, 'overview');
                                setCommandPaletteOpen(false);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors"
                            >
                              <span className="truncate font-medium">{ws.name}</span>
                              <span className="ml-3 shrink-0 text-xs text-[var(--text-muted)]">
                                Open
                              </span>
                            </button>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : flatResults.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    No matching results for “{query}”
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Try searching a workspace title, task, packing item, note, or milestone.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {grouped.map((group) => {
                    const Icon = KIND_META[group.kind].icon;
                    return (
                      <div key={group.kind}>
                        <p className="px-2 pb-1.5 text-xs font-medium text-[var(--text-muted)]">
                          {group.label}
                        </p>
                        <div className="space-y-0.5">
                          {group.items.map((item) => {
                            const flatIdx = flatResults.findIndex(
                              (r) => r.id === item.id && r.kind === item.kind
                            );
                            const isSelected = flatIdx === selectedIndex;
                            return (
                              <button
                                key={`${item.kind}-${item.id}`}
                                type="button"
                                onMouseEnter={() => setSelectedIndex(flatIdx)}
                                onClick={() => handleSelect(item)}
                                className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                                  isSelected
                                    ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]'
                                }`}
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <Icon
                                    size={15}
                                    className={
                                      isSelected
                                        ? 'shrink-0 text-[var(--accent)]'
                                        : 'shrink-0 text-[var(--text-muted)]'
                                    }
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-medium">
                                      {item.title}
                                    </p>
                                    <p className="truncate text-xs text-[var(--text-muted)]">
                                      {item.subtitle}
                                    </p>
                                  </div>
                                </div>
                                <span className="shrink-0 text-xs text-[var(--text-muted)]">
                                  Jump
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer hints */}
            <div className="hidden items-center justify-between border-t border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-4 py-2 text-xs text-[var(--text-muted)] sm:flex">
              <span>Navigate with ↑↓ · Open with Enter</span>
              <span>Esc to close</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
