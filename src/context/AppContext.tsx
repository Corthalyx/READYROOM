import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getTemplateById } from '../data/templates';
import {
  DEFAULT_PREFERENCES,
  deleteStoreRecord,
  loadDataset,
  loadPreferences,
  putStoreRecord,
  resetAllData,
  savePreferences,
  writeFullDataset,
} from '../services/storage';
import type {
  ActivityEntry,
  AppPageId,
  ChecklistItem,
  ExpenseItem,
  NoteItem,
  ReadyroomDataset,
  TaskItem,
  TaskPriority,
  TaskStatus,
  TimelineEntry,
  UserPreferences,
  Workspace,
  WorkspaceModuleId,
  WorkspaceTemplateId,
} from '../types/readyroom';
import { reorderWorkspaceTaskList } from '../utils/calculations';

export interface ToastMessage {
  id: string;
  title: string;
  tone: 'success' | 'error' | 'info';
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
}

export interface CreateWorkspaceInput {
  name: string;
  description: string;
  templateId: WorkspaceTemplateId;
  icon: Workspace['icon'];
  accentColor: Workspace['accentColor'];
  startDate?: string;
  deadline?: string;
  budgetTotal?: number;
  enabledModules: WorkspaceModuleId[];
  includeStarterItems: boolean;
}

interface AppContextValue {
  isLoading: boolean;
  dataset: ReadyroomDataset;
  preferences: UserPreferences;
  activePage: AppPageId;
  activeWorkspaceId: string | null;
  activeWorkspaceTab: WorkspaceModuleId;
  isCommandPaletteOpen: boolean;
  wizardOpen: boolean;
  wizardInitialTemplate: WorkspaceTemplateId | null;
  editingWorkspace: Workspace | null;
  toasts: ToastMessage[];
  confirmState: ConfirmOptions | null;

  setActivePage: (page: AppPageId) => void;
  openWorkspace: (workspaceId: string, tab?: WorkspaceModuleId) => void;
  setActiveWorkspaceTab: (tab: WorkspaceModuleId) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  openCreateWizard: (templateId?: WorkspaceTemplateId) => void;
  openEditWorkspace: (workspace: Workspace) => void;
  closeWizard: () => void;

  updatePreferences: (patch: Partial<UserPreferences>) => void;
  addToast: (title: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  requestConfirm: (options: ConfirmOptions) => void;
  closeConfirm: () => void;

  createWorkspace: (input: CreateWorkspaceInput) => Promise<Workspace>;
  updateWorkspace: (id: string, patch: Partial<Workspace>) => Promise<void>;
  toggleArchiveWorkspace: (id: string) => Promise<void>;
  deleteWorkspace: (id: string) => Promise<void>;

  createTask: (
    workspaceId: string,
    input: {
      title: string;
      description?: string;
      priority: TaskPriority;
      status?: TaskStatus;
      dueDate?: string;
      category: string;
    }
  ) => Promise<TaskItem>;
  updateTask: (id: string, patch: Partial<TaskItem>) => Promise<void>;
  toggleTaskComplete: (id: string) => Promise<void>;
  reorderWorkspaceTasks: (
    workspaceId: string,
    orderedVisibleIds: string[],
    draggedId: string,
    targetId: string
  ) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  createChecklistItem: (workspaceId: string, title: string, group: string) => Promise<void>;
  updateChecklistItem: (id: string, patch: Partial<ChecklistItem>) => Promise<void>;
  toggleChecklistItem: (id: string) => Promise<void>;
  deleteChecklistItem: (id: string) => Promise<void>;

  createTimelineEntry: (
    workspaceId: string,
    input: Omit<TimelineEntry, 'id' | 'workspaceId' | 'createdAt'>
  ) => Promise<void>;
  updateTimelineEntry: (id: string, patch: Partial<TimelineEntry>) => Promise<void>;
  deleteTimelineEntry: (id: string) => Promise<void>;

  createExpense: (
    workspaceId: string,
    input: Omit<ExpenseItem, 'id' | 'workspaceId' | 'createdAt'>
  ) => Promise<void>;
  updateExpense: (id: string, patch: Partial<ExpenseItem>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;

  createNote: (workspaceId: string, title: string, content: string) => Promise<NoteItem>;
  updateNote: (id: string, patch: Partial<NoteItem>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;

  importDataset: (data: ReadyroomDataset) => Promise<void>;
  resetWorkspaceData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const EMPTY_DATASET: ReadyroomDataset = {
  version: 1,
  workspaces: [],
  tasks: [],
  checklists: [],
  timeline: [],
  expenses: [],
  notes: [],
  activities: [],
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [dataset, setDataset] = useState<ReadyroomDataset>(EMPTY_DATASET);
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [activePage, setActivePageState] = useState<AppPageId>('overview');
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<WorkspaceModuleId>('overview');
  const [isCommandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardInitialTemplate, setWizardInitialTemplate] = useState<WorkspaceTemplateId | null>(null);
  const [editingWorkspace, setEditingWorkspace] = useState<Workspace | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);

  const addToast = useCallback((title: string, tone: ToastMessage['tone'] = 'success') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-1), { id, title, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Load IndexedDB dataset on mount
  useEffect(() => {
    let active = true;
    loadDataset()
      .then((data) => {
        if (active) {
          setDataset(data);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setIsLoading(false);
          addToast('Local storage unavailable; running in session memory.', 'error');
        }
      });
    return () => {
      active = false;
    };
  }, [addToast]);

  // Apply theme & accent color to documentElement
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = (isDark: boolean) => {
      root.classList.toggle('dark', isDark);
    };

    root.setAttribute('data-accent', preferences.accentColor);
    root.setAttribute('data-density', preferences.density);

    if (preferences.theme === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      applyTheme(media.matches);
      const handler = (e: MediaQueryListEvent) => applyTheme(e.matches);
      media.addEventListener('change', handler);
      return () => media.removeEventListener('change', handler);
    } else {
      applyTheme(preferences.theme === 'dark');
    }
  }, [preferences.theme, preferences.accentColor, preferences.density]);

  // Global Cmd/Ctrl + K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const recordActivity = useCallback(
    (
      workspaceId: string,
      workspaceName: string,
      action: ActivityEntry['action'],
      label: string
    ) => {
      const entry: ActivityEntry = {
        id: makeId('act'),
        workspaceId,
        workspaceName,
        action,
        label,
        timestamp: new Date().toISOString(),
      };
      setDataset((prev) => ({
        ...prev,
        activities: [entry, ...prev.activities].slice(0, 60),
      }));
      void putStoreRecord('activities', entry);
    },
    []
  );

  const touchWorkspace = useCallback((workspaceId: string) => {
    const nowIso = new Date().toISOString();
    setDataset((prev) => {
      const ws = prev.workspaces.find((w) => w.id === workspaceId);
      if (!ws) return prev;
      const updated = { ...ws, updatedAt: nowIso };
      void putStoreRecord('workspaces', updated);
      return {
        ...prev,
        workspaces: prev.workspaces.map((w) => (w.id === workspaceId ? updated : w)),
      };
    });
  }, []);

  const scrollViewportToTop = useCallback(() => {
    const scrollContainer = document.getElementById('readyroom-main-scroll');
    if (scrollContainer) {
      scrollContainer.scrollTo({ top: 0, behavior: 'auto' });
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const setActivePage = useCallback((page: AppPageId) => {
    setActivePageState(page);
    if (page !== 'workspace-detail') {
      setActiveWorkspaceId(null);
    }
    scrollViewportToTop();
  }, [scrollViewportToTop]);

  const openWorkspace = useCallback((workspaceId: string, tab: WorkspaceModuleId = 'overview') => {
    setActiveWorkspaceId(workspaceId);
    setActiveWorkspaceTab(tab);
    setActivePageState('workspace-detail');
    scrollViewportToTop();
  }, [scrollViewportToTop]);

  const openCreateWizard = useCallback((templateId?: WorkspaceTemplateId) => {
    setEditingWorkspace(null);
    setWizardInitialTemplate(templateId ?? null);
    setWizardOpen(true);
  }, []);

  const openEditWorkspace = useCallback((workspace: Workspace) => {
    setEditingWorkspace(workspace);
    setWizardInitialTemplate(workspace.templateId);
    setWizardOpen(true);
  }, []);

  const closeWizard = useCallback(() => {
    setWizardOpen(false);
    setEditingWorkspace(null);
    setWizardInitialTemplate(null);
  }, []);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next = { ...DEFAULT_PREFERENCES, ...prev, ...patch };
      savePreferences(next);
      return next;
    });
  }, []);

  const requestConfirm = useCallback((options: ConfirmOptions) => {
    setConfirmState(options);
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmState(null);
  }, []);

  const createWorkspace = useCallback(
    async (input: CreateWorkspaceInput): Promise<Workspace> => {
      const nowIso = new Date().toISOString();
      const tpl = getTemplateById(input.templateId);
      const workspace: Workspace = {
        id: makeId('ws'),
        name: input.name.trim(),
        description: input.description.trim(),
        templateId: input.templateId,
        icon: input.icon,
        accentColor: input.accentColor,
        startDate: input.startDate || undefined,
        deadline: input.deadline || undefined,
        budgetTotal:
          typeof input.budgetTotal === 'number' && input.budgetTotal > 0
            ? input.budgetTotal
            : undefined,
        enabledModules: input.enabledModules.includes('overview')
          ? input.enabledModules
          : ['overview', ...input.enabledModules],
        archived: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const newTasks: TaskItem[] = [];
      const newChecklists: ChecklistItem[] = [];
      const newNotes: NoteItem[] = [];

      if (input.includeStarterItems) {
        tpl.starterTasks.forEach((st, idx) => {
          newTasks.push({
            id: makeId(`task${idx}`),
            workspaceId: workspace.id,
            title: st.title,
            description: '',
            priority: st.priority,
            status: 'todo',
            completed: false,
            category: st.category,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        });

        tpl.starterChecklist.forEach((sc, idx) => {
          newChecklists.push({
            id: makeId(`chk${idx}`),
            workspaceId: workspace.id,
            title: sc.title,
            group: sc.group,
            completed: false,
            createdAt: nowIso,
          });
        });

        newNotes.push({
          id: makeId('note'),
          workspaceId: workspace.id,
          title: tpl.starterNoteTitle,
          content: tpl.starterNoteContent,
          pinned: true,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }

      const activity: ActivityEntry = {
        id: makeId('act'),
        workspaceId: workspace.id,
        workspaceName: workspace.name,
        action: 'workspace_created',
        label: `Created ${tpl.name.toLowerCase()} workspace "${workspace.name}"`,
        timestamp: nowIso,
      };

      setDataset((prev) => ({
        ...prev,
        workspaces: [workspace, ...prev.workspaces],
        tasks: [...newTasks, ...prev.tasks],
        checklists: [...newChecklists, ...prev.checklists],
        notes: [...newNotes, ...prev.notes],
        activities: [activity, ...prev.activities].slice(0, 60),
      }));

      await Promise.all([
        putStoreRecord('workspaces', workspace),
        ...newTasks.map((t) => putStoreRecord('tasks', t)),
        ...newChecklists.map((c) => putStoreRecord('checklists', c)),
        ...newNotes.map((n) => putStoreRecord('notes', n)),
        putStoreRecord('activities', activity),
      ]);

      addToast(`Created "${workspace.name}"`);
      openWorkspace(workspace.id, 'overview');
      return workspace;
    },
    [addToast, openWorkspace]
  );

  const updateWorkspace = useCallback(
    async (id: string, patch: Partial<Workspace>) => {
      const existing = dataset.workspaces.find((w) => w.id === id);
      if (!existing) return;
      const updated: Workspace = {
        ...existing,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      setDataset((prev) => ({
        ...prev,
        workspaces: prev.workspaces.map((w) => (w.id === id ? updated : w)),
      }));
      await putStoreRecord('workspaces', updated);
      recordActivity(updated.id, updated.name, 'workspace_updated', `Updated "${updated.name}"`);
      addToast('Workspace details saved');
    },
    [addToast, dataset.workspaces, recordActivity]
  );

  const toggleArchiveWorkspace = useCallback(
    async (id: string) => {
      const existing = dataset.workspaces.find((w) => w.id === id);
      if (!existing) return;
      const archived = !existing.archived;
      const updated: Workspace = {
        ...existing,
        archived,
        updatedAt: new Date().toISOString(),
      };
      setDataset((prev) => ({
        ...prev,
        workspaces: prev.workspaces.map((w) => (w.id === id ? updated : w)),
      }));
      await putStoreRecord('workspaces', updated);
      recordActivity(
        updated.id,
        updated.name,
        archived ? 'workspace_archived' : 'workspace_restored',
        archived ? `Archived "${updated.name}"` : `Restored "${updated.name}" from archive`
      );
      addToast(archived ? `Archived "${updated.name}"` : `Restored "${updated.name}"`);
    },
    [addToast, dataset.workspaces, recordActivity]
  );

  const deleteWorkspace = useCallback(
    async (id: string) => {
      const target = dataset.workspaces.find((w) => w.id === id);
      const taskIds = dataset.tasks.filter((t) => t.workspaceId === id).map((t) => t.id);
      const checklistIds = dataset.checklists.filter((c) => c.workspaceId === id).map((c) => c.id);
      const timelineIds = dataset.timeline.filter((tl) => tl.workspaceId === id).map((tl) => tl.id);
      const expenseIds = dataset.expenses.filter((e) => e.workspaceId === id).map((e) => e.id);
      const noteIds = dataset.notes.filter((n) => n.workspaceId === id).map((n) => n.id);

      setDataset((prev) => ({
        ...prev,
        workspaces: prev.workspaces.filter((w) => w.id !== id),
        tasks: prev.tasks.filter((t) => t.workspaceId !== id),
        checklists: prev.checklists.filter((c) => c.workspaceId !== id),
        timeline: prev.timeline.filter((tl) => tl.workspaceId !== id),
        expenses: prev.expenses.filter((e) => e.workspaceId !== id),
        notes: prev.notes.filter((n) => n.workspaceId !== id),
      }));

      await Promise.all([
        deleteStoreRecord('workspaces', id),
        ...taskIds.map((tid) => deleteStoreRecord('tasks', tid)),
        ...checklistIds.map((cid) => deleteStoreRecord('checklists', cid)),
        ...timelineIds.map((tlid) => deleteStoreRecord('timeline', tlid)),
        ...expenseIds.map((eid) => deleteStoreRecord('expenses', eid)),
        ...noteIds.map((nid) => deleteStoreRecord('notes', nid)),
      ]);

      if (activeWorkspaceId === id) {
        setActivePage('workspaces');
      }
      if (target) {
        addToast(`Deleted "${target.name}"`, 'info');
      }
    },
    [activeWorkspaceId, addToast, dataset, setActivePage]
  );

  const createTask = useCallback(
    async (
      workspaceId: string,
      input: {
        title: string;
        description?: string;
        priority: TaskPriority;
        status?: TaskStatus;
        dueDate?: string;
        category: string;
      }
    ): Promise<TaskItem> => {
      const nowIso = new Date().toISOString();
      const status = input.status ?? 'todo';
      const existingWsTasks = dataset.tasks.filter((t) => t.workspaceId === workspaceId);
      const minOrder = existingWsTasks.reduce((min, t) => {
        if (typeof t.order === 'number' && t.order < min) return t.order;
        return min;
      }, 0);
      const task: TaskItem = {
        id: makeId('task'),
        workspaceId,
        title: input.title.trim(),
        description: (input.description ?? '').trim(),
        priority: input.priority,
        status,
        completed: status === 'done',
        dueDate: input.dueDate || undefined,
        category: input.category || 'General',
        order: minOrder - 1,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setDataset((prev) => ({
        ...prev,
        tasks: [task, ...prev.tasks],
      }));
      await putStoreRecord('tasks', task);
      touchWorkspace(workspaceId);
      const wsName = dataset.workspaces.find((w) => w.id === workspaceId)?.name ?? 'Workspace';
      recordActivity(workspaceId, wsName, 'task_created', `Added task "${task.title}"`);
      return task;
    },
    [dataset.tasks, dataset.workspaces, recordActivity, touchWorkspace]
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<TaskItem>) => {
      const existing = dataset.tasks.find((t) => t.id === id);
      if (!existing) return;
      const nextStatus: TaskStatus =
        patch.status ?? (patch.completed !== undefined ? (patch.completed ? 'done' : 'todo') : existing.status);
      const nextCompleted =
        patch.completed !== undefined ? patch.completed : nextStatus === 'done';
      const updated: TaskItem = {
        ...existing,
        ...patch,
        status: nextStatus,
        completed: nextCompleted,
        updatedAt: new Date().toISOString(),
      };
      setDataset((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? updated : t)),
      }));
      await putStoreRecord('tasks', updated);
      touchWorkspace(existing.workspaceId);
      if (!existing.completed && updated.completed) {
        const wsName = dataset.workspaces.find((w) => w.id === existing.workspaceId)?.name ?? 'Workspace';
        recordActivity(existing.workspaceId, wsName, 'task_completed', `Completed "${updated.title}"`);
      }
    },
    [dataset.tasks, dataset.workspaces, recordActivity, touchWorkspace]
  );

  const toggleTaskComplete = useCallback(
    async (id: string) => {
      const existing = dataset.tasks.find((t) => t.id === id);
      if (!existing) return;
      const nextCompleted = !existing.completed;
      await updateTask(id, {
        completed: nextCompleted,
        status: nextCompleted ? 'done' : 'todo',
      });
    },
    [dataset.tasks, updateTask]
  );

  const reorderWorkspaceTasks = useCallback(
    async (
      workspaceId: string,
      orderedVisibleIds: string[],
      draggedId: string,
      targetId: string
    ) => {
      const nextTasks = reorderWorkspaceTaskList(
        dataset.tasks,
        workspaceId,
        orderedVisibleIds,
        draggedId,
        targetId
      );
      if (nextTasks === dataset.tasks) return;
      setDataset((prev) => ({
        ...prev,
        tasks: reorderWorkspaceTaskList(
          prev.tasks,
          workspaceId,
          orderedVisibleIds,
          draggedId,
          targetId
        ),
      }));
      const changed = nextTasks.filter((t) => t.workspaceId === workspaceId);
      await Promise.all(changed.map((t) => putStoreRecord('tasks', t)));
      touchWorkspace(workspaceId);
    },
    [dataset.tasks, touchWorkspace]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const existing = dataset.tasks.find((t) => t.id === id);
      setDataset((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
      }));
      await deleteStoreRecord('tasks', id);
      if (existing) touchWorkspace(existing.workspaceId);
    },
    [dataset.tasks, touchWorkspace]
  );

  const createChecklistItem = useCallback(
    async (workspaceId: string, title: string, group: string) => {
      const item: ChecklistItem = {
        id: makeId('chk'),
        workspaceId,
        title: title.trim(),
        group: group.trim() || 'General',
        completed: false,
        createdAt: new Date().toISOString(),
      };
      setDataset((prev) => ({
        ...prev,
        checklists: [...prev.checklists, item],
      }));
      await putStoreRecord('checklists', item);
      touchWorkspace(workspaceId);
    },
    [touchWorkspace]
  );

  const updateChecklistItem = useCallback(
    async (id: string, patch: Partial<ChecklistItem>) => {
      const existing = dataset.checklists.find((c) => c.id === id);
      if (!existing) return;
      const updated = { ...existing, ...patch };
      setDataset((prev) => ({
        ...prev,
        checklists: prev.checklists.map((c) => (c.id === id ? updated : c)),
      }));
      await putStoreRecord('checklists', updated);
      touchWorkspace(existing.workspaceId);
    },
    [dataset.checklists, touchWorkspace]
  );

  const toggleChecklistItem = useCallback(
    async (id: string) => {
      const existing = dataset.checklists.find((c) => c.id === id);
      if (!existing) return;
      const updated = { ...existing, completed: !existing.completed };
      setDataset((prev) => ({
        ...prev,
        checklists: prev.checklists.map((c) => (c.id === id ? updated : c)),
      }));
      await putStoreRecord('checklists', updated);
      touchWorkspace(existing.workspaceId);
      if (updated.completed) {
        const wsName = dataset.workspaces.find((w) => w.id === existing.workspaceId)?.name ?? 'Workspace';
        recordActivity(
          existing.workspaceId,
          wsName,
          'checklist_completed',
          `Checked off "${updated.title}"`
        );
      }
    },
    [dataset.checklists, dataset.workspaces, recordActivity, touchWorkspace]
  );

  const deleteChecklistItem = useCallback(
    async (id: string) => {
      const existing = dataset.checklists.find((c) => c.id === id);
      setDataset((prev) => ({
        ...prev,
        checklists: prev.checklists.filter((c) => c.id !== id),
      }));
      await deleteStoreRecord('checklists', id);
      if (existing) touchWorkspace(existing.workspaceId);
    },
    [dataset.checklists, touchWorkspace]
  );

  const createTimelineEntry = useCallback(
    async (
      workspaceId: string,
      input: Omit<TimelineEntry, 'id' | 'workspaceId' | 'createdAt'>
    ) => {
      const entry: TimelineEntry = {
        ...input,
        id: makeId('tl'),
        workspaceId,
        createdAt: new Date().toISOString(),
      };
      setDataset((prev) => ({
        ...prev,
        timeline: [...prev.timeline, entry],
      }));
      await putStoreRecord('timeline', entry);
      touchWorkspace(workspaceId);
      const wsName = dataset.workspaces.find((w) => w.id === workspaceId)?.name ?? 'Workspace';
      recordActivity(workspaceId, wsName, 'milestone_added', `Scheduled "${entry.title}"`);
    },
    [dataset.workspaces, recordActivity, touchWorkspace]
  );

  const updateTimelineEntry = useCallback(
    async (id: string, patch: Partial<TimelineEntry>) => {
      const existing = dataset.timeline.find((tl) => tl.id === id);
      if (!existing) return;
      const updated = { ...existing, ...patch };
      setDataset((prev) => ({
        ...prev,
        timeline: prev.timeline.map((tl) => (tl.id === id ? updated : tl)),
      }));
      await putStoreRecord('timeline', updated);
      touchWorkspace(existing.workspaceId);
      if (!existing.completed && updated.completed) {
        const wsName = dataset.workspaces.find((w) => w.id === existing.workspaceId)?.name ?? 'Workspace';
        recordActivity(
          existing.workspaceId,
          wsName,
          'milestone_completed',
          `Completed "${updated.title}"`
        );
      }
    },
    [dataset.timeline, dataset.workspaces, recordActivity, touchWorkspace]
  );

  const deleteTimelineEntry = useCallback(
    async (id: string) => {
      const existing = dataset.timeline.find((tl) => tl.id === id);
      setDataset((prev) => ({
        ...prev,
        timeline: prev.timeline.filter((tl) => tl.id !== id),
      }));
      await deleteStoreRecord('timeline', id);
      if (existing) touchWorkspace(existing.workspaceId);
    },
    [dataset.timeline, touchWorkspace]
  );

  const createExpense = useCallback(
    async (
      workspaceId: string,
      input: Omit<ExpenseItem, 'id' | 'workspaceId' | 'createdAt'>
    ) => {
      const item: ExpenseItem = {
        ...input,
        id: makeId('exp'),
        workspaceId,
        createdAt: new Date().toISOString(),
      };
      setDataset((prev) => ({
        ...prev,
        expenses: [item, ...prev.expenses],
      }));
      await putStoreRecord('expenses', item);
      touchWorkspace(workspaceId);
      const wsName = dataset.workspaces.find((w) => w.id === workspaceId)?.name ?? 'Workspace';
      recordActivity(workspaceId, wsName, 'expense_added', `Logged expense "${item.title}"`);
    },
    [dataset.workspaces, recordActivity, touchWorkspace]
  );

  const updateExpense = useCallback(
    async (id: string, patch: Partial<ExpenseItem>) => {
      const existing = dataset.expenses.find((e) => e.id === id);
      if (!existing) return;
      const updated = { ...existing, ...patch };
      setDataset((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) => (e.id === id ? updated : e)),
      }));
      await putStoreRecord('expenses', updated);
      touchWorkspace(existing.workspaceId);
    },
    [dataset.expenses, touchWorkspace]
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      const existing = dataset.expenses.find((e) => e.id === id);
      setDataset((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== id),
      }));
      await deleteStoreRecord('expenses', id);
      if (existing) touchWorkspace(existing.workspaceId);
    },
    [dataset.expenses, touchWorkspace]
  );

  const createNote = useCallback(
    async (workspaceId: string, title: string, content: string): Promise<NoteItem> => {
      const nowIso = new Date().toISOString();
      const note: NoteItem = {
        id: makeId('note'),
        workspaceId,
        title: title.trim() || 'Untitled Note',
        content,
        pinned: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setDataset((prev) => ({
        ...prev,
        notes: [note, ...prev.notes],
      }));
      await putStoreRecord('notes', note);
      touchWorkspace(workspaceId);
      return note;
    },
    [touchWorkspace]
  );

  const updateNote = useCallback(
    async (id: string, patch: Partial<NoteItem>) => {
      const existing = dataset.notes.find((n) => n.id === id);
      if (!existing) return;
      const updated: NoteItem = {
        ...existing,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      setDataset((prev) => ({
        ...prev,
        notes: prev.notes.map((n) => (n.id === id ? updated : n)),
      }));
      await putStoreRecord('notes', updated);
      touchWorkspace(existing.workspaceId);
    },
    [dataset.notes, touchWorkspace]
  );

  const deleteNote = useCallback(
    async (id: string) => {
      const existing = dataset.notes.find((n) => n.id === id);
      setDataset((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== id),
      }));
      await deleteStoreRecord('notes', id);
      if (existing) touchWorkspace(existing.workspaceId);
    },
    [dataset.notes, touchWorkspace]
  );

  const importDataset = useCallback(
    async (data: ReadyroomDataset) => {
      await writeFullDataset(data, true);
      setDataset(data);
      setActivePage('overview');
      addToast('Backup imported successfully');
    },
    [addToast, setActivePage]
  );

  const resetWorkspaceData = useCallback(async () => {
    const next = await resetAllData();
    setDataset(next);
    setActivePage('overview');
    addToast('All workspace data cleared', 'info');
  }, [addToast, setActivePage]);

  const value = useMemo<AppContextValue>(
    () => ({
      isLoading,
      dataset,
      preferences,
      activePage,
      activeWorkspaceId,
      activeWorkspaceTab,
      isCommandPaletteOpen,
      wizardOpen,
      wizardInitialTemplate,
      editingWorkspace,
      toasts,
      confirmState,
      setActivePage,
      openWorkspace,
      setActiveWorkspaceTab,
      setCommandPaletteOpen,
      openCreateWizard,
      openEditWorkspace,
      closeWizard,
      updatePreferences,
      addToast,
      dismissToast,
      requestConfirm,
      closeConfirm,
      createWorkspace,
      updateWorkspace,
      toggleArchiveWorkspace,
      deleteWorkspace,
      createTask,
      updateTask,
      toggleTaskComplete,
      reorderWorkspaceTasks,
      deleteTask,
      createChecklistItem,
      updateChecklistItem,
      toggleChecklistItem,
      deleteChecklistItem,
      createTimelineEntry,
      updateTimelineEntry,
      deleteTimelineEntry,
      createExpense,
      updateExpense,
      deleteExpense,
      createNote,
      updateNote,
      deleteNote,
      importDataset,
      resetWorkspaceData,
    }),
    [
      isLoading,
      dataset,
      preferences,
      activePage,
      activeWorkspaceId,
      activeWorkspaceTab,
      isCommandPaletteOpen,
      wizardOpen,
      wizardInitialTemplate,
      editingWorkspace,
      toasts,
      confirmState,
      setActivePage,
      openWorkspace,
      setCommandPaletteOpen,
      openCreateWizard,
      openEditWorkspace,
      closeWizard,
      updatePreferences,
      addToast,
      dismissToast,
      requestConfirm,
      closeConfirm,
      createWorkspace,
      updateWorkspace,
      toggleArchiveWorkspace,
      deleteWorkspace,
      createTask,
      updateTask,
      toggleTaskComplete,
      reorderWorkspaceTasks,
      deleteTask,
      createChecklistItem,
      updateChecklistItem,
      toggleChecklistItem,
      deleteChecklistItem,
      createTimelineEntry,
      updateTimelineEntry,
      deleteTimelineEntry,
      createExpense,
      updateExpense,
      deleteExpense,
      createNote,
      updateNote,
      deleteNote,
      importDataset,
      resetWorkspaceData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
