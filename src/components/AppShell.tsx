import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  Bell,
  CalendarClock,
  Check,
  CheckSquare,
  ChevronDown,
  FolderKanban,
  FolderPlus,
  LayoutDashboard,
  LayoutTemplate,
  ListChecks,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getTemplateById } from '../data/templates';
import type { AppPageId } from '../types/readyroom';
import { addDaysISO, formatDisplayDate, getTodayISO, getUpcomingItems } from '../utils/calculations';
import { BrandMark } from './BrandMark';
import { WorkspaceIcon } from './WorkspaceIcon';

interface AppShellProps {
  children: React.ReactNode;
  onQuickCreate: (mode: 'task' | 'checklist') => void;
}

const NAV_ITEMS: Array<{
  id: AppPageId;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'workspaces', label: 'My Workspaces', icon: FolderKanban },
  { id: 'upcoming', label: 'Upcoming', icon: CalendarClock },
  { id: 'tasks', label: 'All Tasks', icon: CheckSquare },
  { id: 'templates', label: 'Templates', icon: LayoutTemplate },
  { id: 'archive', label: 'Archive', icon: Archive },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_PRIMARY_NAV: Array<{
  id: AppPageId;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'workspaces', label: 'Rooms', icon: FolderKanban },
  { id: 'upcoming', label: 'Upcoming', icon: CalendarClock },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
];

export function AppShell({ children, onQuickCreate }: AppShellProps) {
  const {
    dataset,
    preferences,
    activePage,
    activeWorkspaceId,
    setActivePage,
    openWorkspace,
    setCommandPaletteOpen,
    openCreateWizard,
    updatePreferences,
  } = useApp();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const quickMenuRef = useRef<HTMLDivElement>(null);
  const remindersRef = useRef<HTMLDivElement>(null);
  const switcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (quickMenuRef.current && !quickMenuRef.current.contains(e.target as Node)) {
        setQuickMenuOpen(false);
      }
      if (remindersRef.current && !remindersRef.current.contains(e.target as Node)) {
        setRemindersOpen(false);
      }
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQuickMenuOpen(false);
        setRemindersOpen(false);
        setSwitcherOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const activeWorkspaces = useMemo(
    () =>
      dataset.workspaces
        .filter((w) => !w.archived)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [dataset.workspaces]
  );

  const currentWorkspace = activeWorkspaceId
    ? dataset.workspaces.find((w) => w.id === activeWorkspaceId)
    : undefined;

  const pageTitle = (() => {
    if (activePage === 'workspace-detail' && currentWorkspace) {
      return currentWorkspace.name;
    }
    return NAV_ITEMS.find((n) => n.id === activePage)?.label ?? 'Overview';
  })();

  const today = getTodayISO();
  const soonCutoff = addDaysISO(today, 3);
  const urgentReminders = useMemo(() => {
    return getUpcomingItems(dataset.workspaces, dataset.tasks, dataset.timeline, today).filter(
      (item) => item.overdue || item.date <= soonCutoff
    );
  }, [dataset.workspaces, dataset.tasks, dataset.timeline, today, soonCutoff]);

  const isDarkActive =
    preferences.theme === 'dark' ||
    (preferences.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleTheme = () => {
    updatePreferences({ theme: isDarkActive ? 'light' : 'dark' });
  };

  const handleNavClick = (page: AppPageId) => {
    setActivePage(page);
    setMobileDrawerOpen(false);
  };

  const isNavItemActive = (itemId: AppPageId) => {
    if (activePage === 'workspace-detail') {
      return currentWorkspace?.archived ? itemId === 'archive' : itemId === 'workspaces';
    }
    return activePage === itemId;
  };

  return (
    <div className="flex min-h-dvh w-full bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-x-clip md:h-dvh md:overflow-hidden">
      {/* Desktop & Tablet Sidebar */}
      <aside className="hidden md:flex md:w-[72px] lg:w-[252px] shrink-0 flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] md:h-full">
        <div className="flex h-16 items-center justify-center lg:justify-start lg:px-5 border-b border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => handleNavClick('overview')}
            aria-label="Go to READYROOM Overview"
            className="rounded-lg p-1 focus-visible:outline-none"
          >
            <span className="hidden lg:inline-flex">
              <BrandMark />
            </span>
            <span className="inline-flex lg:hidden">
              <BrandMark compact />
            </span>
          </button>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-2.5 lg:px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavItemActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                title={item.label}
                className={`relative flex w-full items-center justify-center lg:justify-start gap-3 rounded-lg px-2.5 lg:px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {active && (
                  <span
                    className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[var(--accent)]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  size={18}
                  className={active ? 'shrink-0 text-[var(--accent)]' : 'shrink-0'}
                />
                <span className="hidden lg:inline truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Local Profile Card */}
        <div className="border-t border-[var(--border-hairline)] p-2.5 lg:p-3.5">
          <button
            type="button"
            onClick={() => handleNavClick('settings')}
            aria-label="Open local profile and preferences"
            className="flex w-full items-center justify-center lg:justify-start gap-2.5 rounded-lg p-2 text-left hover:bg-[var(--bg-surface-subtle)] transition-colors"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <User size={15} />
            </span>
            <div className="hidden lg:block min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {preferences.userName || 'Personal Room'}
              </p>
              <p className="truncate text-[11px] text-[var(--text-muted)]">
                Local storage · {preferences.currency}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div
        id="readyroom-main-scroll"
        className="flex min-w-0 flex-1 flex-col md:h-full md:overflow-y-auto"
      >
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 md:h-16 shrink-0 items-center justify-between gap-2 sm:gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 sm:px-5 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] active:scale-95 transition-transform md:hidden"
            >
              <Menu size={19} />
            </button>
            <span className="truncate font-display text-[15px] font-semibold tracking-tight text-[var(--text-primary)] sm:text-base md:text-lg">
              {pageTitle}
            </span>

            <span
              className="hidden sm:block h-4 w-px shrink-0 bg-[var(--border-hairline)]"
              aria-hidden="true"
            />

            {/* Workspace Switcher Dropdown */}
            <div ref={switcherRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setSwitcherOpen((prev) => !prev)}
                aria-label="Switch workspace"
                aria-expanded={switcherOpen}
                className="inline-flex h-9 w-9 sm:h-8 sm:w-auto sm:max-w-[210px] items-center justify-center sm:justify-start gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] sm:px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] active:scale-95 transition-all"
              >
                <FolderKanban size={14} className="shrink-0 text-[var(--accent)]" />
                <span className="truncate hidden sm:inline">
                  {activePage === 'workspace-detail' && currentWorkspace
                    ? currentWorkspace.name
                    : 'Switch room'}
                </span>
                <ChevronDown size={13} className="hidden sm:inline shrink-0 opacity-75" />
              </button>

              {switcherOpen && (
                <div className="fixed left-3 right-3 top-[60px] max-w-[calc(100vw-24px)] sm:absolute sm:left-0 sm:right-auto sm:top-auto sm:mt-2 sm:w-72 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 shadow-[var(--shadow-elevated)] z-40">
                  <div className="flex items-center justify-between px-2 py-1.5 border-b border-[var(--border-hairline)]">
                    <span className="font-display text-xs font-semibold text-[var(--text-primary)]">
                      Active Workspaces
                    </span>
                    <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                      {activeWorkspaces.length}
                    </span>
                  </div>

                  {activeWorkspaces.length === 0 ? (
                    <div className="px-2 py-5 text-center">
                      <p className="text-xs text-[var(--text-muted)]">
                        No active workspaces yet.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSwitcherOpen(false);
                          openCreateWizard();
                        }}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                      >
                        <Plus size={13} />
                        Create Workspace
                      </button>
                    </div>
                  ) : (
                    <ul className="mt-1.5 max-h-64 overflow-y-auto space-y-0.5">
                      {activeWorkspaces.map((ws) => {
                        const tpl = getTemplateById(ws.templateId);
                        const isCurrent =
                          activePage === 'workspace-detail' && activeWorkspaceId === ws.id;
                        return (
                          <li key={ws.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setSwitcherOpen(false);
                                openWorkspace(ws.id, 'overview');
                              }}
                              className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-2 py-2 text-left transition-colors ${
                                isCurrent
                                  ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                                  : 'hover:bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <WorkspaceIcon
                                  icon={ws.icon}
                                  color={ws.accentColor}
                                  size="sm"
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                                    {ws.name}
                                  </p>
                                  <p className="truncate text-[11px] text-[var(--text-muted)]">
                                    {tpl.category}
                                  </p>
                                </div>
                              </div>
                              {isCurrent && (
                                <Check
                                  size={14}
                                  className="shrink-0 text-[var(--accent)]"
                                />
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-1.5 px-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSwitcherOpen(false);
                        openCreateWizard();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                    >
                      <FolderPlus size={13} />
                      New Workspace
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSwitcherOpen(false);
                        handleNavClick('workspaces');
                      }}
                      className="rounded-md px-2 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
                    >
                      View all
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Search READYROOM (Ctrl+K)"
              className="inline-flex h-9 w-9 sm:w-auto items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] sm:px-3 text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
            >
              <Search size={15} />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden lg:inline-block rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono-num text-[10px] text-[var(--text-muted)]">
                ⌘K
              </kbd>
            </button>

            {/* Quick Create Dropdown */}
            <div ref={quickMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setQuickMenuOpen((prev) => !prev)}
                aria-label="Quick create menu"
                aria-expanded={quickMenuOpen}
                className="inline-flex h-9 w-9 sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] sm:px-3 text-xs font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
              >
                <Plus size={15} />
                <span className="hidden sm:inline">New</span>
                <ChevronDown size={13} className="hidden sm:inline opacity-80" />
              </button>

              {quickMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 max-w-[calc(100vw-24px)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 shadow-[var(--shadow-elevated)] z-40">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickMenuOpen(false);
                      openCreateWizard();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
                  >
                    <FolderPlus size={14} className="text-[var(--accent)]" />
                    New Workspace
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickMenuOpen(false);
                      onQuickCreate('task');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
                  >
                    <CheckSquare size={14} className="text-[var(--accent)]" />
                    Quick Add Task
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickMenuOpen(false);
                      onQuickCreate('checklist');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
                  >
                    <ListChecks size={14} className="text-[var(--accent)]" />
                    Quick Checklist Item
                  </button>
                </div>
              )}
            </div>

            {/* Local Upcoming Reminders Indicator (sm+) */}
            <div ref={remindersRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setRemindersOpen((prev) => !prev)}
                aria-label={`Upcoming reminders (${urgentReminders.length})`}
                aria-expanded={remindersOpen}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                <Bell size={16} />
                {urgentReminders.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent)] px-1 font-mono-num text-[10px] font-bold text-[var(--accent-fg)]">
                    {urgentReminders.length > 9 ? '9+' : urgentReminders.length}
                  </span>
                )}
              </button>

              {remindersOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 shadow-[var(--shadow-elevated)] z-40">
                  <div className="flex items-center justify-between pb-2 border-b border-[var(--border-hairline)]">
                    <span className="font-display text-xs font-semibold text-[var(--text-primary)]">
                      Due Soon & Overdue
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRemindersOpen(false);
                        setActivePage('upcoming');
                      }}
                      className="text-[11px] font-medium text-[var(--accent)] hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  {urgentReminders.length === 0 ? (
                    <p className="py-5 text-center text-xs text-[var(--text-muted)]">
                      No overdue or upcoming items in the next 3 days.
                    </p>
                  ) : (
                    <ul className="mt-1.5 max-h-64 overflow-y-auto divide-y divide-[var(--border-hairline)]">
                      {urgentReminders.slice(0, 6).map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setRemindersOpen(false);
                              openWorkspace(
                                item.workspaceId,
                                item.kind === 'timeline' ? 'timeline' : 'tasks'
                              );
                            }}
                            className="flex w-full items-center justify-between gap-2 py-2 px-1.5 rounded-lg text-left hover:bg-[var(--bg-surface-subtle)]"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                                {item.title}
                              </p>
                              <p className="truncate text-[11px] text-[var(--text-muted)]">
                                {item.workspaceName}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 font-mono-num text-[11px] ${
                                item.overdue ? 'text-rose-500 font-medium' : 'text-amber-500'
                              }`}
                            >
                              {formatDisplayDate(item.date, preferences.dateFormat)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDarkActive ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              {isDarkActive ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* Quick Settings Access (Desktop/Tablet) */}
            <button
              type="button"
              onClick={() => handleNavClick('settings')}
              aria-label="Open Settings"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <Settings size={16} />
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main
          className={`mx-auto w-full min-w-0 max-w-[1320px] flex-1 overflow-x-clip px-3 sm:px-6 lg:px-8 pb-24 md:pb-10 ${
            preferences.density === 'compact' ? 'py-4' : 'py-4 sm:py-6'
          }`}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)] pb-safe md:hidden"
      >
        {MOBILE_PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(item.id);
          const showBadge = item.id === 'upcoming' && urgentReminders.length > 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors active:bg-[var(--bg-surface-subtle)] ${
                active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {active && (
                <span
                  className="absolute top-0 left-3 right-3 h-[2px] rounded-b-full bg-[var(--accent)]"
                  aria-hidden="true"
                />
              )}
              <span className="relative inline-flex">
                <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
                {showBadge && (
                  <span className="absolute -right-2 -top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-[var(--accent)] px-1 font-mono-num text-[9px] font-bold text-[var(--accent-fg)]">
                    {urgentReminders.length > 9 ? '9+' : urgentReminders.length}
                  </span>
                )}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className={`relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors active:bg-[var(--bg-surface-subtle)] ${
            ['templates', 'archive', 'settings'].includes(activePage)
              ? 'text-[var(--accent)]'
              : 'text-[var(--text-muted)]'
          }`}
        >
          {['templates', 'archive', 'settings'].includes(activePage) && (
            <span
              className="absolute top-0 left-3 right-3 h-[2px] rounded-b-full bg-[var(--accent)]"
              aria-hidden="true"
            />
          )}
          <Menu size={18} />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-black/65"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex h-full w-72 max-w-[82vw] flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)] will-change-transform pb-safe"
            >
              <div className="flex h-14 items-center justify-between border-b border-[var(--border-hairline)] px-4">
                <BrandMark />
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] active:scale-95 transition-all"
                >
                  <X size={18} />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = isNavItemActive(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`relative flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors active:bg-[var(--bg-surface-subtle)] ${
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]'
                      }`}
                    >
                      {active && (
                        <span
                          className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[var(--accent)]"
                          aria-hidden="true"
                        />
                      )}
                      <Icon
                        size={18}
                        className={active ? 'text-[var(--accent)]' : ''}
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="border-t border-[var(--border-hairline)] p-3">
                <button
                  type="button"
                  onClick={() => handleNavClick('settings')}
                  className="flex w-full items-center gap-2.5 rounded-lg p-2 text-left hover:bg-[var(--bg-surface-subtle)] transition-colors"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                    <User size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {preferences.userName || 'Personal Room'}
                    </p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">
                      Local storage · {preferences.currency}
                    </p>
                  </div>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
