import { useState } from 'react';
import { MotionConfig } from 'motion/react';
import { AppShell } from './components/AppShell';
import { CommandPalette } from './components/CommandPalette';
import { ConfirmDialog } from './components/ConfirmDialog';
import { QuickCreateModal } from './components/QuickCreateModal';
import { ToastContainer } from './components/ToastContainer';
import { WorkspaceWizardModal } from './components/WorkspaceWizardModal';
import { AppProvider, useApp } from './context/AppContext';
import { AllTasksPage } from './pages/AllTasksPage';
import { ArchivePage } from './pages/ArchivePage';
import { DashboardPage } from './pages/DashboardPage';
import { SettingsPage } from './pages/SettingsPage';
import { TemplatesPage } from './pages/TemplatesPage';
import { UpcomingPage } from './pages/UpcomingPage';
import { WorkspaceDetailPage } from './pages/WorkspaceDetailPage';
import { WorkspacesPage } from './pages/WorkspacesPage';

function ReadyroomRoot() {
  const { isLoading, activePage } = useApp();
  const [quickCreateState, setQuickCreateState] = useState<{
    open: boolean;
    mode: 'task' | 'checklist';
  }>({ open: false, mode: 'task' });

  const openQuickCreate = (mode: 'task' | 'checklist') => {
    setQuickCreateState({ open: true, mode });
  };

  return (
    <>
      <AppShell onQuickCreate={openQuickCreate}>
        {isLoading ? (
          <div className="space-y-4 py-4" aria-label="Loading workspace">
            <div className="h-24 w-full animate-pulse rounded-xl bg-[var(--bg-surface)]" />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-24 animate-pulse rounded-xl bg-[var(--bg-surface)]"
                />
              ))}
            </div>
          </div>
        ) : (
          <div>
            {activePage === 'overview' && (
              <DashboardPage onQuickCreate={openQuickCreate} />
            )}
            {activePage === 'workspaces' && <WorkspacesPage />}
            {activePage === 'upcoming' && <UpcomingPage />}
            {activePage === 'tasks' && (
              <AllTasksPage onQuickAddTask={() => openQuickCreate('task')} />
            )}
            {activePage === 'templates' && <TemplatesPage />}
            {activePage === 'archive' && <ArchivePage />}
            {activePage === 'settings' && <SettingsPage />}
            {activePage === 'workspace-detail' && <WorkspaceDetailPage />}
          </div>
        )}
      </AppShell>

      <CommandPalette />
      <WorkspaceWizardModal />
      <QuickCreateModal
        open={quickCreateState.open}
        mode={quickCreateState.mode}
        onClose={() => setQuickCreateState((prev) => ({ ...prev, open: false }))}
      />
      <ConfirmDialog />
      <ToastContainer />
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <ReadyroomRoot />
      </AppProvider>
    </MotionConfig>
  );
}
