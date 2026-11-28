import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  GripVertical,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTemplateById } from '../../data/templates';
import type { TaskItem, TaskPriority, TaskStatus, Workspace } from '../../types/readyroom';
import { PRIORITY_ORDER, formatDisplayDate } from '../../utils/calculations';

const PRIORITY_STYLES: Record<TaskPriority, { label: string; text: string }> = {
  urgent: { label: 'Urgent', text: 'text-rose-500 font-semibold' },
  high: { label: 'High', text: 'text-amber-500 font-medium' },
  medium: { label: 'Medium', text: 'text-[var(--accent)] font-medium' },
  low: { label: 'Low', text: 'text-[var(--text-muted)]' },
};

const STATUS_COLUMNS: Array<{ id: TaskStatus; label: string }> = [
  { id: 'todo', label: 'To Do' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'done', label: 'Completed' },
];

export function WorkspaceTasksTab({ workspace }: { workspace: Workspace }) {
  const {
    dataset,
    preferences,
    createTask,
    updateTask,
    toggleTaskComplete,
    reorderWorkspaceTasks,
    deleteTask,
    addToast,
  } = useApp();

  const tpl = getTemplateById(workspace.templateId);
  const allTasks = useMemo(
    () => dataset.tasks.filter((t) => t.workspaceId === workspace.id),
    [dataset.tasks, workspace.id]
  );

  const [viewMode, setViewMode] = useState<'list' | 'board'>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'done'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [sortBy, setSortBy] = useState<'custom' | 'dueDate' | 'priority' | 'recent'>('custom');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);
  const [dragOverListTaskId, setDragOverListTaskId] = useState<string | null>(null);

  // Form state (create or edit)
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [dueDate, setDueDate] = useState('');
  const [category, setCategory] = useState(tpl.defaultTaskCategories[0] ?? 'General');
  const [formError, setFormError] = useState('');

  const openNewForm = (presetStatus: TaskStatus = 'todo') => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setPriority('medium');
    setStatus(presetStatus);
    setDueDate('');
    setCategory(tpl.defaultTaskCategories[0] ?? 'General');
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (task: TaskItem) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description);
    setPriority(task.priority);
    setStatus(task.status);
    setDueDate(task.dueDate ?? '');
    setCategory(task.category);
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Task title is required.');
      return;
    }
    if (editingTask) {
      await updateTask(editingTask.id, {
        title: title.trim(),
        description: description.trim(),
        priority,
        status,
        completed: status === 'done',
        dueDate: dueDate || undefined,
        category: category.trim() || 'General',
      });
      addToast('Task updated');
    } else {
      await createTask(workspace.id, {
        title: title.trim(),
        description: description.trim(),
        priority,
        status,
        dueDate: dueDate || undefined,
        category: category.trim() || 'General',
      });
      addToast('Task added');
    }
    setFormOpen(false);
  };

  const filteredTasks = useMemo(() => {
    return allTasks
      .filter((t) => {
        if (statusFilter === 'open' && t.completed) return false;
        if (statusFilter === 'done' && !t.completed) return false;
        if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            t.title.toLowerCase().includes(q) ||
            t.description.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'custom') {
          const aOrder = typeof a.order === 'number' ? a.order : Number.MAX_SAFE_INTEGER;
          const bOrder = typeof b.order === 'number' ? b.order : Number.MAX_SAFE_INTEGER;
          if (aOrder !== bOrder) return aOrder - bOrder;
          return b.createdAt.localeCompare(a.createdAt);
        }
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (sortBy === 'priority') {
          return PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority];
        }
        if (sortBy === 'dueDate') {
          if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
          if (a.dueDate) return -1;
          if (b.dueDate) return 1;
        }
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [allTasks, statusFilter, priorityFilter, search, sortBy]);

  const handleListDrop = async (targetTaskId: string) => {
    if (!draggedTaskId || draggedTaskId === targetTaskId) {
      setDraggedTaskId(null);
      setDragOverListTaskId(null);
      return;
    }
    const visibleIds = filteredTasks.map((t) => t.id);
    if (sortBy !== 'custom') {
      setSortBy('custom');
    }
    setDraggedTaskId(null);
    setDragOverListTaskId(null);
    await reorderWorkspaceTasks(workspace.id, visibleIds, draggedTaskId, targetTaskId);
  };

  const moveTaskByStep = async (taskId: string, direction: -1 | 1) => {
    const visibleIds = filteredTasks.map((t) => t.id);
    const idx = visibleIds.indexOf(taskId);
    const targetIdx = idx + direction;
    if (idx === -1 || targetIdx < 0 || targetIdx >= visibleIds.length) return;
    if (sortBy !== 'custom') {
      setSortBy('custom');
    }
    await reorderWorkspaceTasks(workspace.id, visibleIds, taskId, visibleIds[targetIdx]);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 sm:p-4 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative flex-1 sm:min-w-[180px] sm:max-w-xs">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Filter ${tpl.moduleLabels.tasks.toLowerCase()}...`}
              aria-label="Filter workspace tasks"
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 sm:flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-0.5 text-xs">
            {(['all', 'open', 'done'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-2.5 py-1.5 font-medium transition-colors ${
                  statusFilter === st
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {st === 'all' ? 'All' : st === 'open' ? 'Open' : 'Done'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
              aria-label="Filter by priority"
              className="w-full sm:w-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'custom' | 'dueDate' | 'priority' | 'recent')
              }
              aria-label="Sort tasks"
              className="w-full sm:w-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="custom">Sort: Custom Order</option>
              <option value="priority">Sort: Priority</option>
              <option value="dueDate">Sort: Due Date</option>
              <option value="recent">Sort: Recently Updated</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2.5 sm:justify-end">
          <div className="flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'list'
                  ? 'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <List size={14} />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              aria-label="Board view"
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'board'
                  ? 'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <LayoutGrid size={14} />
              Board
            </button>
          </div>

          <button
            type="button"
            onClick={() => openNewForm('todo')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus size={15} />
            Add Task
          </button>
        </div>
      </div>

      {/* Inline Task Form */}
      {formOpen && (
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)] space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              {editingTask ? 'Edit Task' : 'New Task'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close task form"
              className="rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X size={15} />
            </button>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-rose-500">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="task-title" className="block text-xs text-[var(--text-secondary)]">
                Title *
              </label>
              <input
                id="task-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="What needs to be done?"
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="task-desc" className="block text-xs text-[var(--text-secondary)]">
                Description
              </label>
              <textarea
                id="task-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional notes, confirmation numbers, or steps..."
                className="mt-1 w-full resize-none rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="task-priority" className="block text-xs text-[var(--text-secondary)]">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-status" className="block text-xs text-[var(--text-secondary)]">
                Status
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Completed</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-category" className="block text-xs text-[var(--text-secondary)]">
                Category
              </label>
              <input
                id="task-category"
                list="task-categories-list"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
              <datalist id="task-categories-list">
                {tpl.defaultTaskCategories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="task-due" className="block text-xs text-[var(--text-secondary)]">
                Due Date
              </label>
              <input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              {editingTask ? 'Save Task' : 'Create Task'}
            </button>
          </div>
        </form>
      )}

      {/* List or Board Content */}
      {filteredTasks.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-12 text-center px-4 shadow-[var(--shadow-card)]">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            {allTasks.length === 0 ? 'No tasks added yet' : 'No tasks match your filters'}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {allTasks.length === 0
              ? 'Break this workspace down into actionable tasks with priorities and due dates.'
              : 'Try clearing the search query or changing your filter selection.'}
          </p>
          {allTasks.length === 0 && (
            <button
              type="button"
              onClick={() => openNewForm('todo')}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              <Plus size={14} />
              Add First Task
            </button>
          )}
        </div>
      ) : viewMode === 'list' ? (
        <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
          <ul className="divide-y divide-[var(--border-hairline)]" aria-label="Task list">
            {filteredTasks.map((task, index) => {
              const prio = PRIORITY_STYLES[task.priority];
              const isDragging = draggedTaskId === task.id;
              const isDropTarget =
                dragOverListTaskId === task.id && draggedTaskId !== null && draggedTaskId !== task.id;
              return (
                <li
                  key={task.id}
                  draggable
                  onDragStart={(e) => {
                    setDraggedTaskId(task.id);
                    e.dataTransfer.setData('text/plain', task.id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverListTaskId !== task.id) {
                      setDragOverListTaskId(task.id);
                    }
                  }}
                  onDragLeave={() => {
                    if (dragOverListTaskId === task.id) {
                      setDragOverListTaskId(null);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    void handleListDrop(task.id);
                  }}
                  onDragEnd={() => {
                    setDraggedTaskId(null);
                    setDragOverListTaskId(null);
                  }}
                  className={`flex items-start justify-between gap-3 px-3 sm:px-4 py-3.5 transition-colors duration-100 ${
                    isDragging
                      ? 'opacity-45 bg-[var(--bg-surface-subtle)]'
                      : isDropTarget
                      ? 'border-t-2 border-t-[var(--accent)] bg-[var(--accent-soft)]/50'
                      : 'hover:bg-[var(--bg-surface-elevated)]'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:gap-3">
                    <span
                      className="mt-0.5 inline-flex h-5 w-5 shrink-0 cursor-grab active:cursor-grabbing items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      title="Drag to reorder"
                      aria-hidden="true"
                    >
                      <GripVertical size={15} />
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleTaskComplete(task.id)}
                      aria-label={
                        task.completed
                          ? `Mark "${task.title}" incomplete`
                          : `Mark "${task.title}" complete`
                      }
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        task.completed
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'border-[var(--border-strong)] hover:border-[var(--accent)]'
                      }`}
                    >
                      {task.completed && <Check size={13} strokeWidth={2.5} />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium ${
                          task.completed
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          {task.description}
                        </p>
                      )}
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                        <span className={prio.text}>{prio.label}</span>
                        <span aria-hidden="true">·</span>
                        <span>{task.category}</span>
                        {task.status === 'in_progress' && !task.completed && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[var(--text-secondary)]">In progress</span>
                          </>
                        )}
                        {task.dueDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num">
                              Due {formatDisplayDate(task.dueDate, preferences.dateFormat)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    {filteredTasks.length > 1 && (
                      <>
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => void moveTaskByStep(task.id, -1)}
                          aria-label={`Move "${task.title}" up`}
                          className="inline-flex h-8 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={index === filteredTasks.length - 1}
                          onClick={() => void moveTaskByStep(task.id, 1)}
                          aria-label={`Move "${task.title}" down`}
                          className="inline-flex h-8 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                          <ArrowDown size={13} />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditForm(task)}
                      aria-label={`Edit "${task.title}"`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTask(task.id)}
                      aria-label={`Delete "${task.title}"`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {STATUS_COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            const isDropTarget = dragOverCol === col.id && draggedTaskId !== null;
            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverCol !== col.id) setDragOverCol(col.id);
                }}
                onDragLeave={() => {
                  if (dragOverCol === col.id) setDragOverCol(null);
                }}
                onDrop={async (e) => {
                  e.preventDefault();
                  const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
                  setDragOverCol(null);
                  setDraggedTaskId(null);
                  if (taskId) {
                    await updateTask(taskId, {
                      status: col.id,
                      completed: col.id === 'done',
                    });
                  }
                }}
                className={`flex flex-col rounded-xl border p-3.5 shadow-[var(--shadow-card)] transition-colors ${
                  isDropTarget
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                }`}
              >
                <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-xs font-semibold text-[var(--text-primary)]">
                      {col.label}
                    </h3>
                    <span className="font-mono-num text-xs text-[var(--text-muted)]">
                      {colTasks.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openNewForm(col.id)}
                    aria-label={`Add task to ${col.label}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <div className="mt-3 space-y-2.5">
                  {colTasks.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                      {isDropTarget ? 'Drop task here' : 'No tasks'}
                    </p>
                  ) : (
                    colTasks.map((task) => {
                      const prio = PRIORITY_STYLES[task.priority];
                      return (
                        <div
                          key={task.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggedTaskId(task.id);
                            e.dataTransfer.setData('text/plain', task.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDragOverCol(null);
                          }}
                          className={`cursor-grab active:cursor-grabbing rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-3 transition-opacity ${
                            draggedTaskId === task.id ? 'opacity-50' : 'opacity-100'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p
                              className={`text-sm font-medium ${
                                task.completed
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {task.title}
                            </p>
                            <button
                              type="button"
                              onClick={() => openEditForm(task)}
                              aria-label={`Edit "${task.title}"`}
                              className="shrink-0 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            >
                              <Edit3 size={13} />
                            </button>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                            <span className={prio.text}>{prio.label}</span>
                            <span aria-hidden="true">·</span>
                            <span>{task.category}</span>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2">
                            <select
                              value={task.status}
                              onChange={(e) =>
                                updateTask(task.id, {
                                  status: e.target.value as TaskStatus,
                                  completed: e.target.value === 'done',
                                })
                              }
                              aria-label={`Move "${task.title}" status`}
                              className="rounded bg-[var(--bg-surface-elevated)] text-xs text-[var(--text-secondary)] focus:outline-none"
                            >
                              <option value="todo">To Do</option>
                              <option value="in_progress">In Progress</option>
                              <option value="done">Completed</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => deleteTask(task.id)}
                              aria-label={`Delete "${task.title}"`}
                              className="text-[var(--text-muted)] hover:text-rose-500"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
