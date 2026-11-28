import type {
  ChecklistItem,
  CurrencyCode,
  DateFormatPreference,
  ExpenseItem,
  GlobalSearchResult,
  NoteItem,
  ReadyroomDataset,
  TaskItem,
  TaskPriority,
  TimelineEntry,
  Workspace,
} from '../types/readyroom';
import { getTemplateById } from '../data/templates';

export interface WorkspaceStats {
  totalTasks: number;
  completedTasks: number;
  totalChecklist: number;
  completedChecklist: number;
  totalItems: number;
  completedItems: number;
  progressPercent: number;
  totalSpent: number;
  budgetRemaining: number | null;
  budgetPercent: number | null;
  upcomingCount: number;
}

export function calculateWorkspaceStats(
  workspace: Workspace,
  tasks: TaskItem[],
  checklists: ChecklistItem[],
  expenses: ExpenseItem[],
  timeline: TimelineEntry[],
  referenceDate: string = getTodayISO()
): WorkspaceStats {
  const wsTasks = tasks.filter((t) => t.workspaceId === workspace.id);
  const wsChecklist = checklists.filter((c) => c.workspaceId === workspace.id);
  const wsExpenses = expenses.filter((e) => e.workspaceId === workspace.id);
  const wsTimeline = timeline.filter((tl) => tl.workspaceId === workspace.id);

  const completedTasks = wsTasks.filter((t) => t.completed).length;
  const completedChecklist = wsChecklist.filter((c) => c.completed).length;

  const totalItems = wsTasks.length + wsChecklist.length;
  const completedItems = completedTasks + completedChecklist;
  const progressPercent = totalItems === 0 ? 0 : Math.round((completedItems / totalItems) * 100);

  const totalSpent = wsExpenses.reduce((sum, item) => sum + (Number.isFinite(item.amount) ? item.amount : 0), 0);
  const hasBudget = typeof workspace.budgetTotal === 'number' && workspace.budgetTotal > 0;
  const budgetRemaining = hasBudget ? (workspace.budgetTotal as number) - totalSpent : null;
  const budgetPercent = hasBudget
    ? Math.min(999, Math.round((totalSpent / (workspace.budgetTotal as number)) * 100))
    : null;

  const upcomingTasks = wsTasks.filter((t) => !t.completed && t.dueDate && t.dueDate >= referenceDate).length;
  const upcomingTimeline = wsTimeline.filter((tl) => !tl.completed && tl.date >= referenceDate).length;

  return {
    totalTasks: wsTasks.length,
    completedTasks,
    totalChecklist: wsChecklist.length,
    completedChecklist,
    totalItems,
    completedItems,
    progressPercent,
    totalSpent,
    budgetRemaining,
    budgetPercent,
    upcomingCount: upcomingTasks + upcomingTimeline,
  };
}

export function getTodayISO(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return getTodayISO(dt);
}

export function formatDisplayDate(
  isoDate: string | undefined,
  format: DateFormatPreference = 'medium'
): string {
  if (!isoDate) return 'No date';
  if (format === 'iso') return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(y, m - 1, d);
  if (format === 'short') {
    return dt.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: '2-digit' });
  }
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatRelativeTime(isoTimestamp: string, now: Date = new Date()): string {
  const then = new Date(isoTimestamp);
  if (Number.isNaN(then.getTime())) return 'Recently';
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return then.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const CURRENCY_LOCALE: Record<CurrencyCode, { locale: string; currency: string; symbolOverride?: string }> = {
  USD: { locale: 'en-US', currency: 'USD' },
  EUR: { locale: 'de-DE', currency: 'EUR' },
  GBP: { locale: 'en-GB', currency: 'GBP' },
  INR: { locale: 'en-IN', currency: 'INR' },
  BDT: { locale: 'en-IN', currency: 'BDT', symbolOverride: '৳' },
  JPY: { locale: 'ja-JP', currency: 'JPY' },
  CAD: { locale: 'en-CA', currency: 'CAD' },
  AUD: { locale: 'en-AU', currency: 'AUD' },
};

export function formatCurrency(amount: number, currency: CurrencyCode = 'USD'): string {
  const cfg = CURRENCY_LOCALE[currency] ?? CURRENCY_LOCALE.USD;
  if (cfg.symbolOverride) {
    const abs = Math.abs(amount);
    const formattedNumber = new Intl.NumberFormat(cfg.locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(abs);
    return `${amount < 0 ? '-' : ''}${cfg.symbolOverride}${formattedNumber}`;
  }
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.currency,
    maximumFractionDigits: currency === 'JPY' ? 0 : 2,
  }).format(amount);
}

export const PRIORITY_ORDER: Record<TaskPriority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

export interface UpcomingItem {
  id: string;
  kind: 'task' | 'timeline' | 'deadline';
  title: string;
  date: string;
  time?: string;
  workspaceId: string;
  workspaceName: string;
  priority?: TaskPriority;
  overdue: boolean;
  daysUntil: number;
}

export function getUpcomingItems(
  workspaces: Workspace[],
  tasks: TaskItem[],
  timeline: TimelineEntry[],
  referenceDate: string = getTodayISO()
): UpcomingItem[] {
  const activeWsMap = new Map(workspaces.filter((w) => !w.archived).map((w) => [w.id, w]));
  const items: UpcomingItem[] = [];

  const diffDays = (targetISO: string): number => {
    const [y1, m1, d1] = referenceDate.split('-').map(Number);
    const [y2, m2, d2] = targetISO.split('-').map(Number);
    const a = new Date(y1, m1 - 1, d1).getTime();
    const b = new Date(y2, m2 - 1, d2).getTime();
    return Math.round((b - a) / 86400000);
  };

  for (const task of tasks) {
    if (task.completed || !task.dueDate) continue;
    const ws = activeWsMap.get(task.workspaceId);
    if (!ws) continue;
    const daysUntil = diffDays(task.dueDate);
    items.push({
      id: `task-${task.id}`,
      kind: 'task',
      title: task.title,
      date: task.dueDate,
      workspaceId: ws.id,
      workspaceName: ws.name,
      priority: task.priority,
      overdue: daysUntil < 0,
      daysUntil,
    });
  }

  for (const entry of timeline) {
    if (entry.completed || !entry.date) continue;
    const ws = activeWsMap.get(entry.workspaceId);
    if (!ws) continue;
    const daysUntil = diffDays(entry.date);
    items.push({
      id: `tl-${entry.id}`,
      kind: 'timeline',
      title: entry.title,
      date: entry.date,
      time: entry.time,
      workspaceId: ws.id,
      workspaceName: ws.name,
      overdue: daysUntil < 0,
      daysUntil,
    });
  }

  for (const ws of activeWsMap.values()) {
    if (!ws.deadline) continue;
    const daysUntil = diffDays(ws.deadline);
    items.push({
      id: `ws-${ws.id}`,
      kind: 'deadline',
      title: `${ws.name} deadline`,
      date: ws.deadline,
      workspaceId: ws.id,
      workspaceName: ws.name,
      overdue: daysUntil < 0,
      daysUntil,
    });
  }

  return items.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.time && b.time) return a.time.localeCompare(b.time);
    if (a.time) return -1;
    if (b.time) return 1;
    return a.title.localeCompare(b.title);
  });
}

export function searchAllData(
  query: string,
  workspaces: Workspace[],
  tasks: TaskItem[],
  checklists: ChecklistItem[],
  notes: NoteItem[],
  timeline: TimelineEntry[]
): GlobalSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const wsMap = new Map(workspaces.map((w) => [w.id, w]));
  const results: GlobalSearchResult[] = [];

  for (const ws of workspaces) {
    const tpl = getTemplateById(ws.templateId);
    if (
      ws.name.toLowerCase().includes(q) ||
      ws.description.toLowerCase().includes(q) ||
      tpl.name.toLowerCase().includes(q)
    ) {
      results.push({
        id: ws.id,
        kind: 'workspace',
        title: ws.name,
        subtitle: `${tpl.name}${ws.archived ? ' · Archived' : ''}`,
        workspaceId: ws.id,
        workspaceName: ws.name,
        targetTab: 'overview',
      });
    }
  }

  for (const task of tasks) {
    const ws = wsMap.get(task.workspaceId);
    if (!ws) continue;
    if (
      task.title.toLowerCase().includes(q) ||
      task.description.toLowerCase().includes(q) ||
      task.category.toLowerCase().includes(q)
    ) {
      results.push({
        id: task.id,
        kind: 'task',
        title: task.title,
        subtitle: `${ws.name} · ${task.category}${task.completed ? ' · Completed' : ''}`,
        workspaceId: ws.id,
        workspaceName: ws.name,
        targetTab: 'tasks',
      });
    }
  }

  for (const item of checklists) {
    const ws = wsMap.get(item.workspaceId);
    if (!ws) continue;
    if (item.title.toLowerCase().includes(q) || item.group.toLowerCase().includes(q)) {
      results.push({
        id: item.id,
        kind: 'checklist',
        title: item.title,
        subtitle: `${ws.name} · ${item.group}`,
        workspaceId: ws.id,
        workspaceName: ws.name,
        targetTab: 'checklist',
      });
    }
  }

  for (const note of notes) {
    const ws = wsMap.get(note.workspaceId);
    if (!ws) continue;
    if (note.title.toLowerCase().includes(q) || note.content.toLowerCase().includes(q)) {
      results.push({
        id: note.id,
        kind: 'note',
        title: note.title || 'Untitled Note',
        subtitle: `${ws.name} · Note`,
        workspaceId: ws.id,
        workspaceName: ws.name,
        targetTab: 'notes',
      });
    }
  }

  for (const entry of timeline) {
    const ws = wsMap.get(entry.workspaceId);
    if (!ws) continue;
    if (
      entry.title.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q) ||
      (entry.locationOrContext && entry.locationOrContext.toLowerCase().includes(q))
    ) {
      results.push({
        id: entry.id,
        kind: 'timeline',
        title: entry.title,
        subtitle: `${ws.name} · ${entry.date}`,
        workspaceId: ws.id,
        workspaceName: ws.name,
        targetTab: 'timeline',
      });
    }
  }

  return results.slice(0, 40);
}

export function validateBackupDataset(
  input: unknown
): { valid: true; data: ReadyroomDataset } | { valid: false; error: string } {
  if (!input || typeof input !== 'object') {
    return { valid: false, error: 'Backup file must contain a valid JSON object.' };
  }
  const obj = input as Record<string, unknown>;
  if (typeof obj.version !== 'number') {
    return { valid: false, error: 'Missing or invalid backup schema version.' };
  }
  const requiredArrays = ['workspaces', 'tasks', 'checklists', 'timeline', 'expenses', 'notes'] as const;
  for (const key of requiredArrays) {
    if (!Array.isArray(obj[key])) {
      return { valid: false, error: `Invalid backup format: "${key}" must be a list.` };
    }
  }
  for (const ws of obj.workspaces as Array<Record<string, unknown>>) {
    if (!ws || typeof ws.id !== 'string' || typeof ws.name !== 'string') {
      return { valid: false, error: 'Invalid workspace record detected in backup file.' };
    }
  }
  const activities = Array.isArray(obj.activities) ? obj.activities : [];
  return {
    valid: true,
    data: {
      version: obj.version,
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : undefined,
      workspaces: obj.workspaces as Workspace[],
      tasks: obj.tasks as TaskItem[],
      checklists: obj.checklists as ChecklistItem[],
      timeline: obj.timeline as TimelineEntry[],
      expenses: obj.expenses as ExpenseItem[],
      notes: obj.notes as NoteItem[],
      activities: activities as ReadyroomDataset['activities'],
    },
  };
}

export function getGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export interface TaskTrendPoint {
  date: string;
  label: string;
  shortLabel: string;
  completed: number;
}

export function calculateTaskCompletionTrend(
  tasks: TaskItem[],
  workspaces: Workspace[],
  referenceDate: string = getTodayISO()
): TaskTrendPoint[] {
  const activeWsIds = new Set(workspaces.filter((w) => !w.archived).map((w) => w.id));
  const countsByDate = new Map<string, number>();

  for (let offset = -6; offset <= 0; offset++) {
    countsByDate.set(addDaysISO(referenceDate, offset), 0);
  }

  for (const task of tasks) {
    if (!task.completed || !activeWsIds.has(task.workspaceId)) continue;
    const parsed = new Date(task.updatedAt);
    const localDay = Number.isNaN(parsed.getTime())
      ? task.updatedAt.slice(0, 10)
      : getTodayISO(parsed);
    if (countsByDate.has(localDay)) {
      countsByDate.set(localDay, (countsByDate.get(localDay) ?? 0) + 1);
    }
  }

  const points: TaskTrendPoint[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const iso = addDaysISO(referenceDate, offset);
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    const label = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const shortLabel =
      offset === 0
        ? 'Today'
        : dt.toLocaleDateString('en-US', { weekday: 'short' });
    points.push({
      date: iso,
      label,
      shortLabel,
      completed: countsByDate.get(iso) ?? 0,
    });
  }

  return points;
}

export function sortTasksByCustomOrder(tasks: TaskItem[]): TaskItem[] {
  return [...tasks].sort((a, b) => {
    const aOrder = typeof a.order === 'number' ? a.order : Number.MAX_SAFE_INTEGER;
    const bOrder = typeof b.order === 'number' ? b.order : Number.MAX_SAFE_INTEGER;
    if (aOrder !== bOrder) return aOrder - bOrder;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function reorderWorkspaceTaskList(
  allTasks: TaskItem[],
  workspaceId: string,
  orderedVisibleIds: string[],
  draggedId: string,
  targetId: string
): TaskItem[] {
  if (draggedId === targetId) return allTasks;

  const wsTasks = sortTasksByCustomOrder(
    allTasks.filter((t) => t.workspaceId === workspaceId)
  );
  const wsTaskMap = new Map(wsTasks.map((t) => [t.id, t]));

  if (!wsTaskMap.has(draggedId) || !wsTaskMap.has(targetId)) {
    return allTasks;
  }

  const visibleFiltered = orderedVisibleIds.filter((id) => wsTaskMap.has(id));
  const fromIdx = visibleFiltered.indexOf(draggedId);
  const toIdx = visibleFiltered.indexOf(targetId);
  if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) {
    return allTasks;
  }

  const nextVisible = [...visibleFiltered];
  const [moved] = nextVisible.splice(fromIdx, 1);
  nextVisible.splice(toIdx, 0, moved);

  const visibleSet = new Set(nextVisible);
  const hiddenIds = wsTasks.filter((t) => !visibleSet.has(t.id)).map((t) => t.id);
  const finalWsOrderIds = [...nextVisible, ...hiddenIds];

  const orderById = new Map<string, number>();
  finalWsOrderIds.forEach((id, index) => {
    orderById.set(id, index);
  });

  return allTasks.map((task) => {
    if (task.workspaceId !== workspaceId) return task;
    const nextOrder = orderById.get(task.id);
    return typeof nextOrder === 'number' ? { ...task, order: nextOrder } : task;
  });
}
