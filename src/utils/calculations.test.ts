import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysISO,
  calculateTaskCompletionTrend,
  calculateWorkspaceStats,
  formatCurrency,
  getUpcomingItems,
  reorderWorkspaceTaskList,
  searchAllData,
  sortTasksByCustomOrder,
  validateBackupDataset,
} from './calculations';
import type {
  ChecklistItem,
  ExpenseItem,
  NoteItem,
  TaskItem,
  TimelineEntry,
  Workspace,
} from '../types/readyroom';

const sampleWorkspace: Workspace = {
  id: 'ws-1',
  name: 'Kyoto Autumn Trip',
  description: '7-day cultural itinerary and packing plan',
  templateId: 'trip',
  icon: 'plane',
  accentColor: 'sky',
  startDate: '2026-12-01',
  deadline: '2026-12-10',
  budgetTotal: 2000,
  enabledModules: ['overview', 'timeline', 'tasks', 'checklist', 'budget', 'notes'],
  archived: false,
  createdAt: '2026-11-28T09:00:00.000Z',
  updatedAt: '2026-11-28T09:00:00.000Z',
};

const sampleTasks: TaskItem[] = [
  {
    id: 't-1',
    workspaceId: 'ws-1',
    title: 'Book Shinkansen tickets',
    description: 'Tokyo to Kyoto morning express',
    priority: 'high',
    status: 'done',
    completed: true,
    dueDate: '2026-11-29',
    category: 'Transport',
    createdAt: '2026-11-28T09:00:00.000Z',
    updatedAt: '2026-11-28T09:00:00.000Z',
  },
  {
    id: 't-2',
    workspaceId: 'ws-1',
    title: 'Reserve ryokan dinner',
    description: 'Kaiseki menu confirmation',
    priority: 'urgent',
    status: 'todo',
    completed: false,
    dueDate: '2026-11-30',
    category: 'Bookings',
    createdAt: '2026-11-28T09:00:00.000Z',
    updatedAt: '2026-11-28T09:00:00.000Z',
  },
];

const sampleChecklists: ChecklistItem[] = [
  {
    id: 'c-1',
    workspaceId: 'ws-1',
    title: 'Passport',
    group: 'Essentials & Docs',
    completed: true,
    createdAt: '2026-11-28T09:00:00.000Z',
  },
  {
    id: 'c-2',
    workspaceId: 'ws-1',
    title: 'Camera battery charger',
    group: 'Tech & Chargers',
    completed: false,
    createdAt: '2026-11-28T09:00:00.000Z',
  },
];

const sampleExpenses: ExpenseItem[] = [
  {
    id: 'e-1',
    workspaceId: 'ws-1',
    title: 'JR Rail Pass',
    amount: 350,
    category: 'Flights & Rail',
    date: '2026-11-28',
    createdAt: '2026-11-28T09:00:00.000Z',
  },
  {
    id: 'e-2',
    workspaceId: 'ws-1',
    title: 'Hotel Deposit',
    amount: 450,
    category: 'Accommodation',
    date: '2026-11-28',
    createdAt: '2026-11-28T09:00:00.000Z',
  },
];

const sampleTimeline: TimelineEntry[] = [
  {
    id: 'tl-1',
    workspaceId: 'ws-1',
    title: 'Fushimi Inari Sunrise Walk',
    date: '2026-12-02',
    time: '06:30',
    locationOrContext: 'Kyoto',
    description: 'Arrive early before crowds',
    type: 'activity',
    completed: false,
    createdAt: '2026-11-28T09:00:00.000Z',
  },
];

const sampleNotes: NoteItem[] = [
  {
    id: 'n-1',
    workspaceId: 'ws-1',
    title: 'Transit Tips',
    content: 'Use ICOCA card on local Kyoto buses.',
    pinned: true,
    createdAt: '2026-11-28T09:00:00.000Z',
    updatedAt: '2026-11-28T09:00:00.000Z',
  },
];

test('calculateWorkspaceStats computes progress and budget accurately', () => {
  const stats = calculateWorkspaceStats(
    sampleWorkspace,
    sampleTasks,
    sampleChecklists,
    sampleExpenses,
    sampleTimeline,
    '2026-11-28'
  );
  assert.equal(stats.totalTasks, 2);
  assert.equal(stats.completedTasks, 1);
  assert.equal(stats.totalChecklist, 2);
  assert.equal(stats.completedChecklist, 1);
  assert.equal(stats.progressPercent, 50);
  assert.equal(stats.totalSpent, 800);
  assert.equal(stats.budgetRemaining, 1200);
  assert.equal(stats.budgetPercent, 40);
  assert.equal(stats.upcomingCount, 2);
});

test('getUpcomingItems orders tasks, timeline, and deadlines chronologically and marks overdue', () => {
  const overdueTask: TaskItem = {
    ...sampleTasks[1],
    id: 't-overdue',
    title: 'Overdue Visa Form',
    dueDate: '2026-11-26',
  };
  const upcoming = getUpcomingItems(
    [sampleWorkspace],
    [...sampleTasks, overdueTask],
    sampleTimeline,
    '2026-11-28'
  );
  assert.equal(upcoming[0].title, 'Overdue Visa Form');
  assert.equal(upcoming[0].overdue, true);
  assert.equal(upcoming[0].daysUntil, -2);
  assert.equal(upcoming[1].title, 'Reserve ryokan dinner');
  assert.equal(upcoming[1].overdue, false);
  assert.equal(upcoming[2].title, 'Fushimi Inari Sunrise Walk');
  assert.equal(upcoming[3].kind, 'deadline');
});

test('searchAllData finds matches across workspaces, tasks, checklists, notes, and timeline', () => {
  const byKyoto = searchAllData(
    'Kyoto',
    [sampleWorkspace],
    sampleTasks,
    sampleChecklists,
    sampleNotes,
    sampleTimeline
  );
  assert.ok(byKyoto.some((r) => r.kind === 'workspace'));
  assert.ok(byKyoto.some((r) => r.kind === 'task'));
  assert.ok(byKyoto.some((r) => r.kind === 'note'));
  assert.ok(byKyoto.some((r) => r.kind === 'timeline'));

  const byChecklist = searchAllData(
    'charger',
    [sampleWorkspace],
    sampleTasks,
    sampleChecklists,
    sampleNotes,
    sampleTimeline
  );
  assert.equal(byChecklist.length, 1);
  assert.equal(byChecklist[0].kind, 'checklist');
  assert.equal(byChecklist[0].targetTab, 'checklist');
});

test('validateBackupDataset accepts valid datasets and rejects malformed payloads', () => {
  const invalid = validateBackupDataset({ version: 1, workspaces: 'bad' });
  assert.equal(invalid.valid, false);

  const valid = validateBackupDataset({
    version: 1,
    workspaces: [sampleWorkspace],
    tasks: sampleTasks,
    checklists: sampleChecklists,
    timeline: sampleTimeline,
    expenses: sampleExpenses,
    notes: sampleNotes,
    activities: [],
  });
  assert.equal(valid.valid, true);
});

test('addDaysISO and formatCurrency behave deterministically', () => {
  assert.equal(addDaysISO('2026-11-28', 4), '2026-12-02');
  assert.equal(formatCurrency(1250.5, 'USD'), '$1,250.50');
  assert.equal(formatCurrency(12500, 'JPY'), '￥12,500');
  assert.equal(formatCurrency(1250.5, 'INR'), '₹1,250.50');
  assert.equal(formatCurrency(1250.5, 'BDT'), '৳1,250.50');
});

test('calculateTaskCompletionTrend computes last 7 days of completed tasks', () => {
  const tasks: TaskItem[] = [
    {
      ...sampleTasks[0],
      id: 'c-today',
      completed: true,
      updatedAt: '2026-11-28T14:00:00.000Z',
    },
    {
      ...sampleTasks[0],
      id: 'c-today-2',
      completed: true,
      updatedAt: '2026-11-28T16:00:00.000Z',
    },
    {
      ...sampleTasks[0],
      id: 'c-3days-ago',
      completed: true,
      updatedAt: '2026-11-25T15:00:00.000Z',
    },
    {
      ...sampleTasks[0],
      id: 'c-incomplete',
      completed: false,
      updatedAt: '2026-11-28T16:00:00.000Z',
    },
    {
      ...sampleTasks[0],
      id: 'c-old',
      completed: true,
      updatedAt: '2026-11-10T16:00:00.000Z',
    },
  ];
  const trend = calculateTaskCompletionTrend(tasks, [sampleWorkspace], '2026-11-28');
  assert.equal(trend.length, 7);
  assert.equal(trend[0].date, '2026-11-22');
  assert.equal(trend[6].date, '2026-11-28');
  assert.equal(trend[6].shortLabel, 'Today');
  assert.equal(trend[6].completed, 2);
  assert.equal(trend[3].date, '2026-11-25');
  assert.equal(trend[3].completed, 1);
  assert.equal(trend[1].completed, 0);
});

test('reorderWorkspaceTaskList reorders tasks within a workspace without touching other workspaces', () => {
  const otherTask: TaskItem = {
    ...sampleTasks[0],
    id: 't-other',
    workspaceId: 'ws-2',
    title: 'Other workspace task',
    order: 0,
  };
  const thirdTask: TaskItem = {
    ...sampleTasks[1],
    id: 't-3',
    title: 'Pack adapters',
    order: 2,
  };
  const initial: TaskItem[] = [
    { ...sampleTasks[0], order: 0 },
    { ...sampleTasks[1], order: 1 },
    thirdTask,
    otherTask,
  ];

  // Move t-3 above t-1
  const reordered = reorderWorkspaceTaskList(
    initial,
    'ws-1',
    ['t-1', 't-2', 't-3'],
    't-3',
    't-1'
  );
  const ws1Sorted = sortTasksByCustomOrder(reordered.filter((t) => t.workspaceId === 'ws-1'));
  assert.deepEqual(
    ws1Sorted.map((t) => t.id),
    ['t-3', 't-1', 't-2']
  );
  assert.deepEqual(
    ws1Sorted.map((t) => t.order),
    [0, 1, 2]
  );

  const untouchedOther = reordered.find((t) => t.id === 't-other');
  assert.equal(untouchedOther?.order, 0);
});
