import type {
  AccentColorId,
  WorkspaceIconId,
  WorkspaceModuleId,
  WorkspaceTemplateId,
} from '../types/readyroom';

export interface ModuleLabels {
  overview: string;
  tasks: string;
  timeline: string;
  checklist: string;
  budget: string;
  notes: string;
}

export interface WorkspaceTemplateDefinition {
  id: WorkspaceTemplateId;
  name: string;
  category: string;
  shortTagline: string;
  description: string;
  defaultIcon: WorkspaceIconId;
  defaultColor: AccentColorId;
  defaultModules: WorkspaceModuleId[];
  moduleLabels: ModuleLabels;
  defaultTaskCategories: string[];
  defaultChecklistGroups: string[];
  defaultExpenseCategories: string[];
  timelineEntryNoun: string;
  highlights: string[];
  starterTasks: Array<{ title: string; category: string; priority: 'low' | 'medium' | 'high' | 'urgent' }>;
  starterChecklist: Array<{ title: string; group: string }>;
  starterNoteTitle: string;
  starterNoteContent: string;
}

export const WORKSPACE_TEMPLATES: WorkspaceTemplateDefinition[] = [
  {
    id: 'trip',
    name: 'Trip Planning',
    category: 'Travel',
    shortTagline: 'Itinerary, packing lists, travel tasks & trip budget',
    description:
      'Organize multi-day itineraries, flight and hotel bookings, packing checklists, and travel expenses in one calm workspace.',
    defaultIcon: 'plane',
    defaultColor: 'sky',
    defaultModules: ['overview', 'timeline', 'tasks', 'checklist', 'budget', 'notes'],
    moduleLabels: {
      overview: 'Overview',
      tasks: 'Travel Tasks',
      timeline: 'Itinerary',
      checklist: 'Packing List',
      budget: 'Trip Budget',
      notes: 'Travel Notes',
    },
    defaultTaskCategories: ['Bookings', 'Documents', 'Transport', 'Local Prep'],
    defaultChecklistGroups: ['Essentials & Docs', 'Clothing', 'Tech & Chargers', 'Toiletries'],
    defaultExpenseCategories: ['Flights & Rail', 'Accommodation', 'Food & Dining', 'Activities', 'Transit'],
    timelineEntryNoun: 'Itinerary Stop',
    highlights: [
      'Day-by-day itinerary & daily schedule',
      'Categorized packing checklist',
      'Travel bookings & pre-departure tasks',
      'Multi-category travel expense tracker',
    ],
    starterTasks: [
      { title: 'Verify passport validity and visa requirements', category: 'Documents', priority: 'urgent' },
      { title: 'Confirm accommodation check-in instructions', category: 'Bookings', priority: 'high' },
      { title: 'Download offline maps and transit passes', category: 'Transport', priority: 'medium' },
    ],
    starterChecklist: [
      { title: 'Passport & boarding passes', group: 'Essentials & Docs' },
      { title: 'Universal power adapter & cables', group: 'Tech & Chargers' },
      { title: 'Weather-appropriate outer layer', group: 'Clothing' },
    ],
    starterNoteTitle: 'Important Travel Information',
    starterNoteContent:
      '## Key Confirmations\n- Keep emergency contacts and hotel address saved offline.\n- Note local transit card balance and airport transfer timing.',
  },
  {
    id: 'event',
    name: 'Event Planning',
    category: 'Events',
    shortTagline: 'Run-of-show timeline, prep checklist, vendors & budget',
    description:
      'Coordinate every detail from venue milestones and vendor deliverables to day-of schedules and guest logistics.',
    defaultIcon: 'calendar',
    defaultColor: 'rose',
    defaultModules: ['overview', 'timeline', 'checklist', 'tasks', 'budget', 'notes'],
    moduleLabels: {
      overview: 'Overview',
      tasks: 'Action Items',
      timeline: 'Event Timeline',
      checklist: 'Prep Checklist',
      budget: 'Event Budget',
      notes: 'Event Brief',
    },
    defaultTaskCategories: ['Venue', 'Vendors', 'Guests', 'Production', 'Day-Of'],
    defaultChecklistGroups: ['Venue & Setup', 'Catering & Supplies', 'Guest Experience', 'Audio / Visual'],
    defaultExpenseCategories: ['Venue Rental', 'Catering', 'Decor & Print', 'AV & Equipment', 'Staffing'],
    timelineEntryNoun: 'Schedule Cue',
    highlights: [
      'Minute-by-minute event timeline & milestones',
      'Preparation & setup checklist',
      'Vendor and guest action items',
      'Event budget & spend utilization',
    ],
    starterTasks: [
      { title: 'Finalize headcount and dietary summary', category: 'Guests', priority: 'high' },
      { title: 'Confirm vendor load-in window with venue', category: 'Venue', priority: 'urgent' },
      { title: 'Share run-of-show with key helpers', category: 'Day-Of', priority: 'medium' },
    ],
    starterChecklist: [
      { title: 'Printed signage & directional markers', group: 'Venue & Setup' },
      { title: 'Backup HDMI / audio cables tested', group: 'Audio / Visual' },
      { title: 'Check-in list ready at entrance', group: 'Guest Experience' },
    ],
    starterNoteTitle: 'Event Logistics & Contacts',
    starterNoteContent:
      '## Venue & Contact Sheet\n- Document venue manager phone number, Wi-Fi credentials, and loading dock access.',
  },
  {
    id: 'project',
    name: 'Personal Project',
    category: 'Projects',
    shortTagline: 'Tasks, milestones, timeline, progress & project notes',
    description:
      'Ship creative, technical, or personal builds with clear milestones, prioritized tasks, a delivery timeline, and technical notes.',
    defaultIcon: 'folder',
    defaultColor: 'violet',
    defaultModules: ['overview', 'tasks', 'timeline', 'checklist', 'budget', 'notes'],
    moduleLabels: {
      overview: 'Overview',
      tasks: 'Tasks',
      timeline: 'Milestones',
      checklist: 'Launch Checklist',
      budget: 'Resources & Cost',
      notes: 'Project Notes',
    },
    defaultTaskCategories: ['Research', 'Design', 'Build', 'Review', 'Launch'],
    defaultChecklistGroups: ['Scope & Setup', 'Quality Review', 'Launch Readiness'],
    defaultExpenseCategories: ['Software & Tools', 'Hardware', 'Contractors', 'Materials'],
    timelineEntryNoun: 'Milestone',
    highlights: [
      'List & board task workflows with priorities',
      'Milestone timeline & target dates',
      'Launch readiness checklist',
      'Markdown project docs & decisions',
    ],
    starterTasks: [
      { title: 'Define scope and success criteria', category: 'Research', priority: 'high' },
      { title: 'Break down first deliverable milestone', category: 'Build', priority: 'medium' },
    ],
    starterChecklist: [
      { title: 'Core requirements documented', group: 'Scope & Setup' },
      { title: 'Final review & verification passed', group: 'Quality Review' },
    ],
    starterNoteTitle: 'Project Architecture & Goals',
    starterNoteContent:
      '## Objective\nOutline the core outcome, constraints, and key decisions for this project.',
  },
  {
    id: 'study',
    name: 'Study Planner',
    category: 'Learning',
    shortTagline: 'Subjects, study sessions, exam dates & topic mastery',
    description:
      'Stay ahead of coursework and exams with structured study sessions, topic completion checklists, and assignment tracking.',
    defaultIcon: 'graduation',
    defaultColor: 'indigo',
    defaultModules: ['overview', 'timeline', 'tasks', 'checklist', 'notes'],
    moduleLabels: {
      overview: 'Overview',
      tasks: 'Study Tasks',
      timeline: 'Sessions & Exams',
      checklist: 'Topic Mastery',
      budget: 'Materials',
      notes: 'Study Notes',
    },
    defaultTaskCategories: ['Reading', 'Problem Sets', 'Revision', 'Labs', 'Exams'],
    defaultChecklistGroups: ['Core Concepts', 'Practice Exams', 'Summary Sheets'],
    defaultExpenseCategories: ['Textbooks', 'Courses', 'Supplies'],
    timelineEntryNoun: 'Study Session / Exam',
    highlights: [
      'Subject-categorized study tasks',
      'Scheduled study sessions & exam dates',
      'Topic completion & revision checklist',
      'Markdown lecture & summary notes',
    ],
    starterTasks: [
      { title: 'Map syllabus exam dates to study blocks', category: 'Revision', priority: 'high' },
      { title: 'Complete first practice problem set', category: 'Problem Sets', priority: 'medium' },
    ],
    starterChecklist: [
      { title: 'Module 1 key definitions reviewed', group: 'Core Concepts' },
      { title: 'Timed practice quiz completed', group: 'Practice Exams' },
    ],
    starterNoteTitle: 'Course Syllabus & Key Formulas',
    starterNoteContent:
      '## Exam Focus Areas\nCapture core concepts, tricky edge cases, and office-hour questions here.',
  },
  {
    id: 'moving',
    name: 'Moving House',
    category: 'Home & Life',
    shortTagline: 'Room-by-room packing, moving schedule, essentials & costs',
    description:
      'Manage a stress-free relocation with room-based packing lists, utility transfers, moving-day timelines, and expense tracking.',
    defaultIcon: 'truck',
    defaultColor: 'amber',
    defaultModules: ['overview', 'checklist', 'tasks', 'timeline', 'budget', 'notes'],
    moduleLabels: {
      overview: 'Overview',
      tasks: 'Moving Tasks',
      timeline: 'Moving Schedule',
      checklist: 'Room Checklist',
      budget: 'Moving Budget',
      notes: 'House Notes',
    },
    defaultTaskCategories: ['Utilities & Address', 'Movers & Van', 'Packing', 'Cleaning', 'Setup'],
    defaultChecklistGroups: ['Kitchen', 'Bedroom', 'Living Room', 'First-Night Essentials Box'],
    defaultExpenseCategories: ['Movers & Truck', 'Packing Supplies', 'Deposits & Fees', 'Cleaning', 'Furniture'],
    timelineEntryNoun: 'Moving Event',
    highlights: [
      'Room-by-room & essentials packing list',
      'Utility & address change task list',
      'Moving-day & handover schedule',
      'Deposit, mover & supply budget',
    ],
    starterTasks: [
      { title: 'Schedule electricity, water & internet transfer', category: 'Utilities & Address', priority: 'urgent' },
      { title: 'Update billing & postal forwarding addresses', category: 'Utilities & Address', priority: 'high' },
      { title: 'Book moving truck or confirm mover arrival', category: 'Movers & Van', priority: 'high' },
    ],
    starterChecklist: [
      { title: 'Bed sheets, towels & toiletries packed separately', group: 'First-Night Essentials Box' },
      { title: 'Box cutter, tape & permanent markers accessible', group: 'First-Night Essentials Box' },
      { title: 'Fragile dishware wrapped and labeled', group: 'Kitchen' },
    ],
    starterNoteTitle: 'New Address & Lease Notes',
    starterNoteContent:
      '## Key Handover & Meter Readings\nRecord old and new utility meter photos, landlord contacts, and elevator booking hours.',
  },
  {
    id: 'daily',
    name: 'Daily Planner',
    category: 'Daily Focus',
    shortTagline: 'Prioritized tasks, time-blocked schedule & daily notes',
    description:
      'Focus your day with high-leverage priorities, intentional time blocks, quick checklists, and end-of-day reflection notes.',
    defaultIcon: 'sun',
    defaultColor: 'emerald',
    defaultModules: ['overview', 'tasks', 'timeline', 'checklist', 'notes'],
    moduleLabels: {
      overview: 'Today',
      tasks: 'Daily Tasks',
      timeline: 'Time Blocks',
      checklist: 'Daily Habits',
      budget: 'Daily Spend',
      notes: 'Scratchpad',
    },
    defaultTaskCategories: ['Deep Work', 'Errands', 'Admin', 'Health'],
    defaultChecklistGroups: ['Morning Routine', 'Focus Check', 'Evening Shutdown'],
    defaultExpenseCategories: ['Meals', 'Transit', 'Errands'],
    timelineEntryNoun: 'Time Block',
    highlights: [
      'Time-blocked daily schedule',
      'Priority-ranked daily tasks',
      'Morning & evening habit checklist',
      'Fast daily scratchpad notes',
    ],
    starterTasks: [
      { title: 'Complete top deep-work priority before noon', category: 'Deep Work', priority: 'urgent' },
      { title: 'Clear inbox and confirm tomorrow commitments', category: 'Admin', priority: 'medium' },
    ],
    starterChecklist: [
      { title: 'Review top 3 priorities for today', group: 'Morning Routine' },
      { title: 'Clear desk and prep tomorrow focus', group: 'Evening Shutdown' },
    ],
    starterNoteTitle: 'Daily Scratchpad',
    starterNoteContent:
      '## Today’s Focus\nKeep quick captures, meeting takeaways, and end-of-day wins here.',
  },
  {
    id: 'custom',
    name: 'Custom Workspace',
    category: 'Custom',
    shortTagline: 'Choose your own modules and tailor the layout to anything',
    description:
      'Start from a clean slate and enable only the modules you need—tasks, timeline, checklists, budget, and notes.',
    defaultIcon: 'layers',
    defaultColor: 'violet',
    defaultModules: ['overview', 'tasks', 'checklist', 'timeline', 'budget', 'notes'],
    moduleLabels: {
      overview: 'Overview',
      tasks: 'Tasks',
      timeline: 'Timeline',
      checklist: 'Checklist',
      budget: 'Budget',
      notes: 'Notes',
    },
    defaultTaskCategories: ['General', 'Priority', 'Follow-up'],
    defaultChecklistGroups: ['Phase 1', 'Phase 2'],
    defaultExpenseCategories: ['General', 'Supplies', 'Services'],
    timelineEntryNoun: 'Timeline Entry',
    highlights: [
      'Toggleable workspace modules',
      'Flexible task & checklist groups',
      'Optional timeline & budget tracking',
      'Instant auto-saving Markdown notes',
    ],
    starterTasks: [],
    starterChecklist: [],
    starterNoteTitle: 'Workspace Notes',
    starterNoteContent: '## Overview\nAdd notes, links, and reference details for this workspace.',
  },
];

export function getTemplateById(id: WorkspaceTemplateId): WorkspaceTemplateDefinition {
  return WORKSPACE_TEMPLATES.find((t) => t.id === id) ?? WORKSPACE_TEMPLATES[WORKSPACE_TEMPLATES.length - 1];
}
