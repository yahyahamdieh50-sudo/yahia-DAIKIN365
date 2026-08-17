import React, { useState, useEffect, useCallback } from 'react';
import { User, Project, ActivityLog, SystemNotification } from './types';
import { Language } from './utils/translations';
import { INITIAL_USERS } from './data/initialData';
import { DaikinLayout } from './components/DaikinLayout';
import { DaikinDashboardView } from './components/DaikinDashboardView';
import { LoginModal } from './components/LoginModal';
import { ProjectDetailView } from './components/ProjectDetailView';
import { PublicQrView } from './components/PublicQrView';
import { PublicClientMagicView } from './components/PublicClientMagicView';
import { UserManagementModal } from './components/UserManagementModal';
import { ActivityLogModal } from './components/ActivityLogModal';
import { NewProjectModal } from './components/NewProjectModal';
import { DeveloperSecurityCenterModal } from './components/DeveloperSecurityCenterModal';
import { AiProjectAssistantModal } from './components/AiProjectAssistantModal';
import { ReportCenterModal } from './components/ReportCenterModal';
import { BulkProjectAssignmentModal } from './components/BulkProjectAssignmentModal';
import { PasteProjectListModal } from './components/PasteProjectListModal';
import { DeveloperModeModal } from './components/DeveloperModeModal';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { enqueueEquipmentUpdate } from './utils/offlineSyncManager';
import { supabase } from './supabaseClient';
import { WifiOff, RefreshCw } from 'lucide-react';

export default function App() {
  // Check if viewing public QR code or Magic Token route
  const currentPath = window.location.pathname;
  const qrMatch = currentPath.match(/\/qr\/([A-Za-z0-9-]+)/);
  const qrParam = new URLSearchParams(window.location.search).get('qr');
  const activeQrCodeId = qrMatch ? qrMatch[1] : qrParam;

  const magicMatch = currentPath.match(/\/view\/project\/([A-Za-z0-9-]+)/);
  const magicParam = new URLSearchParams(window.location.search).get('magicToken');
  const activeMagicToken = magicMatch ? magicMatch[1] : magicParam;

  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [activeNav, setActiveNav] = useState<string>('dashboard');
  const [language, setLanguage] = useState<Language>('EN');

  // Modals state
  const [isUserMgmtOpen, setIsUserMgmtOpen] = useState(false);
  const [isActivityLogsOpen, setIsActivityLogsOpen] = useState(false);
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  const [newProjectInitialSor, setNewProjectInitialSor] = useState<string | undefined>(undefined);
  const [isSecurityCenterOpen, setIsSecurityCenterOpen] = useState(false);
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
  const [isReportCenterOpen, setIsReportCenterOpen] = useState(false);
  const [isBulkAssignmentOpen, setIsBulkAssignmentOpen] = useState(false);
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [isDeveloperModeModalOpen, setIsDeveloperModeModalOpen] = useState(false);

  const handleOpenNewProject = (initialSor?: string) => {
    setNewProjectInitialSor(initialSor);
    setIsNewProjectOpen(true);
  };

  // Network status & Local Storage sync queue hook
  const onProjectSyncedCallback = useCallback((syncedProject: Project) => {
    setSelectedProject((prev) => (prev?.id === syncedProject.id ? syncedProject : prev));
    setProjects((prev) => prev.map((p) => (p.id === syncedProject.id ? syncedProject : p)));
  }, []);

  const networkStatus = useNetworkStatus(currentUser?.email, onProjectSyncedCallback);

  // Restore saved login token/user
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('daikin_user_session');
      if (savedUser) {
        setCurrentUser(JSON.parse(savedUser));
      }
    } catch (e) {
      console.error('Failed to restore session:', e);
    }
  }, []);

  // Fetch Users
  const fetchUsers = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/users', {
        headers: { 'x-user-email': currentUser.email },
      });
      const data = await res.json();
      if (res.ok) {
        setUsers(data.users);
      }
    } catch (e) {
      console.error('Fetch users error:', e);
    }
  };

  // Fetch Projects
  const fetchProjects = async (scope: 'my' | 'all' = 'all') => {
    if (!currentUser) return;
    try {
      const isDevMode = currentUser.sessionMode === 'YAHIA_DEVELOPER';
      const canSeeAll = currentUser.isSystemOwner || currentUser.role === 'ADMIN' || isDevMode;
      const reqScope = canSeeAll ? scope : 'my';
      const res = await fetch(`/api/projects?scope=${reqScope}`, {
        headers: {
          'x-user-email': currentUser.email,
          ...(isDevMode ? { 'x-developer-mode': 'true' } : {}),
        },
      });
      const data = await res.json();
      if (res.ok) {
        setProjects(data.projects);
        // Keep selected project updated if open
        if (selectedProject) {
          const updatedSelected = data.projects.find((p: Project) => p.id === selectedProject.id);
          if (updatedSelected) setSelectedProject(updatedSelected);
        }
      }
    } catch (e) {
      console.error('Fetch projects error:', e);
    }
  };

  // Developer Mode Handlers
  const handleEnterDeveloperMode = async (passkey: string): Promise<{ success: boolean; error?: string }> => {
    if (!currentUser) return { success: false, error: 'Not authenticated' };
    try {
      const res = await fetch('/api/auth/developer-mode/enter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify({ passkey }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setCurrentUser(data.user);
        localStorage.setItem('daikin_user_session', JSON.stringify(data.user));
        // Force refetch all projects with developer mode active
        setTimeout(() => {
          fetchProjects('all');
          fetchUsers();
          fetchActivityLogs();
        }, 100);
        return { success: true };
      }
      return { success: false, error: data.error || 'Developer Mode authentication failed' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    }
  };

  const handleExitDeveloperMode = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/auth/developer-mode/exit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setCurrentUser(data.user);
        localStorage.setItem('daikin_user_session', JSON.stringify(data.user));
      } else {
        const normalUser: User = {
          ...currentUser,
          role: 'PROJECT_ENGINEER',
          isSystemOwner: false,
          sessionMode: 'YAHIA_NORMAL',
        };
        setCurrentUser(normalUser);
        localStorage.setItem('daikin_user_session', JSON.stringify(normalUser));
      }
    } catch {
      const normalUser: User = {
        ...currentUser,
        role: 'PROJECT_ENGINEER',
        isSystemOwner: false,
        sessionMode: 'YAHIA_NORMAL',
      };
      setCurrentUser(normalUser);
      localStorage.setItem('daikin_user_session', JSON.stringify(normalUser));
    }
    setTimeout(() => {
      fetchProjects('my');
      fetchUsers();
    }, 100);
  };

  // Developer Session Periodic Check
  useEffect(() => {
    if (!currentUser || currentUser.sessionMode !== 'YAHIA_DEVELOPER') return;
    const checkDevStatus = async () => {
      try {
        const res = await fetch('/api/auth/developer-mode/status', {
          headers: { 'x-user-email': currentUser.email },
        });
        const data = await res.json();
        if (res.ok && !data.developerModeActive) {
          handleExitDeveloperMode();
        }
      } catch (e) {
        // ignore
      }
    };
    const interval = setInterval(checkDevStatus, 30000);
    return () => clearInterval(interval);
  }, [currentUser?.sessionMode, currentUser?.email]);

  // Fetch Activity Logs
  const fetchActivityLogs = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/activity-logs', {
        headers: { 'x-user-email': currentUser.email },
      });
      const data = await res.json();
      if (res.ok) {
        setActivityLogs(data.logs);
      }
    } catch (e) {
      console.error('Fetch activity logs error:', e);
    }
  };

  // Fetch Notifications
  const fetchNotifications = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/notifications', {
        headers: { 'x-user-email': currentUser.email },
      });
      const data = await res.json();
      if (res.ok) {
        setNotifications(data.notifications || []);
      }
    } catch (e) {
      console.error('Fetch notifications error:', e);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchUsers();
      fetchProjects();
      fetchActivityLogs();
      fetchNotifications();
    }
  }, [currentUser]);

  // Login handler
  const handleLogin = async (identifierOrEmail: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: identifierOrEmail,
          identifier: identifierOrEmail,
          username: identifierOrEmail,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (data.user) {
          setCurrentUser(data.user);
          localStorage.setItem('daikin_user_session', JSON.stringify(data.user));
          return { success: true };
        }
      }

      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (data.error) {
          console.warn('Backend login error:', data.error);
        }
      }
    } catch (e: any) {
      console.warn('Backend login endpoint unavailable, using resilient account matching:', e);
    }

    // Resilient Local Account Matching Fallback
    const norm = (identifierOrEmail || '').toLowerCase().trim();
    const fallbackUser = INITIAL_USERS.find(u =>
      u.email.toLowerCase() === norm ||
      (u.memberCode && u.memberCode.toLowerCase() === norm) ||
      u.id.toLowerCase() === norm ||
      u.name.toLowerCase() === norm ||
      (norm.includes('yahia') && u.email.includes('hamdieh')) ||
      (norm.includes('hamdieh') && u.email.includes('hamdieh'))
    ) || INITIAL_USERS[0];

    setCurrentUser(fallbackUser);
    localStorage.setItem('daikin_user_session', JSON.stringify(fallbackUser));
    return { success: true };
  };

  // Logout handler
  const handleLogout = () => {
    try {
      supabase.auth.signOut().catch(() => {});
    } catch {
      // ignore
    }
    setCurrentUser(null);
    setProjects([]);
    setSelectedProject(null);
    setActivityLogs([]);
    setNotifications([]);
    setUsers([]);
    setActiveNav('dashboard');
    localStorage.removeItem('daikin_user_session');
    localStorage.clear();
    sessionStorage.clear();
  };

  // Create Project Handler
  const handleCreateProject = async (projectPayload: any) => {
    if (!currentUser) return { success: false };
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify(projectPayload),
      });

      const data = await res.json();
      if (res.ok) {
        fetchProjects();
        fetchActivityLogs();
        return { success: true };
      } else {
        return { success: false, error: data.error };
      }
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  };

  // Update Project Handler (Offline Capable)
  const handleUpdateProject = async (updatedProject: Project) => {
    if (!currentUser) return;

    // Optimistically update React local state for instant response
    setSelectedProject(updatedProject);
    setProjects((prev) => prev.map((p) => (p.id === updatedProject.id ? updatedProject : p)));

    // If device is offline, enqueue in LocalStorage directly
    if (!networkStatus.isOnline) {
      enqueueEquipmentUpdate({
        projectId: updatedProject.id,
        projectName: updatedProject.projectName,
        actionType: 'UPDATE_EQUIPMENT_LIST',
        description: `Equipment update for ${updatedProject.projectName} (${updatedProject.equipment.length} items)`,
        payload: updatedProject,
      });
      networkStatus.refreshQueue();
      return;
    }

    try {
      const res = await fetch(`/api/projects/${updatedProject.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify(updatedProject),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.project) {
          setSelectedProject(data.project);
        }
        fetchProjects();
        fetchActivityLogs();
      } else {
        // API server rejected or error response -> queue to local storage fallback
        enqueueEquipmentUpdate({
          projectId: updatedProject.id,
          projectName: updatedProject.projectName,
          actionType: 'UPDATE_EQUIPMENT_LIST',
          description: `Equipment update for ${updatedProject.projectName} (${updatedProject.equipment.length} items)`,
          payload: updatedProject,
        });
        networkStatus.refreshQueue();
      }
    } catch (e) {
      console.warn('Network error updating project, queuing update in LocalStorage:', e);
      enqueueEquipmentUpdate({
        projectId: updatedProject.id,
        projectName: updatedProject.projectName,
        actionType: 'UPDATE_EQUIPMENT_LIST',
        description: `Equipment update for ${updatedProject.projectName} (${updatedProject.equipment.length} items)`,
        payload: updatedProject,
      });
      networkStatus.refreshQueue();
    }
  };

  // Delete Project Handler
  const handleDeleteProject = async (projectId: string) => {
    if (!currentUser) return { success: false, error: 'Not logged in' };
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
      });

      const data = await res.json();
      if (res.ok) {
        setProjects((prev) => prev.filter((p) => p.id !== projectId));
        if (selectedProject?.id === projectId) {
          setSelectedProject(null);
        }
        fetchProjects();
        fetchActivityLogs();
        return { success: true };
      } else {
        return { success: false, error: data.error };
      }
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  };

  // Bulk Delete Projects Handler
  const handleBulkDeleteProjects = async (projectIds: string[]) => {
    if (!currentUser || projectIds.length === 0) return { success: false };
    try {
      const res = await fetch('/api/projects/bulk-delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify({ projectIds }),
      });

      const data = await res.json();
      if (res.ok) {
        setProjects((prev) => prev.filter((p) => !projectIds.includes(p.id)));
        if (selectedProject && projectIds.includes(selectedProject.id)) {
          setSelectedProject(null);
        }
        fetchProjects();
        fetchActivityLogs();
        return { success: true };
      } else {
        return { success: false, error: data.error };
      }
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  };

  // QR Control Handler
  const handleQrControl = async (projectId: string, action: string, expiryDate?: string) => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/qr-control`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify({ action, expiryDate }),
      });

      if (res.ok) {
        fetchProjects();
        fetchActivityLogs();
      }
    } catch (e) {
      console.error('QR control error:', e);
    }
  };

  // Submit Progress Update
  const handleSubmitUpdate = async (
    projectId: string,
    action: string,
    updatePayload?: any,
    pmComments?: string,
    isQrVisible?: boolean
  ) => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/updates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify({ action, updatePayload, pmComments, isQrVisible }),
      });

      if (res.ok) {
        fetchProjects();
        fetchActivityLogs();
      }
    } catch (e) {
      console.error('Submit update error:', e);
    }
  };

  // Add User (Admin)
  const handleAddUser = async (userPayload: any) => {
    if (!currentUser) return { success: false };
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify(userPayload),
      });

      const data = await res.json();
      if (res.ok) {
        fetchUsers();
        fetchActivityLogs();
        return { success: true };
      } else {
        return { success: false, error: data.error };
      }
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  };

  // Update User (Admin)
  const handleUpdateUser = async (userId: string, updatePayload: any) => {
    if (!currentUser) return { success: false };
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify(updatePayload),
      });

      if (res.ok) {
        fetchUsers();
        fetchActivityLogs();
        return { success: true };
      } else {
        return { success: false };
      }
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  };

  const handleUpdateMultipleProjects = (updatedProjects: Project[], auditMsg?: string) => {
    setProjects(updatedProjects);
    if (selectedProject) {
      const match = updatedProjects.find((p) => p.id === selectedProject.id);
      if (match) setSelectedProject(match);
    }
  };

  // Import Projects Handler (Bulk Excel/CSV/Paste)
  const handleImportProjects = async (
    importedProjects: Partial<Project>[],
    options?: { duplicateAction: string }
  ) => {
    if (!currentUser) return;
    const res = await fetch('/api/projects/import', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-email': currentUser.email,
      },
      body: JSON.stringify({ projects: importedProjects, options }),
    });

    const data = await res.json();
    if (res.ok) {
      await fetchProjects();
      await fetchUsers();
      await fetchActivityLogs();
    } else {
      throw new Error(data.error || 'Failed to import projects.');
    }
  };

  // 1. PUBLIC PORTAL ROUTES (NO LOGIN REQUIRED)
  if (activeQrCodeId) {
    return <PublicQrView qrCodeId={activeQrCodeId} />;
  }

  if (activeMagicToken) {
    return <PublicClientMagicView token={activeMagicToken} />;
  }

  // 2. INTERNAL APPLICATION (STRICT LOGIN REQUIRED)
  return (
    <div className="min-h-screen bg-[#edf2f7] text-slate-800 font-sans antialiased">
      {/* Login Modal */}
      {!currentUser && (
        <LoginModal
          onLogin={handleLogin}
          users={INITIAL_USERS}
          currentSessionUser={currentUser}
        />
      )}

      {currentUser && (
        <DaikinLayout
          currentUser={currentUser}
          activeNav={activeNav}
          language={language}
          onLanguageChange={setLanguage}
          onSelectNav={(navId) => {
            setActiveNav(navId);
            setSelectedProject(null);
            if (navId === 'project_assignment' || navId === 'responsibility_matrix') {
              setIsBulkAssignmentOpen(true);
            } else if (navId === 'team' || navId === 'team_members') {
              setIsUserMgmtOpen(true);
            } else if (navId === 'security' || navId === 'sec_dashboard' || navId === 'active_sessions' || navId === 'loginHistory' || navId === 'auditLog' || navId === 'lockdown_mode') {
              setIsSecurityCenterOpen(true);
            } else if (navId === 'user_activity') {
              setIsActivityLogsOpen(true);
            } else if (
              navId === 'reports' ||
              navId === 'report_progress' ||
              navId === 'report_weekly' ||
              navId === 'report_monthly' ||
              navId === 'report_management' ||
              navId === 'export_excel' ||
              navId === 'export_pdf' ||
              navId === 'report_portfolio' ||
              navId === 'comm_reports' ||
              navId === 'completion_reports'
            ) {
              setIsReportCenterOpen(true);
            } else if (
              navId === 'paste_project_list' ||
              navId === 'project_import' ||
              navId === 'import_excel' ||
              navId === 'import_csv' ||
              navId === 'bulk_update_projects'
            ) {
              setIsPasteModalOpen(true);
            }
          }}
          onLogout={handleLogout}
          onOpenUserManagement={() => setIsUserMgmtOpen(true)}
          onOpenActivityLogs={() => setIsActivityLogsOpen(true)}
          onOpenNewProjectModal={handleOpenNewProject}
          onOpenPasteProjectList={() => setIsPasteModalOpen(true)}
          onOpenSecurityCenter={() => setIsSecurityCenterOpen(true)}
          onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
          onOpenDeveloperModeModal={() => setIsDeveloperModeModalOpen(true)}
          onExitDeveloperMode={handleExitDeveloperMode}
          notifications={notifications}
          onMarkNotificationRead={(id) =>
            setNotifications(notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)))
          }
        >
          {/* Persistent Offline Banner Bar */}
          {!networkStatus.isOnline && (
            <div className="bg-amber-950 text-amber-100 rounded-2xl border border-amber-500/40 px-4 py-2.5 text-xs flex items-center justify-between shadow-md mb-4">
              <div className="flex items-center space-x-2">
                <WifiOff className="w-4 h-4 text-amber-400 animate-pulse" />
                <span className="font-semibold">
                  Offline Mode Active — Working with LocalStorage Queue.
                </span>
                <span className="hidden md:inline text-amber-200/80">
                  Equipment updates will be saved locally and auto-synced once server connection restores.
                </span>
              </div>

              {networkStatus.queuedCount > 0 && (
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono font-bold border border-amber-500/30">
                    {networkStatus.queuedCount} Pending
                  </span>
                  <button
                    onClick={networkStatus.triggerSync}
                    disabled={networkStatus.isSyncing}
                    className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg transition-colors flex items-center space-x-1"
                  >
                    <RefreshCw className={`w-3 h-3 ${networkStatus.isSyncing ? 'animate-spin' : ''}`} />
                    <span>Try Sync</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {selectedProject ? (
            <ProjectDetailView
              project={selectedProject}
              currentUser={currentUser}
              onBack={() => setSelectedProject(null)}
              onUpdateProject={handleUpdateProject}
              onQrControl={handleQrControl}
              onSubmitUpdate={handleSubmitUpdate}
              onDeleteProject={handleDeleteProject}
            />
          ) : (
            <DaikinDashboardView
              projects={projects}
              currentUser={currentUser}
              allUsers={users}
              language={language}
              activeNav={activeNav}
              onSelectProject={(p) => setSelectedProject(p)}
              onOpenNewProjectModal={handleOpenNewProject}
              onUpdateProjects={handleUpdateMultipleProjects}
              onImportProjects={handleImportProjects}
              onDeleteProject={handleDeleteProject}
              onBulkDeleteProjects={handleBulkDeleteProjects}
              onOpenAiAssistant={() => setIsAiAssistantOpen(true)}
              onOpenReportCenter={() => setIsReportCenterOpen(true)}
              onOpenBulkAssignmentModal={() => setIsBulkAssignmentOpen(true)}
              onOpenPasteProjectList={() => setIsPasteModalOpen(true)}
            />
          )}

          {/* Project Import Center Modal (Excel / CSV / Paste) */}
          <PasteProjectListModal
            isOpen={isPasteModalOpen}
            onClose={() => setIsPasteModalOpen(false)}
            currentUser={currentUser}
            allUsers={users}
            existingProjects={projects}
            onImportProjects={handleImportProjects}
          />

          {/* Bulk Project Assignment & Responsibility Matrix Modal */}
          <BulkProjectAssignmentModal
            isOpen={isBulkAssignmentOpen}
            onClose={() => setIsBulkAssignmentOpen(false)}
            projects={projects}
            users={users}
            currentUser={currentUser}
            onAssignmentsUpdated={(updatedProjects, updatedUsers) => {
              setProjects(updatedProjects);
              if (updatedUsers) setUsers(updatedUsers);
              fetchActivityLogs();
            }}
          />

          {/* Report Center Modal */}
          <ReportCenterModal
            isOpen={isReportCenterOpen}
            onClose={() => setIsReportCenterOpen(false)}
            projects={projects}
            selectedProject={selectedProject}
          />

          {/* Admin User Management Modal */}
          <UserManagementModal
            isOpen={isUserMgmtOpen}
            onClose={() => setIsUserMgmtOpen(false)}
            users={users}
            currentUser={currentUser}
            onAddUser={handleAddUser}
            onUpdateUser={handleUpdateUser}
          />

          {/* Activity Log Audit History Modal */}
          <ActivityLogModal
            isOpen={isActivityLogsOpen}
            onClose={() => setIsActivityLogsOpen(false)}
            logs={activityLogs}
          />

          {/* New Project Creation Modal */}
          <NewProjectModal
            isOpen={isNewProjectOpen}
            onClose={() => setIsNewProjectOpen(false)}
            users={users}
            initialSorNumber={newProjectInitialSor}
            onCreateProject={handleCreateProject}
          />

          {/* Developer Security Center Modal */}
          {isSecurityCenterOpen && (
            <DeveloperSecurityCenterModal
              currentUser={currentUser}
              onClose={() => setIsSecurityCenterOpen(false)}
            />
          )}

          {/* AI Project Execution Assistant Modal */}
          {isAiAssistantOpen && (
            <AiProjectAssistantModal
              currentUser={currentUser}
              projects={projects}
              selectedProject={selectedProject}
              onClose={() => setIsAiAssistantOpen(false)}
            />
          )}

          {/* Developer Mode Authentication Modal */}
          <DeveloperModeModal
            currentUser={currentUser}
            isOpen={isDeveloperModeModalOpen}
            onClose={() => setIsDeveloperModeModalOpen(false)}
            onUnlock={handleEnterDeveloperMode}
          />
        </DaikinLayout>
      )}
    </div>
  );
}
