import { useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CalendarClock,
  CheckSquare,
  Edit3,
  FileText,
  LayoutDashboard,
  ListChecks,
  SlidersHorizontal,
  Trash2,
  Wallet,
} from 'lucide-react';
import { WorkspaceIcon } from '../components/WorkspaceIcon';
import { WorkspaceBudgetTab } from '../components/workspace/WorkspaceBudgetTab';
import { WorkspaceChecklistTab } from '../components/workspace/WorkspaceChecklistTab';
import { WorkspaceNotesTab } from '../components/workspace/WorkspaceNotesTab';
import { WorkspaceOverviewTab } from '../components/workspace/WorkspaceOverviewTab';
import { WorkspaceTasksTab } from '../components/workspace/WorkspaceTasksTab';
import { WorkspaceTimelineTab } from '../components/workspace/WorkspaceTimelineTab';
import { useApp } from '../context/AppContext';
import { getTemplateById } from '../data/templates';
import type { WorkspaceModuleId } from '../types/readyroom';
import { formatDisplayDate, formatRelativeTime } from '../utils/calculations';

const MODULE_ICONS: Record<WorkspaceModuleId, typeof LayoutDashboard> = {
  overview: LayoutDashboard,
  tasks: CheckSquare,
  timeline: CalendarClock,
  checklist: ListChecks,
  budget: Wallet,
  notes: FileText,
};

const ALL_MODULE_IDS: WorkspaceModuleId[] = [
  'overview',
  'tasks',
  'timeline',
  'checklist',
  'budget',
  'notes',
];

export function WorkspaceDetailPage() {
  const {
    dataset,
    preferences,
    activeWorkspaceId,
    activeWorkspaceTab,
    setActiveWorkspaceTab,
    setActivePage,
    openEditWorkspace,
    updateWorkspace,
    toggleArchiveWorkspace,
    deleteWorkspace,
    requestConfirm,
  } = useApp();

  const [customizeOpen, setCustomizeOpen] = useState(false);

  const workspace = dataset.workspaces.find((w) => w.id === activeWorkspaceId);

  if (!workspace) {
    return (
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-14 px-6 text-center">
        <p className="font-display text-base font-semibold text-[var(--text-primary)]">
          Workspace not found
        </p>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          It may have been deleted or reset.
        </p>
        <button
          type="button"
          onClick={() => setActivePage('workspaces')}
          className="mt-4 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)]"
        >
          Back to My Workspaces
        </button>
      </div>
    );
  }

  const tpl = getTemplateById(workspace.templateId);
  const currentTab: WorkspaceModuleId = workspace.enabledModules.includes(activeWorkspaceTab)
    ? activeWorkspaceTab
    : 'overview';

  const toggleModule = async (modId: WorkspaceModuleId) => {
    if (modId === 'overview') return;
    const exists = workspace.enabledModules.includes(modId);
    const next = exists
      ? workspace.enabledModules.filter((m) => m !== modId)
      : [...workspace.enabledModules, modId];
    await updateWorkspace(workspace.id, { enabledModules: next });
    if (exists && currentTab === modId) {
      setActiveWorkspaceTab('overview');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 shadow-[var(--shadow-card)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => setActivePage(workspace.archived ? 'archive' : 'workspaces')}
            className="inline-flex items-center gap-1.5 self-start text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ArrowLeft size={14} />
            {workspace.archived ? 'Back to Archive' : 'Back to Workspaces'}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-1.5 sm:justify-end sm:gap-2">
            <button
              type="button"
              onClick={() => setCustomizeOpen((prev) => !prev)}
              className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap ${
                customizeOpen
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <SlidersHorizontal size={13} className="shrink-0" />
              <span>Modules</span>
            </button>
            <button
              type="button"
              onClick={() => openEditWorkspace(workspace)}
              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
            >
              <Edit3 size={13} className="shrink-0" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => toggleArchiveWorkspace(workspace.id)}
              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
            >
              {workspace.archived ? (
                <ArchiveRestore size={13} className="shrink-0" />
              ) : (
                <Archive size={13} className="shrink-0" />
              )}
              <span>{workspace.archived ? 'Restore' : 'Archive'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                requestConfirm({
                  title: `Delete "${workspace.name}"?`,
                  message:
                    'This permanently removes this workspace and all items inside it.',
                  confirmLabel: 'Delete Workspace',
                  destructive: true,
                  onConfirm: () => deleteWorkspace(workspace.id),
                })
              }
              aria-label={`Delete "${workspace.name}"`}
              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium text-rose-500 hover:bg-rose-500/10 transition-colors whitespace-nowrap"
            >
              <Trash2 size={13} className="shrink-0" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <WorkspaceIcon icon={workspace.icon} color={workspace.accentColor} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-[var(--text-muted)]">
                <span>{tpl.name}</span>
                <span aria-hidden="true">·</span>
                <span>Updated {formatRelativeTime(workspace.updatedAt)}</span>
                {workspace.deadline && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      Due {formatDisplayDate(workspace.deadline, preferences.dateFormat)}
                    </span>
                  </>
                )}
                {workspace.archived && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-500 font-medium">Archived</span>
                  </>
                )}
              </div>
              <h1 className="mt-1 font-display text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
                {workspace.name}
              </h1>
              {workspace.description && (
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {workspace.description}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Customize Modules Bar */}
        {customizeOpen && (
          <div className="mt-4 border-t border-[var(--border-hairline)] pt-3.5">
            <p className="text-xs font-medium text-[var(--text-secondary)] mb-2">
              Toggle visible modules for this workspace:
            </p>
            <div className="flex flex-wrap gap-2">
              {ALL_MODULE_IDS.map((modId) => {
                const enabled = workspace.enabledModules.includes(modId);
                return (
                  <button
                    key={modId}
                    type="button"
                    disabled={modId === 'overview'}
                    onClick={() => toggleModule(modId)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      enabled
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    } ${modId === 'overview' ? 'opacity-70 cursor-default' : ''}`}
                  >
                    {tpl.moduleLabels[modId]}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Contextual Navigation Tabs */}
        <nav
          aria-label="Workspace modules"
          className="mt-5 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-t border-[var(--border-hairline)] pt-3"
        >
          {ALL_MODULE_IDS.filter((m) => workspace.enabledModules.includes(m)).map((modId) => {
            const Icon = MODULE_ICONS[modId];
            const active = currentTab === modId;
            return (
              <button
                key={modId}
                type="button"
                onClick={() => setActiveWorkspaceTab(modId)}
                className={`inline-flex min-h-[36px] items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon size={14} />
                {tpl.moduleLabels[modId]}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Active Module Body */}
      {currentTab === 'overview' && (
        <WorkspaceOverviewTab
          workspace={workspace}
          onSelectTab={(t) => setActiveWorkspaceTab(t)}
        />
      )}
      {currentTab === 'tasks' && <WorkspaceTasksTab workspace={workspace} />}
      {currentTab === 'timeline' && <WorkspaceTimelineTab workspace={workspace} />}
      {currentTab === 'checklist' && <WorkspaceChecklistTab workspace={workspace} />}
      {currentTab === 'budget' && <WorkspaceBudgetTab workspace={workspace} />}
      {currentTab === 'notes' && <WorkspaceNotesTab workspace={workspace} />}
    </div>
  );
}
