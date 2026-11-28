export type WorkspaceTemplateId =
  | 'trip'
  | 'event'
  | 'project'
  | 'study'
  | 'moving'
  | 'daily'
  | 'custom';

export type WorkspaceModuleId =
  | 'overview'
  | 'tasks'
  | 'timeline'
  | 'checklist'
  | 'budget'
  | 'notes';

export type AccentColorId =
  | 'violet'
  | 'indigo'
  | 'sky'
  | 'emerald'
  | 'amber'
  | 'rose';

export type WorkspaceIconId =
  | 'compass'
  | 'calendar'
  | 'folder'
  | 'book'
  | 'home'
  | 'sun'
  | 'layers'
  | 'plane'
  | 'sparkles'
  | 'briefcase'
  | 'graduation'
  | 'truck'
  | 'target'
  | 'music';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type TaskStatus = 'todo' | 'in_progress' | 'done';

export interface TaskItem {
  id: string;
  workspaceId: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  completed: boolean;
  dueDate?: string; // YYYY-MM-DD
  category: string;
  order?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistItem {
  id: string;
  workspaceId: string;
  title: string;
  group: string;
  completed: boolean;
  createdAt: string;
}

export type TimelineEntryType = 'activity' | 'milestone' | 'deadline' | 'session';

export interface TimelineEntry {
  id: string;
  workspaceId: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  locationOrContext?: string;
  description: string;
  type: TimelineEntryType;
  completed: boolean;
  createdAt: string;
}

export interface ExpenseItem {
  id: string;
  workspaceId: string;
  title: string;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
  notes?: string;
  createdAt: string;
}

export interface NoteItem {
  id: string;
  workspaceId: string;
  title: string;
  content: string;
  pinned: boolean;
  updatedAt: string;
  createdAt: string;
}

export interface ActivityEntry {
  id: string;
  workspaceId: string;
  workspaceName: string;
  action:
    | 'workspace_created'
    | 'workspace_updated'
    | 'workspace_archived'
    | 'workspace_restored'
    | 'task_created'
    | 'task_completed'
    | 'checklist_completed'
    | 'milestone_added'
    | 'milestone_completed'
    | 'expense_added'
    | 'note_saved';
  label: string;
  timestamp: string;
}

export interface Workspace {
  id: string;
  name: string;
  description: string;
  templateId: WorkspaceTemplateId;
  icon: WorkspaceIconId;
  accentColor: AccentColorId;
  startDate?: string; // YYYY-MM-DD
  deadline?: string; // YYYY-MM-DD
  budgetTotal?: number;
  enabledModules: WorkspaceModuleId[];
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ThemeMode = 'dark' | 'light' | 'system';

export type DateFormatPreference = 'medium' | 'short' | 'iso';

export type DensityPreference = 'comfortable' | 'compact';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR' | 'BDT' | 'JPY' | 'CAD' | 'AUD';

export interface UserPreferences {
  theme: ThemeMode;
  accentColor: AccentColorId;
  currency: CurrencyCode;
  dateFormat: DateFormatPreference;
  density: DensityPreference;
  userName: string;
}

export interface ReadyroomDataset {
  version: number;
  exportedAt?: string;
  workspaces: Workspace[];
  tasks: TaskItem[];
  checklists: ChecklistItem[];
  timeline: TimelineEntry[];
  expenses: ExpenseItem[];
  notes: NoteItem[];
  activities: ActivityEntry[];
}

export type AppPageId =
  | 'overview'
  | 'workspaces'
  | 'upcoming'
  | 'tasks'
  | 'templates'
  | 'archive'
  | 'settings'
  | 'workspace-detail';

export interface GlobalSearchResult {
  id: string;
  kind: 'workspace' | 'task' | 'checklist' | 'note' | 'timeline';
  title: string;
  subtitle: string;
  workspaceId: string;
  workspaceName: string;
  targetTab: WorkspaceModuleId;
}
