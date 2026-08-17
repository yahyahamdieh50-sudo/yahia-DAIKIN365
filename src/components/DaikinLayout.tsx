import React, { useState, useEffect } from 'react';
import { User, SystemNotification } from '../types';
import { DaikinLogo } from './DaikinLogo';
import { Language, getTranslation } from '../utils/translations';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Calendar,
  FileCheck,
  FileText,
  Wrench,
  Gauge,
  AlertTriangle,
  HardHat,
  Cpu,
  Award,
  BarChart3,
  Upload,
  Users,
  Shield,
  Settings,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Bell,
  Menu,
  X,
  LogOut,
  User as UserIcon,
  Search,
  PlusCircle,
  FileSpreadsheet,
  Building,
  HelpCircle,
  Info,
  Sparkles,
  KeyRound,
  Terminal,
} from 'lucide-react';

interface SubMenuItem {
  id: string;
  labelKey: keyof typeof import('../utils/translations').translations.EN;
  badge?: number | string;
  badgeColor?: string;
}

interface NavSection {
  id: string;
  labelKey: keyof typeof import('../utils/translations').translations.EN;
  icon: any;
  badge?: number | string;
  badgeColor?: string;
  isBlockedIndicator?: boolean;
  submenus?: SubMenuItem[];
  requiresOwner?: boolean;
  requiresTeamAccess?: boolean;
}

interface DaikinLayoutProps {
  currentUser: User;
  activeNav: string;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onSelectNav: (navId: string) => void;
  onLogout: () => void;
  onOpenUserManagement: () => void;
  onOpenActivityLogs: () => void;
  onOpenNewProjectModal: () => void;
  onOpenPasteProjectList?: () => void;
  onOpenSecurityCenter?: () => void;
  onOpenAiAssistant?: () => void;
  onOpenDeveloperModeModal?: () => void;
  onExitDeveloperMode?: () => void;
  notifications: SystemNotification[];
  onMarkNotificationRead: (id: string) => void;
  children: React.ReactNode;
}

export function DaikinLayout({
  currentUser,
  activeNav,
  language,
  onLanguageChange,
  onSelectNav,
  onLogout,
  onOpenUserManagement,
  onOpenActivityLogs,
  onOpenNewProjectModal,
  onOpenPasteProjectList,
  onOpenSecurityCenter,
  onOpenAiAssistant,
  onOpenDeveloperModeModal,
  onExitDeveloperMode,
  notifications,
  onMarkNotificationRead,
  children,
}: DaikinLayoutProps) {
  // Read initial collapsed state from localStorage
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('daikin_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    my_projects: true,
    my_actions: true,
  });

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [activeTooltip, setActiveTooltip] = useState<string | null>(null);

  const isRtl = language === 'AR';
  const t = (key: Parameters<typeof getTranslation>[1], params?: Record<string, string | number>) =>
    getTranslation(language, key, params);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const toggleSidebarCollapse = () => {
    const nextState = !isCollapsed;
    setIsCollapsed(nextState);
    try {
      localStorage.setItem('daikin_sidebar_collapsed', String(nextState));
    } catch {
      // ignore
    }
  };

  const toggleSectionExpand = (sectionId: string) => {
    if (isCollapsed) {
      setIsCollapsed(false);
      try {
        localStorage.setItem('daikin_sidebar_collapsed', 'false');
      } catch {}
    }
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  // Check user permissions for Team and Security sections
  const isOwner = currentUser.role === 'SYSTEM_OWNER' || currentUser.isSystemOwner;
  const isTeamAuthorized =
    isOwner || currentUser.role === 'ADMIN' || currentUser.role === 'PROJECT_MANAGER';

  // Master list of 17 HVAC menu sections matching prompt requirements
  const navSections: NavSection[] = [
    {
      id: 'dashboard',
      labelKey: 'dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'my_projects',
      labelKey: 'myProjects',
      icon: FolderKanban,
      submenus: [
        { id: 'active_projects', labelKey: 'activeProjects' },
        { id: 'completed_projects', labelKey: 'completedProjects' },
        { id: 'on_hold_projects', labelKey: 'onHoldProjects' },
        { id: 'delayed_projects', labelKey: 'delayedProjects' },
        { id: 'my_favorites', labelKey: 'myFavorites' },
      ],
    },
    {
      id: 'my_actions',
      labelKey: 'myActions',
      icon: CheckSquare,
      badge: 12,
      badgeColor: 'bg-[#0073e6] text-white',
      submenus: [
        { id: 'actions_today', labelKey: 'actionsToday', badge: 4, badgeColor: 'bg-red-500 text-white' },
        { id: 'overdue_actions', labelKey: 'overdueActions', badge: 3, badgeColor: 'bg-red-600 text-white' },
        { id: 'waiting_client', labelKey: 'waitingClient' },
        { id: 'waiting_consultant', labelKey: 'waitingConsultant' },
        { id: 'waiting_subcontractor', labelKey: 'waitingSubcontractor' },
        { id: 'waiting_daikin', labelKey: 'waitingDaikin' },
        { id: 'completed_actions', labelKey: 'completedActions' },
      ],
    },
    {
      id: 'project_schedule',
      labelKey: 'projectSchedule',
      icon: Calendar,
      submenus: [
        { id: 'master_schedule', labelKey: 'masterSchedule' },
        { id: 'upcoming_activities', labelKey: 'upcomingActivities' },
        { id: 'milestones', labelKey: 'milestones' },
        { id: 'delayed_activities', labelKey: 'delayedActivities' },
        { id: 'planned_vs_actual', labelKey: 'plannedVsActual' },
        { id: 'gantt_view', labelKey: 'ganttView' },
      ],
    },
    {
      id: 'approvals',
      labelKey: 'approvals',
      icon: FileCheck,
      badge: 18,
      badgeColor: 'bg-amber-500 text-white',
      submenus: [
        { id: 'pending_approvals', labelKey: 'pendingApprovals', badge: 18 },
        { id: 'approved', labelKey: 'approved' },
        { id: 'rejected', labelKey: 'rejected' },
        { id: 'resubmission_required', labelKey: 'resubmissionRequired' },
      ],
    },
    {
      id: 'engineering_documents',
      labelKey: 'engineeringDocuments',
      icon: FileText,
      badge: 8,
      badgeColor: 'bg-[#0073e6] text-white',
      submenus: [
        { id: 'material_submittals', labelKey: 'materialSubmittals' },
        { id: 'method_statements', labelKey: 'methodStatements' },
        { id: 'msra', labelKey: 'msra' },
        { id: 'mir', labelKey: 'mir' },
        { id: 'wir', labelKey: 'wir' },
        { id: 'drawings', labelKey: 'drawings' },
        { id: 'heat_load_calc', labelKey: 'heatLoadCalc' },
        { id: 'pump_head_calc', labelKey: 'pumpHeadCalc' },
        { id: 'tech_submittals', labelKey: 'techSubmittals' },
      ],
    },
    {
      id: 'installation',
      labelKey: 'installation',
      icon: Wrench,
      submenus: [
        { id: 'chillers_inst', labelKey: 'chillers' },
        { id: 'ahus_inst', labelKey: 'ahus' },
        { id: 'fahus_inst', labelKey: 'fahus' },
        { id: 'pumps_inst', labelKey: 'pumps' },
        { id: 'vrv_inst', labelKey: 'vrv' },
        { id: 'piping_inst', labelKey: 'piping' },
        { id: 'electrical_inst', labelKey: 'electricalWorks' },
        { id: 'controls_inst', labelKey: 'controls' },
        { id: 'bms_cpm_inst', labelKey: 'bmsCpm' },
      ],
    },
    {
      id: 'commissioning',
      labelKey: 'commissioning',
      icon: Gauge,
      isBlockedIndicator: true,
      submenus: [
        { id: 'comm_readiness', labelKey: 'commReadiness' },
        { id: 'pre_startup', labelKey: 'preStartupChecklist' },
        { id: 'water_quality', labelKey: 'waterQuality', badge: 'FAILED', badgeColor: 'bg-red-500 text-white' },
        { id: 'testing_comm', labelKey: 'testingComm' },
        { id: 'bms_integration', labelKey: 'bmsIntegration' },
        { id: 'comm_reports', labelKey: 'commReports' },
      ],
    },
    {
      id: 'snags_ncr',
      labelKey: 'snagsNcr',
      icon: AlertTriangle,
      badge: 5,
      badgeColor: 'bg-red-500 text-white',
      submenus: [
        { id: 'open_snags', labelKey: 'openSnags', badge: 5, badgeColor: 'bg-red-500 text-white' },
        { id: 'snags_in_progress', labelKey: 'inProgress' },
        { id: 'submitted_closure', labelKey: 'submittedClosure' },
        { id: 'closed_snags', labelKey: 'closedSnags' },
        { id: 'ncr', labelKey: 'ncr' },
        { id: 'overdue_snags', labelKey: 'overdueSnags' },
      ],
    },
    {
      id: 'site_activities',
      labelKey: 'siteActivities',
      icon: HardHat,
      submenus: [
        { id: 'daily_progress', labelKey: 'dailyProgress' },
        { id: 'progress_photos', labelKey: 'progressPhotos' },
        { id: 'site_visits', labelKey: 'siteVisits' },
        { id: 'manpower', labelKey: 'manpower' },
        { id: 'shutdown_activities', labelKey: 'shutdownActivities' },
        { id: 'ptw_permits', labelKey: 'ptwPermits' },
        { id: 'lifting_activities', labelKey: 'liftingActivities' },
      ],
    },
    {
      id: 'equipment_assets',
      labelKey: 'equipmentAssets',
      icon: Cpu,
      submenus: [
        { id: 'asset_register', labelKey: 'assetRegister' },
        { id: 'equipment_schedule', labelKey: 'equipmentSchedule' },
        { id: 'chillers_equip', labelKey: 'chillers' },
        { id: 'ahus_fahus_equip', labelKey: 'ahusFahus' },
        { id: 'pumps_equip', labelKey: 'pumps' },
        { id: 'vrv_equip', labelKey: 'vrvUnits' },
        { id: 'model_serial', labelKey: 'modelSerial' },
        { id: 'equipment_qr', labelKey: 'equipmentQr' },
        { id: 'warranty', labelKey: 'warranty' },
      ],
    },
    {
      id: 'handover',
      labelKey: 'handover',
      icon: Award,
      submenus: [
        { id: 'handover_readiness', labelKey: 'handoverReadiness' },
        { id: 'om_manuals', labelKey: 'omManuals' },
        { id: 'handover_warranty', labelKey: 'warranty' },
        { id: 'training', labelKey: 'training' },
        { id: 'as_built_drawings', labelKey: 'asBuiltDrawings' },
        { id: 'completion_reports', labelKey: 'completionReports' },
        { id: 'final_snags', labelKey: 'finalSnags' },
        { id: 'handover_package', labelKey: 'handoverPackage' },
      ],
    },
    {
      id: 'reports',
      labelKey: 'reports',
      icon: BarChart3,
      submenus: [
        { id: 'report_progress', labelKey: 'projectProgressReport' },
        { id: 'report_weekly', labelKey: 'weeklyReport' },
        { id: 'report_monthly', labelKey: 'monthlyReport' },
        { id: 'report_management', labelKey: 'managementReport' },
        { id: 'export_excel', labelKey: 'excelExport' },
        { id: 'export_pdf', labelKey: 'pdfExport' },
        { id: 'report_portfolio', labelKey: 'portfolioReport' },
      ],
    },
    {
      id: 'project_import',
      labelKey: 'projectImport',
      icon: Upload,
      submenus: [
        { id: 'data_quality', labelKey: 'dataQualityChecker' },
        { id: 'paste_project_list', labelKey: 'pasteProjectList' },
        { id: 'import_excel', labelKey: 'importExcel' },
        { id: 'import_csv', labelKey: 'importCsv' },
        { id: 'bulk_update_projects', labelKey: 'bulkUpdateProjects' },
        { id: 'import_history', labelKey: 'importHistory' },
      ],
    },
    {
      id: 'team',
      labelKey: 'team',
      icon: Users,
      requiresTeamAccess: true,
      submenus: [
        { id: 'team_members', labelKey: 'teamMembers' },
        { id: 'project_assignment', labelKey: 'projectAssignment' },
        { id: 'responsibility_matrix', labelKey: 'responsibilityMatrix' },
        { id: 'user_activity', labelKey: 'userActivity' },
      ],
    },
    {
      id: 'security',
      labelKey: 'security',
      icon: Shield,
      requiresOwner: true,
      submenus: [
        { id: 'sec_dashboard', labelKey: 'secDashboard' },
        { id: 'active_sessions', labelKey: 'activeSessions' },
        { id: 'loginHistory', labelKey: 'loginHistory' },
        { id: 'auditLog', labelKey: 'auditLog' },
        { id: 'public_links', labelKey: 'publicLinks' },
        { id: 'qr_access', labelKey: 'qrAccess' },
        { id: 'security_alerts', labelKey: 'securityAlerts' },
        { id: 'lockdown_mode', labelKey: 'lockdownMode' },
      ],
    },
    {
      id: 'settings',
      labelKey: 'settings',
      icon: Settings,
    },
  ];

  const visibleNavSections = navSections.filter((section) => {
    if (section.requiresOwner && !isOwner) return false;
    if (section.requiresTeamAccess && !isTeamAuthorized) return false;
    return true;
  });

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`min-h-screen bg-[#f4f7f9] text-slate-800 flex font-sans antialiased ${
        isRtl ? 'text-right' : 'text-left'
      }`}
    >
      {/* Mobile Backdrop */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 bg-slate-900/60 z-40 lg:hidden backdrop-blur-sm"
        />
      )}

      {/* LEFT SIDEBAR */}
      <aside
        className={`fixed lg:sticky top-0 h-screen bg-white border-r border-slate-200/90 z-50 flex flex-col justify-between transition-all duration-300 ease-in-out shrink-0 shadow-sm ${
          isCollapsed ? 'w-20' : 'w-64'
        } ${
          mobileSidebarOpen
            ? 'translate-x-0'
            : isRtl
            ? 'translate-x-full lg:translate-x-0'
            : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex-1 flex flex-col overflow-y-auto custom-scrollbar">
          {/* Daikin Logo Header */}
          <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
            <div className="flex items-center space-x-2 rtl:space-x-reverse overflow-hidden">
              <DaikinLogo className={isCollapsed ? 'h-8' : 'h-9'} variant={isCollapsed ? 'mark' : 'full'} layout={isCollapsed ? undefined : 'horizontal'} />
            </div>

            {/* Collapse Toggle Button for Desktop */}
            <button
              onClick={toggleSidebarCollapse}
              title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
              className="hidden lg:flex p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              {isCollapsed ? (
                isRtl ? (
                  <ChevronLeft className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )
              ) : isRtl ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>

            {/* Mobile Close Button */}
            <button
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Items List */}
          <nav className="p-2 space-y-1 flex-1">
            {visibleNavSections.map((section) => {
              const Icon = section.icon;
              const hasSubmenu = section.submenus && section.submenus.length > 0;
              const isSectionExpanded = expandedSections[section.id];
              const isSectionActive =
                activeNav === section.id ||
                section.submenus?.some((sub) => sub.id === activeNav);

              const labelText = t(section.labelKey);

              return (
                <div key={section.id} className="relative group">
                  {/* Main Menu Button */}
                  <button
                    onClick={() => {
                      onSelectNav(section.id);
                      if (hasSubmenu) {
                        toggleSectionExpand(section.id);
                      }
                      if ((section.id === 'paste_project_list' || section.id === 'project_import') && onOpenPasteProjectList) {
                        onOpenPasteProjectList();
                      }
                      setMobileSidebarOpen(false);
                    }}
                    onMouseEnter={() => isCollapsed && setActiveTooltip(section.id)}
                    onMouseLeave={() => setActiveTooltip(null)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      isSectionActive
                        ? 'bg-[#0073e6] text-white shadow-md shadow-blue-500/20'
                        : 'text-slate-700 hover:bg-slate-100/90 hover:text-slate-900'
                    } ${isCollapsed ? 'justify-center px-0' : ''}`}
                  >
                    <div className="flex items-center space-x-3 rtl:space-x-reverse min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isSectionActive ? 'text-white' : 'text-slate-500'
                        }`}
                      />
                      {!isCollapsed && <span className="truncate">{labelText}</span>}
                    </div>

                    {!isCollapsed && (
                      <div className="flex items-center space-x-2 rtl:space-x-reverse shrink-0">
                        {section.badge !== undefined && (
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-extrabold rounded-full ${
                              section.badgeColor || 'bg-slate-200 text-slate-800'
                            }`}
                          >
                            {section.badge}
                          </span>
                        )}
                        {section.isBlockedIndicator && (
                          <span className="px-1.5 py-0.5 text-[9px] font-bold bg-amber-500 text-white rounded uppercase tracking-wider">
                            BLOCKED
                          </span>
                        )}
                        {hasSubmenu && (
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${
                              isSectionExpanded ? 'rotate-180' : ''
                            } ${isSectionActive ? 'text-white' : 'text-slate-400'}`}
                          />
                        )}
                      </div>
                    )}
                  </button>

                  {/* Tooltip on Collapsed Mode */}
                  {isCollapsed && activeTooltip === section.id && (
                    <div
                      className={`fixed z-50 px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg shadow-xl pointer-events-none whitespace-nowrap flex items-center space-x-2 ${
                        isRtl ? 'right-20' : 'left-20'
                      }`}
                      style={{ top: 'auto' }}
                    >
                      <span>{labelText}</span>
                      {section.badge !== undefined && (
                        <span className="px-1.5 py-0.5 text-[9px] bg-blue-500 rounded-full font-bold">
                          {section.badge}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Expanded Submenu items */}
                  {!isCollapsed && hasSubmenu && isSectionExpanded && (
                    <div className="pl-8 pr-2 rtl:pr-8 rtl:pl-2 py-1 space-y-0.5 border-l-2 border-slate-100 dark:border-slate-800 ml-5 rtl:mr-5 rtl:ml-0 my-0.5">
                      {section.submenus!.map((sub) => {
                        const isSubActive = activeNav === sub.id;
                        const subLabelText = t(sub.labelKey);

                        return (
                          <button
                            key={sub.id}
                            onClick={() => {
                              onSelectNav(sub.id);
                              if (
                                (sub.id === 'paste_project_list' ||
                                  sub.id === 'project_import' ||
                                  sub.id === 'import_excel' ||
                                  sub.id === 'import_csv' ||
                                  sub.id === 'bulk_update_projects') &&
                                onOpenPasteProjectList
                              ) {
                                onOpenPasteProjectList();
                              }
                              setMobileSidebarOpen(false);
                            }}
                            className={`w-full flex items-center justify-between text-left rtl:text-right py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-colors ${
                              isSubActive
                                ? 'text-[#0073e6] font-bold bg-blue-50/80'
                                : 'text-slate-600 hover:text-[#0073e6] hover:bg-slate-50'
                            }`}
                          >
                            <span className="truncate">{subLabelText}</span>
                            {sub.badge !== undefined && (
                              <span
                                className={`px-1.5 py-0.2 text-[9px] font-bold rounded-full ${
                                  sub.badgeColor || 'bg-slate-200 text-slate-700'
                                }`}
                              >
                                {sub.badge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* User Profile Summary at bottom of sidebar */}
          <div className="p-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
            {!isCollapsed ? (
              <div className="flex items-center space-x-2.5 rtl:space-x-reverse min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#0073e6] text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {currentUser.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2)}
                </div>
                <div className="min-w-0">
                  <span className="block text-xs font-bold text-slate-800 truncate">
                    {currentUser.name}
                  </span>
                  <span className="block text-[10px] text-slate-500 truncate">
                    {currentUser.title || 'Project Control'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="w-full flex justify-center">
                <div
                  title={currentUser.name}
                  className="w-8 h-8 rounded-full bg-[#0073e6] text-white flex items-center justify-center text-xs font-bold"
                >
                  {currentUser.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2)}
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200/90 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-sm lg:text-base font-extrabold text-slate-900 tracking-tight">
                {t('projectExecutionControl')}
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Internal Engineering & Execution System • Daikin MEA
              </p>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center space-x-2 lg:space-x-3 rtl:space-x-reverse">
            {/* Language Switcher */}
            <button
              onClick={() => onLanguageChange(language === 'EN' ? 'AR' : 'EN')}
              className="px-2.5 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors border border-slate-200"
            >
              {language === 'EN' ? 'عربي' : 'EN'}
            </button>

            {/* Paste Project List Quick Trigger */}
            <button
              onClick={onOpenPasteProjectList}
              className="hidden sm:flex items-center space-x-1.5 rtl:space-x-reverse px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#0073e6] font-bold text-xs rounded-xl border border-blue-200 transition-colors shadow-xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Paste Excel List</span>
            </button>

            {/* Add Project Quick Button */}
            <button
              onClick={onOpenNewProjectModal}
              className="flex items-center space-x-1.5 rtl:space-x-reverse px-3 py-1.5 bg-[#0073e6] hover:bg-blue-600 text-white font-bold text-xs rounded-xl transition-all shadow-sm shadow-blue-500/20"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Add Project</span>
            </button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowNotifs(!showNotifs)}
                className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl relative transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white" />
                )}
              </button>

              {showNotifs && (
                <div className="absolute right-0 rtl:left-0 rtl:right-auto mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-fade-in">
                  <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      System Alerts ({unreadCount})
                    </span>
                    <button
                      onClick={() =>
                        notifications.forEach((n) => onMarkNotificationRead(n.id))
                      }
                      className="text-[10px] text-[#0073e6] font-semibold hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-400 text-center">
                        No recent alerts
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => onMarkNotificationRead(n.id)}
                          className={`p-3 text-xs hover:bg-slate-50 cursor-pointer ${
                            !n.isRead ? 'bg-blue-50/50' : ''
                          }`}
                        >
                          <div className="font-bold text-slate-800">{n.title}</div>
                          <div className="text-slate-600 text-[11px] mt-0.5">{n.message}</div>
                          <div className="text-slate-400 text-[9px] mt-1">
                            {new Date(n.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center space-x-2 rtl:space-x-reverse p-1 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                  {currentUser.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2)}
                </div>
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 rtl:left-0 rtl:right-auto mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-1 z-50">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-900">{currentUser.name}</p>
                    <p className="text-[10px] text-slate-500 truncate">{currentUser.email}</p>
                    <span className="inline-block mt-1 px-2 py-0.5 text-[9px] font-bold bg-blue-100 text-[#0073e6] rounded-full">
                      {currentUser.role}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      onOpenUserManagement();
                      setShowProfileMenu(false);
                    }}
                    className="w-full text-left rtl:text-right px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2 rtl:space-x-reverse"
                  >
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>User Management</span>
                  </button>
                  {isOwner && onOpenSecurityCenter && (
                    <button
                      onClick={() => {
                        onOpenSecurityCenter();
                        setShowProfileMenu(false);
                      }}
                      className="w-full text-left rtl:text-right px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2 rtl:space-x-reverse"
                    >
                      <Shield className="w-3.5 h-3.5 text-slate-400" />
                      <span>Security Center</span>
                    </button>
                  )}
                  {currentUser.email === 'hamdieh.y@daikinmea.com' && (
                    currentUser.sessionMode === 'YAHIA_DEVELOPER' ? (
                      <button
                        onClick={() => {
                          if (onExitDeveloperMode) onExitDeveloperMode();
                          setShowProfileMenu(false);
                        }}
                        className="w-full text-left rtl:text-right px-4 py-2 text-xs text-amber-600 hover:bg-amber-50 flex items-center space-x-2 rtl:space-x-reverse font-semibold border-t border-slate-100"
                      >
                        <Terminal className="w-3.5 h-3.5 text-amber-500" />
                        <span>Exit Developer Mode</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          if (onOpenDeveloperModeModal) onOpenDeveloperModeModal();
                          setShowProfileMenu(false);
                        }}
                        className="w-full text-left rtl:text-right px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2 rtl:space-x-reverse border-t border-slate-100"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                        <span>Enter Developer Mode</span>
                      </button>
                    )
                  )}
                  <button
                    onClick={onLogout}
                    className="w-full text-left rtl:text-right px-4 py-2 text-xs text-red-600 hover:bg-red-50 flex items-center space-x-2 rtl:space-x-reverse border-t border-slate-100"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* DEVELOPER MODE STATUS BANNER */}
        {currentUser.sessionMode === 'YAHIA_DEVELOPER' && (
          <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-slate-950 px-4 py-2 flex items-center justify-between shadow-md text-xs font-bold shrink-0">
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 bg-slate-950 text-amber-300 rounded font-mono text-[10px] uppercase tracking-wider">
                DEVELOPER MODE
              </span>
              <span>All Projects & System Owner Authority Unlocked (Expires on inactivity)</span>
            </div>
            {onExitDeveloperMode && (
              <button
                onClick={onExitDeveloperMode}
                className="px-3 py-1 bg-slate-950 hover:bg-slate-900 text-amber-300 rounded-lg text-xs font-bold transition-all shadow"
              >
                Exit Developer Mode
              </button>
            )}
          </div>
        )}

        {/* MAIN PAGE BODY */}
        <main className="flex-1 p-4 lg:p-8 max-w-[1600px] w-full mx-auto relative">{children}</main>

        {/* FLOATING dyAI ASSISTANT TRIGGER BUTTON */}
        {onOpenAiAssistant && (
          <button
            onClick={onOpenAiAssistant}
            className="fixed bottom-6 right-6 rtl:right-auto rtl:left-6 z-40 flex items-center space-x-2.5 rtl:space-x-reverse px-4 py-3 bg-gradient-to-r from-[#0073e6] via-blue-600 to-sky-500 text-white rounded-full shadow-xl hover:shadow-sky-500/30 hover:scale-105 active:scale-95 transition-all group border border-sky-300/30"
            title="Open dyAI HVAC Project Assistant"
          >
            <div className="relative flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full ring-2 ring-slate-900" />
            </div>
            <span className="text-xs font-black tracking-wider uppercase">dyAI</span>
            <span className="text-[10px] font-extrabold bg-white/20 px-2 py-0.5 rounded-full text-sky-100 hidden sm:inline">
              Assistant
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
