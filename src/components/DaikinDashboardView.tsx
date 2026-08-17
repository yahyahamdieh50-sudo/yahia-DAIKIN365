import React, { useState, useMemo } from 'react';
import { Project, User, ProjectStatus } from '../types';
import { Language, getTranslation } from '../utils/translations';
import { PasteProjectListModal } from './PasteProjectListModal';
import { QuickProjectUpdateModal } from './QuickProjectUpdateModal';
import { MassProjectUpdateModal } from './MassProjectUpdateModal';
import { DataQualityCheckerModal } from './DataQualityCheckerModal';
import { WeeklyManagementReportModal } from './WeeklyManagementReportModal';
import { SecurityTestCenterModal } from './SecurityTestCenterModal';
import { DailyCommandCenterView } from './DailyCommandCenterView';
import { ProjectHealthModal } from './ProjectHealthModal';
import { calculateProjectHealth } from '../utils/projectHealthEngine';
import { checkProjectDataQuality } from '../utils/dataQualityChecker';

import {
  FolderKanban,
  Clock,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Search,
  Plus,
  FileSpreadsheet,
  TrendingUp,
  CheckSquare,
  FileCheck,
  Gauge,
  Award,
  ChevronRight,
  Star,
  Zap,
  Filter,
  Wrench,
  FileText,
  Calendar,
  Layers,
  Sparkles,
  Upload,
  ArrowUpRight,
  ShieldAlert,
  HardHat,
  ChevronDown,
  FileCode,
  Activity,
  Check,
  X,
  AlertOctagon,
  Users,
  Trash2,
  FolderX,
  RotateCcw,
  RefreshCw,
} from 'lucide-react';

interface ActionItem {
  id: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  projectId: string;
  projectName: string;
  action: string;
  responsiblePerson: string;
  waitingFor: 'Client' | 'Consultant' | 'Subcontractor' | 'Daikin' | 'Material' | 'Approval';
  dueDate: string;
  daysPending: number;
  status: 'Not Started' | 'In Progress' | 'Waiting' | 'Completed';
}

interface AttentionItem {
  id: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  projectId: string;
  projectName: string;
  issue: string;
  responsible: string;
  waitingFor: string;
  daysOpen: number;
  requiredAction: string;
}

interface DaikinDashboardViewProps {
  projects: Project[];
  currentUser: User;
  allUsers?: User[];
  language: Language;
  activeNav?: string;
  onSelectProject: (project: Project) => void;
  onOpenNewProjectModal: (initialSor?: string) => void;
  onUpdateProjects: (updatedProjects: Project[], auditMessage?: string) => void;
  onImportProjects?: (importedProjects: Partial<Project>[], options?: { duplicateAction: string }) => Promise<void> | void;
  onDeleteProject?: (projectId: string) => Promise<{ success: boolean; error?: string } | void> | void;
  onBulkDeleteProjects?: (projectIds: string[]) => Promise<{ success: boolean; error?: string } | void> | void;
  onOpenAiAssistant?: () => void;
  onOpenReportCenter?: () => void;
  onOpenBulkAssignmentModal?: () => void;
  onOpenPasteProjectList?: () => void;
}

export function DaikinDashboardView({
  projects,
  currentUser,
  allUsers,
  language,
  activeNav,
  onLanguageChange,
  onSelectProject,
  onOpenNewProjectModal,
  onUpdateProjects,
  onImportProjects,
  onDeleteProject,
  onBulkDeleteProjects,
  onOpenAiAssistant,
  onOpenReportCenter,
  onOpenBulkAssignmentModal,
  onOpenPasteProjectList,
}: DaikinDashboardViewProps & { onLanguageChange?: (lang: Language) => void }) {
  const [globalSearch, setGlobalSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'ALL' | 'MY_PROJECTS' | 'ACTION_REQ' | 'DELAYED' | 'COMPLETED'>('MY_PROJECTS');
  const [selectedKpiFilter, setSelectedKpiFilter] = useState<string | null>(null);
  const [responsibilityFilter, setResponsibilityFilter] = useState<string | null>(null);
  const [favoriteProjects, setFavoriteProjects] = useState<Set<string>>(new Set(['prj-5s49454']));
  const [selectedProjectIds, setSelectedProjectIds] = useState<Set<string>>(new Set());
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // React to activeNav changes from sidebar clicks
  React.useEffect(() => {
    if (!activeNav) return;

    if (activeNav === 'my_projects' || activeNav === 'active_projects' || activeNav === 'on_hold_projects' || activeNav === 'my_favorites') {
      setActiveTab('MY_PROJECTS');
      const el = document.getElementById('section-my-projects');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (activeNav === 'delayed_projects') {
      setActiveTab('DELAYED');
      const el = document.getElementById('section-my-projects');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (activeNav === 'completed_projects') {
      setActiveTab('COMPLETED');
      const el = document.getElementById('section-my-projects');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (activeNav === 'my_actions' || activeNav.includes('action') || activeNav.includes('waiting')) {
      const el = document.getElementById('section-my-actions');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (
      activeNav === 'project_schedule' ||
      activeNav.includes('schedule') ||
      activeNav === 'milestones' ||
      activeNav === 'gantt_view' ||
      activeNav === 'planned_vs_actual' ||
      activeNav === 'master_schedule' ||
      activeNav === 'upcoming_activities' ||
      activeNav === 'delayed_activities'
    ) {
      const el = document.getElementById('section-project-schedule');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (
      activeNav === 'approvals' ||
      activeNav === 'engineering_documents' ||
      activeNav.includes('submittal') ||
      activeNav === 'mir' ||
      activeNav === 'wir' ||
      activeNav === 'msra' ||
      activeNav === 'drawings' ||
      activeNav === 'material_submittals' ||
      activeNav === 'method_statements' ||
      activeNav === 'heat_load_calc' ||
      activeNav === 'pump_head_calc' ||
      activeNav === 'tech_submittals' ||
      activeNav === 'pending_approvals' ||
      activeNav === 'approved' ||
      activeNav === 'rejected' ||
      activeNav === 'resubmission_required'
    ) {
      const el = document.getElementById('section-document-control');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (
      activeNav === 'installation' ||
      activeNav === 'equipment_assets' ||
      activeNav.includes('equip') ||
      activeNav.includes('inst') ||
      activeNav === 'asset_register' ||
      activeNav === 'model_serial' ||
      activeNav === 'equipment_qr' ||
      activeNav === 'warranty'
    ) {
      const el = document.getElementById('section-hvac-execution');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (
      activeNav === 'commissioning' ||
      activeNav.includes('comm') ||
      activeNav === 'water_quality' ||
      activeNav === 'pre_startup' ||
      activeNav === 'testing_comm' ||
      activeNav === 'bms_integration'
    ) {
      const el = document.getElementById('section-commissioning');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (
      activeNav === 'snags_ncr' ||
      activeNav.includes('snag') ||
      activeNav === 'ncr' ||
      activeNav === 'open_snags' ||
      activeNav === 'snags_in_progress' ||
      activeNav === 'submitted_closure' ||
      activeNav === 'closed_snags' ||
      activeNav === 'overdue_snags'
    ) {
      const el = document.getElementById('section-attention-required');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (
      activeNav === 'handover' ||
      activeNav.includes('handover') ||
      activeNav === 'om_manuals' ||
      activeNav === 'training' ||
      activeNav === 'as_built_drawings' ||
      activeNav === 'completion_reports' ||
      activeNav === 'final_snags' ||
      activeNav === 'handover_package'
    ) {
      const el = document.getElementById('section-handover');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (
      activeNav === 'site_activities' ||
      activeNav.includes('site') ||
      activeNav === 'daily_progress' ||
      activeNav === 'progress_photos' ||
      activeNav === 'manpower' ||
      activeNav === 'ptw_permits'
    ) {
      const el = document.getElementById('section-attention-required');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (activeNav === 'reports' || activeNav.includes('report') || activeNav.includes('export')) {
      if (onOpenReportCenter) onOpenReportCenter();
    } else if (
      activeNav === 'data_quality' ||
      activeNav === 'data_audit' ||
      activeNav === 'quality_checker'
    ) {
      setShowDataQualityModal(true);
    } else if (
      activeNav === 'project_import' ||
      activeNav === 'paste_project_list' ||
      activeNav === 'import_excel' ||
      activeNav === 'import_csv' ||
      activeNav === 'bulk_update_projects'
    ) {
      if (onOpenPasteProjectList) onOpenPasteProjectList();
      else setIsPasteModalOpen(true);
    }
  }, [activeNav]);

  // Actions State - Dynamically derived from projects + user created custom actions
  const [userCreatedActions, setUserCreatedActions] = useState<ActionItem[]>([]);

  const actionsList: ActionItem[] = useMemo(() => {
    const derived: ActionItem[] = [];
    projects.forEach((p) => {
      (p.clientActions || []).forEach((ca) => {
        derived.push({
          id: `ca-${ca.id}`,
          priority: ca.status === 'OVERDUE' ? 'CRITICAL' : 'HIGH',
          projectId: p.projectNumber,
          projectName: p.projectName,
          action: ca.item || ca.requiredAction,
          responsiblePerson: ca.responsiblePerson || p.inCharge || p.projectManagerName || 'Daikin Team',
          waitingFor: (ca.responsiblePerson?.includes('Consultant') ? 'Consultant' : ca.responsiblePerson?.includes('Subcontractor') ? 'Subcontractor' : 'Client') as any,
          dueDate: ca.dueDate || '2026-08-30',
          daysPending: ca.status === 'OVERDUE' ? 5 : 2,
          status: ca.status === 'COMPLETED' ? 'Completed' : 'In Progress',
        });
      });

      if (p.nextActionToClose && p.status !== 'COMPLETED') {
        derived.push({
          id: `nxt-${p.id}`,
          priority: p.status === 'DELAYED' ? 'CRITICAL' : 'HIGH',
          projectId: p.projectNumber,
          projectName: p.projectName,
          action: p.nextActionToClose,
          responsiblePerson: p.inCharge || p.projectManagerName || currentUser.name,
          waitingFor: (p.blockerCategory?.includes('Client') ? 'Client' : p.blockerCategory?.includes('Sub') ? 'Subcontractor' : 'Consultant') as any,
          dueDate: p.targetEndDate || p.plannedCompletionDate || '2026-08-30',
          daysPending: p.status === 'DELAYED' ? 4 : 1,
          status: 'In Progress',
        });
      }
    });

    return [...userCreatedActions, ...derived];
  }, [projects, userCreatedActions, currentUser.name]);

  const [selectedActionIds, setSelectedActionIds] = useState<Set<string>>(new Set());
  const [showAddActionModal, setShowAddActionModal] = useState(false);
  const [newActionForm, setNewActionForm] = useState({
    projectName: projects[0]?.projectName || '',
    action: '',
    responsiblePerson: currentUser.name,
    waitingFor: 'Consultant' as const,
    dueDate: new Date().toISOString().split('T')[0],
    priority: 'HIGH' as const,
  });

  // Modal States
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [isMassEditOpen, setIsMassEditOpen] = useState(false);
  const [selectedQuickUpdateProject, setSelectedQuickUpdateProject] = useState<Project | null>(null);
  const [showQuickActionsDropdown, setShowQuickActionsDropdown] = useState(false);
  const [showDataQualityModal, setShowDataQualityModal] = useState(false);
  const [showWeeklyReportModal, setShowWeeklyReportModal] = useState(false);
  const [showSecurityTestModal, setShowSecurityTestModal] = useState(false);
  const [showDailyCommandCenter, setShowDailyCommandCenter] = useState(false);
  const [selectedHealthProject, setSelectedHealthProject] = useState<Project | null>(null);

  // Compute Data Quality Issues across current projects
  const dataQualityIssues = useMemo(() => checkProjectDataQuality(projects, allUsers || []), [projects, allUsers]);

  const t = (key: Parameters<typeof getTranslation>[1], params?: Record<string, string | number>) =>
    getTranslation(language, key, params);

  // Toggle favorite
  const toggleFavorite = (projectId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavoriteProjects((prev) => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };

  // KPI Row Values (Dynamically computed from actual projects array)
  const activeProjectsCount = projects.filter((p) => p.status !== 'COMPLETED').length;
  const avgProgress = Math.round(
    projects.reduce((acc, p) => acc + p.overallProgress, 0) / (projects.length || 1)
  );
  const delayedProjectsCount = projects.filter((p) => p.status === 'DELAYED' || p.status === 'AT_RISK').length;
  const actionsRequiringAttentionCount = actionsList.filter((a) => a.status !== 'Completed').length;
  const pendingApprovalsCount = projects.reduce(
    (acc, p) => acc + (p.documents?.filter((d) => d.status === 'PENDING' || d.status === 'REQUIRED' || d.status === 'SUBMITTED').length || 0),
    0
  );
  const commissioningPendingCount = projects.reduce(
    (acc, p) => acc + (p.commissioning?.filter((c) => c.overallStatus !== 'COMMISSIONED').length || 0),
    0
  );
  const handoverReadyCount = projects.filter((p) => p.overallProgress >= 90).length;

  // Search Filter: Searches across Project Name, Project #, SO #, Client, Location, Engineer, Equipment Model, Serial No, MIR, WIR, MSRA, Document Number
  const filteredProjects = projects.filter((p) => {
    const q = globalSearch.toLowerCase().trim();

    let matchesSearch = true;
    if (q) {
      matchesSearch =
        p.projectName.toLowerCase().includes(q) ||
        p.projectNumber.toLowerCase().includes(q) ||
        (p.sorNumber && p.sorNumber.toLowerCase().includes(q)) ||
        p.client.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        (p.inCharge && p.inCharge.toLowerCase().includes(q)) ||
        (p.projectManagerName && p.projectManagerName.toLowerCase().includes(q)) ||
        p.projectEngineerNames?.some((pe) => pe.toLowerCase().includes(q)) ||
        p.equipment?.some(
          (eq) =>
            eq.modelNumber.toLowerCase().includes(q) ||
            (eq.serialNumber && eq.serialNumber.toLowerCase().includes(q)) ||
            eq.tagNo.toLowerCase().includes(q)
        ) ||
        p.documents?.some(
          (doc) =>
            doc.id.toLowerCase().includes(q) ||
            doc.title.toLowerCase().includes(q) ||
            doc.category.toLowerCase().includes(q)
        ) ||
        (p.blockerCategory && p.blockerCategory.toLowerCase().includes(q)) ||
        (p.nextActionToClose && p.nextActionToClose.toLowerCase().includes(q));
    }

    let matchesTab = true;
    if (activeTab === 'MY_PROJECTS') {
      const uName = (currentUser.name || '').toLowerCase().trim();
      const uFirst = uName.split(' ')[0];
      const uAssigned = currentUser.assignedProjectIds || [];

      matchesTab =
        p.projectManagerId === currentUser.id ||
        p.projectEngineerIds?.includes(currentUser.id) ||
        uAssigned.includes(p.id) ||
        (p.inCharge && p.inCharge.toLowerCase().includes(uFirst)) ||
        (p.projectManagerName && p.projectManagerName.toLowerCase().includes(uName)) ||
        p.projectEngineerNames?.some((pe) => pe.toLowerCase().includes(uName) || pe.toLowerCase().includes(uFirst));
    } else if (activeTab === 'ACTION_REQ') {
      matchesTab = p.status === 'ATTENTION_REQUIRED' || p.status === 'AT_RISK' || (!!p.nextActionToClose && p.status !== 'COMPLETED');
    } else if (activeTab === 'DELAYED') {
      matchesTab = p.status === 'DELAYED' || p.status === 'AT_RISK';
    } else if (activeTab === 'COMPLETED') {
      matchesTab = p.status === 'COMPLETED';
    }

    let matchesKpi = true;
    if (selectedKpiFilter === 'ACTIVE') matchesKpi = p.status !== 'COMPLETED';
    else if (selectedKpiFilter === 'DELAYED') matchesKpi = p.status === 'DELAYED' || p.status === 'AT_RISK';
    else if (selectedKpiFilter === 'HANDOVER') matchesKpi = p.overallProgress >= 90;

    let matchesResp = true;
    if (responsibilityFilter) {
      if (responsibilityFilter === 'My Action') {
        matchesResp =
          p.inCharge?.toLowerCase().includes(currentUser.name.toLowerCase()) ||
          p.projectEngineerNames?.some((pe) => pe.toLowerCase().includes(currentUser.name.toLowerCase()));
      } else {
        matchesResp = p.blockerCategory?.toLowerCase().includes(responsibilityFilter.toLowerCase().replace('waiting for ', ''));
      }
    }

    return matchesSearch && matchesTab && matchesKpi && matchesResp;
  });

  // Dynamic calculations for Sections 4, 5, 6, 7, and 9
  const equipmentStats = useMemo(() => {
    const allEq = projects.flatMap((p) => p.equipment || []);
    const categories = ['Chillers', 'AHUs', 'FAHUs', 'Pumps', 'VRV Units'];
    return categories.map((cat) => {
      const filtered = allEq.filter(
        (e) => (e.category || '').toLowerCase().includes(cat.toLowerCase().replace(' units', '').replace('s', ''))
      );
      const total = filtered.length;
      const installed = filtered.filter(
        (e) => e.status === 'INSTALLED' || e.status === 'PIPING_CONNECTED' || e.status === 'POWER_CONNECTED' || e.status === 'COMMISSIONED'
      ).length;
      const commissioned = filtered.filter((e) => e.status === 'COMMISSIONED').length;
      const delivered = filtered.filter(
        (e) =>
          e.status === 'DELIVERED' ||
          e.status === 'INSTALLED' ||
          e.status === 'PIPING_CONNECTED' ||
          e.status === 'POWER_CONNECTED' ||
          e.status === 'COMMISSIONED'
      ).length;
      const pending = total - commissioned;
      const pct = total > 0 ? Math.round((commissioned / total) * 100) : 0;
      return { tag: cat, total, delivered, installed, commissioned, pending, pct };
    });
  }, [projects]);

  const commissioningRows = useMemo(() => {
    return projects.map((p) => {
      const commTasks = p.commissioning || [];
      const hasBlocker = p.status === 'DELAYED' || p.status === 'AT_RISK' || (p.delays && p.delays.length > 0);
      const commPct =
        commTasks.length > 0
          ? Math.round(
              (commTasks.filter((c) => c.overallStatus === 'COMMISSIONED').length / commTasks.length) * 100
            )
          : p.phaseProgress?.testingCommissioning || p.overallProgress || 0;

      return {
        proj: `${p.projectName} - ${p.projectNumber}`,
        mech: (p.phaseProgress?.installation || 0) >= 80 ? '✓' : (p.phaseProgress?.installation || 0) >= 40 ? '⚠' : '○',
        elec: (p.phaseProgress?.electricalWorks || 0) >= 80 ? '✓' : (p.phaseProgress?.electricalWorks || 0) >= 40 ? '⚠' : '○',
        pwr: (p.phaseProgress?.electricalWorks || 0) >= 60 ? '✓' : hasBlocker ? '✕' : '○',
        flow: (p.phaseProgress?.mechanicalWorks || 0) >= 70 ? '✓' : '○',
        qual: hasBlocker ? '✕' : (p.phaseProgress?.mechanicalWorks || 0) >= 80 ? '✓' : '○',
        ctrl: (p.phaseProgress?.controlsBms || 0) >= 70 ? '✓' : (p.phaseProgress?.controlsBms || 0) >= 30 ? '⚠' : '○',
        bms: (p.phaseProgress?.controlsBms || 0) >= 80 ? '✓' : (p.phaseProgress?.controlsBms || 0) >= 40 ? '⚠' : '○',
        ps: commPct >= 50 ? '✓' : '○',
        reason: hasBlocker ? p.nextActionToClose || p.delays?.[0]?.title || 'Pending Site Clearances' : 'On Schedule',
        pct: commPct,
      };
    });
  }, [projects]);

  const documentStats = useMemo(() => {
    const allDocs = projects.flatMap((p) => p.documents || []);
    const docTypes = [
      { label: 'WIR Requests', cat: 'WIR' },
      { label: 'MIR Submittals', cat: 'MIR' },
      { label: 'MSRA Assessments', cat: 'Method Statement' },
      { label: 'Material Submittals', cat: 'Material Submittal' },
      { label: 'As-Built Drawings', cat: 'As-Built Drawing' },
      { label: 'T&C Reports', cat: 'Testing & Commissioning' },
      { label: 'O&M Manuals', cat: 'O&M Manual' },
    ];

    return docTypes.map((dt) => {
      const filtered = allDocs.filter(
        (d) =>
          (d.category || '').toUpperCase().includes(dt.cat.toUpperCase()) ||
          (d.title || '').toUpperCase().includes(dt.cat.toUpperCase())
      );
      const app = filtered.filter((d) => d.status === 'APPROVED').length;
      const pend = filtered.filter((d) => d.status === 'PENDING' || d.status === 'SUBMITTED' || d.status === 'REQUIRED').length;
      const rej = filtered.filter((d) => d.status === 'REJECTED').length;
      const overdue = filtered.filter((d) => d.status === 'REJECTED').length;
      const sub = filtered.length;
      return { label: dt.label, app, sub, pend, rej, overdue };
    });
  }, [projects]);

  const scheduleRows = useMemo(() => {
    return projects.map((p) => {
      const variance = (p.overallProgress || 0) - (p.plannedProgress || 0);
      return {
        proj: `${p.projectName} - ${p.projectNumber}`,
        plan: p.plannedProgress || 0,
        act: p.overallProgress || 0,
        var: variance,
        curr: p.nextActionToClose || 'Site Execution in Progress',
        next: p.milestones?.find((m) => m.status !== 'COMPLETED')?.title || 'Project Handover',
        date: p.plannedCompletionDate || '—',
        fc: p.forecastCompletionDate || p.plannedCompletionDate || '—',
      };
    });
  }, [projects]);

  const handoverRows = useMemo(() => {
    return projects.map((p) => {
      const tc =
        (p.phaseProgress?.testingCommissioning || 0) >= 90
          ? '✓'
          : (p.phaseProgress?.testingCommissioning || 0) >= 50
          ? '⚠'
          : '○';
      const snag = (p.snags?.filter((s) => s.status !== 'CLOSED').length || 0) === 0 ? '✓' : '⚠';
      const om = p.documents?.some((d) => d.category === 'O&M Manual' && d.status === 'APPROVED') ? '✓' : '○';
      const war = p.overallProgress >= 90 ? '✓' : '○';
      const tr = p.overallProgress >= 90 ? '✓' : '○';
      const asset = (p.equipment?.length || 0) > 0 ? '✓' : '○';
      const draw = p.documents?.some((d) => (d.category === 'Shop Drawing' || d.category === 'As-Built Drawing') && d.status === 'APPROVED') ? '✓' : '○';
      const rep = p.overallProgress >= 100 ? '✓' : '○';
      const handoverPct = p.overallProgress >= 95 ? 100 : Math.round(p.overallProgress * 0.9);

      return {
        proj: `${p.projectName} - ${p.projectNumber}`,
        tc,
        snag,
        om,
        war,
        tr,
        asset,
        draw,
        rep,
        pct: handoverPct,
      };
    });
  }, [projects]);

  const handleCompleteSelectedActions = () => {
    setUserCreatedActions((prev) =>
      prev.map((a) => (selectedActionIds.has(a.id) ? { ...a, status: 'Completed' } : a))
    );
    setSelectedActionIds(new Set());
  };

  const handleAddActionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActionForm.action.trim()) return;

    const newAct: ActionItem = {
      id: `act-${Date.now()}`,
      priority: newActionForm.priority,
      projectId: 'prj-custom',
      projectName: newActionForm.projectName,
      action: newActionForm.action,
      responsiblePerson: newActionForm.responsiblePerson,
      waitingFor: newActionForm.waitingFor,
      dueDate: newActionForm.dueDate,
      daysPending: 1,
      status: 'In Progress',
    };

    setUserCreatedActions((prev) => [newAct, ...prev]);
    setShowAddActionModal(false);
    setNewActionForm({
      projectName: projects[0]?.projectName || '',
      action: '',
      responsiblePerson: currentUser.name,
      waitingFor: 'Consultant',
      dueDate: new Date().toISOString().split('T')[0],
      priority: 'HIGH',
    });
  };

  const getStatusBadge = (status: ProjectStatus) => {
    switch (status) {
      case 'ON_TRACK':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            ON TRACK
          </span>
        );
      case 'ATTENTION_REQUIRED':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-amber-600" />
            ATTENTION
          </span>
        );
      case 'AT_RISK':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200 inline-flex items-center gap-1">
            <AlertCircle className="w-3 h-3 text-orange-600" />
            AT RISK
          </span>
        );
      case 'DELAYED':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center gap-1">
            <Clock className="w-3 h-3 text-rose-600" />
            DELAYED
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 inline-flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-blue-600" />
            COMPLETED
          </span>
        );
      default:
        return null;
    }
  };

  const attentionItemsList: AttentionItem[] = useMemo(() => {
    const items: AttentionItem[] = [];
    projects.forEach((p) => {
      if (p.delays && p.delays.length > 0) {
        p.delays
          .filter((d) => d.status === 'OPEN')
          .forEach((d) => {
            items.push({
              id: `att-delay-${d.id}`,
              severity: (d.impactDays || 0) > 7 ? 'CRITICAL' : 'HIGH',
              projectId: p.projectNumber,
              projectName: p.projectName,
              issue: d.title || 'Schedule Delay',
              responsible: d.responsibleOwner || p.inCharge || p.projectManagerName || 'Daikin Team',
              waitingFor: d.category || 'Client',
              daysOpen: d.impactDays || 1,
              requiredAction: d.mitigationAction || 'Mitigate delay impact',
            });
          });
      } else if (p.status === 'ATTENTION_REQUIRED' || p.status === 'AT_RISK' || p.status === 'DELAYED') {
        items.push({
          id: `att-proj-${p.id}`,
          severity: p.status === 'DELAYED' ? 'CRITICAL' : 'HIGH',
          projectId: p.projectNumber,
          projectName: p.projectName,
          issue: p.nextActionToClose || (p.status === 'DELAYED' ? 'Project Schedule Delayed' : 'Project requires engineering attention'),
          responsible: p.inCharge || p.projectManagerName || 'Daikin Team',
          waitingFor: (p.blockerCategory as any) || 'Consultant',
          daysOpen: p.status === 'DELAYED' ? 5 : 2,
          requiredAction: p.nextActionToClose || 'Resolve site blockers and update progress',
        });
      }
    });
    return items;
  }, [projects]);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* 1. DASHBOARD HEADER */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="flex items-center space-x-2 rtl:space-x-reverse text-xs font-semibold text-slate-500 mb-1">
            <span className="px-2 py-0.5 bg-blue-50 text-[#0073e6] rounded font-mono font-bold">
              DAIKIN CONTROL
            </span>
            <span>•</span>
            <span>Internal Engineering & Execution System</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Welcome, <span className="text-[#0073e6]">{currentUser.name}</span>
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Project Execution & Progress Control Center • Real-time Monitoring & Handover Tracking
          </p>
        </div>

        {/* Global Search & Top Header Controls */}
        <div className="flex flex-col gap-2 flex-1 max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            {/* Global Search Bar with Enter Key & SOR creation */}
            <div className="relative min-w-[240px] sm:min-w-[320px] flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 rtl:right-3.5 top-3" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const q = globalSearch.trim();
                    if (!q) return;
                    const exactMatch = projects.find(
                      (p) =>
                        p.projectNumber.toLowerCase() === q.toLowerCase() ||
                        p.sorNumber?.toLowerCase() === q.toLowerCase() ||
                        p.projectName.toLowerCase() === q.toLowerCase()
                    );
                    if (exactMatch) {
                      onSelectProject(exactMatch);
                    } else if (filteredProjects.length === 1) {
                      onSelectProject(filteredProjects[0]);
                    } else if (filteredProjects.length === 0) {
                      onOpenNewProjectModal(q);
                    } else {
                      const el = document.getElementById('section-my-projects');
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                  }
                }}
                placeholder="Search Project #, SO #, Client, Model, Serial, WIR (Press Enter ↵ to open/add)..."
                className="w-full text-xs pl-10 rtl:pr-10 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-[#0073e6] focus:border-[#0073e6] outline-none transition-all shadow-inner font-medium"
              />
              {globalSearch && (
                <button
                  onClick={() => setGlobalSearch('')}
                  className="absolute right-3 rtl:left-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Daily Command Center Toggle Button */}
            <button
              onClick={() => setShowDailyCommandCenter(!showDailyCommandCenter)}
              className={`px-3.5 py-2.5 font-bold text-xs rounded-xl border transition-all flex items-center space-x-1.5 ${
                showDailyCommandCenter
                  ? 'bg-sky-600 text-white border-sky-700 shadow-md shadow-sky-600/20'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300 hover:bg-sky-50'
              }`}
              title="Toggle My Daily Command Center: tasks, overdue items, and commissioning blockers"
            >
              <HardHat className={`w-4 h-4 ${showDailyCommandCenter ? 'text-white' : 'text-[#0073e6]'}`} />
              <span>Command Center</span>
            </button>

            {/* Data Quality Checker Button */}
            <button
              onClick={() => setShowDataQualityModal(true)}
              className={`px-3.5 py-2.5 font-bold text-xs rounded-xl border transition-all flex items-center space-x-1.5 ${
                dataQualityIssues.length > 0
                  ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100 shadow-xs'
                  : 'bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100 shadow-xs'
              }`}
              title="Check Project Data Quality & Excel Import Audit"
            >
              <ShieldAlert className={`w-4 h-4 ${dataQualityIssues.length > 0 ? 'text-amber-600' : 'text-emerald-600'}`} />
              <span>Check Data Quality</span>
              {dataQualityIssues.length > 0 ? (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-500 text-white font-mono">
                  {dataQualityIssues.length}
                </span>
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              )}
            </button>

            {/* Quick Actions Dropdown Button */}
            <div className="relative">
              <button
                onClick={() => setShowQuickActionsDropdown(!showQuickActionsDropdown)}
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-md flex items-center space-x-2 rtl:space-x-reverse transition-all"
              >
                <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span>Quick Actions</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {showQuickActionsDropdown && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowQuickActionsDropdown(false)}
                  />
                  <div className="absolute right-0 rtl:left-0 rtl:right-auto mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-fade-in text-xs font-medium">
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                      Executive & Quality Tools
                    </div>
                    <button
                      onClick={() => {
                        setShowQuickActionsDropdown(false);
                        setShowWeeklyReportModal(true);
                      }}
                      className="w-full text-left rtl:text-right px-4 py-2 hover:bg-blue-50 hover:text-[#0073e6] flex items-center space-x-2 rtl:space-x-reverse font-semibold text-slate-800"
                    >
                      <FileText className="w-3.5 h-3.5 text-sky-600" />
                      <span>Weekly Executive Management Report</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowQuickActionsDropdown(false);
                        setShowDataQualityModal(true);
                      }}
                      className="w-full text-left rtl:text-right px-4 py-2 hover:bg-blue-50 hover:text-[#0073e6] flex items-center space-x-2 rtl:space-x-reverse"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                      <span>Data Quality Checker ({dataQualityIssues.length} issues)</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowQuickActionsDropdown(false);
                        setShowSecurityTestModal(true);
                      }}
                      className="w-full text-left rtl:text-right px-4 py-2 hover:bg-blue-50 hover:text-[#0073e6] flex items-center space-x-2 rtl:space-x-reverse text-purple-700 font-semibold"
                    >
                      <Activity className="w-3.5 h-3.5 text-purple-600" />
                      <span>OWASP ASVS 5.0 Security Test Suite</span>
                    </button>

                    <div className="my-1 border-t border-slate-100" />
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                      Project Actions
                    </div>
                    <button
                      onClick={() => {
                        setShowQuickActionsDropdown(false);
                        onOpenNewProjectModal();
                      }}
                      className="w-full text-left rtl:text-right px-4 py-2 hover:bg-blue-50 hover:text-[#0073e6] flex items-center space-x-2 rtl:space-x-reverse"
                    >
                      <Plus className="w-3.5 h-3.5 text-blue-500" />
                      <span>New Project</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowQuickActionsDropdown(false);
                        if (onOpenPasteProjectList) {
                          onOpenPasteProjectList();
                        } else {
                          setIsPasteModalOpen(true);
                        }
                      }}
                      className="w-full text-left rtl:text-right px-4 py-2 hover:bg-blue-50 hover:text-[#0073e6] flex items-center space-x-2 rtl:space-x-reverse"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Project Import Center (Excel / CSV / Paste)</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowQuickActionsDropdown(false);
                        setIsMassEditOpen(true);
                      }}
                      className="w-full text-left rtl:text-right px-4 py-2 hover:bg-blue-50 hover:text-[#0073e6] flex items-center space-x-2 rtl:space-x-reverse"
                    >
                      <Layers className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Bulk Update Projects</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowQuickActionsDropdown(false);
                        if (onOpenBulkAssignmentModal) onOpenBulkAssignmentModal();
                      }}
                      className="w-full text-left rtl:text-right px-4 py-2 hover:bg-blue-50 hover:text-[#0073e6] flex items-center space-x-2 rtl:space-x-reverse"
                    >
                      <Users className="w-3.5 h-3.5 text-sky-500" />
                      <span>Bulk Project Assignment</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowQuickActionsDropdown(false);
                        if (onOpenReportCenter) onOpenReportCenter();
                      }}
                      className="w-full text-left rtl:text-right px-4 py-2 hover:bg-blue-50 hover:text-[#0073e6] flex items-center space-x-2 rtl:space-x-reverse font-bold text-sky-700"
                    >
                      <FileText className="w-3.5 h-3.5 text-sky-600" />
                      <span>Download Executive Reports (PDF/Excel)</span>
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                      Site & Submittals
                    </div>
                    <button
                      onClick={() => {
                        setShowQuickActionsDropdown(false);
                        setNewActionForm({
                          projectName: projects[0]?.projectName || '',
                          action: '',
                          responsiblePerson: currentUser.name,
                          waitingFor: 'Consultant',
                          dueDate: new Date().toISOString().split('T')[0],
                          priority: 'HIGH',
                        });
                        setShowAddActionModal(true);
                      }}
                      className="w-full text-left rtl:text-right px-4 py-2 hover:bg-blue-50 hover:text-[#0073e6] flex items-center space-x-2 rtl:space-x-reverse"
                    >
                      <CheckSquare className="w-3.5 h-3.5 text-amber-500" />
                      <span>Create Action Item</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowQuickActionsDropdown(false);
                        setNewActionForm({
                          projectName: projects[0]?.projectName || '',
                          action: 'Submit WIR / MIR / MSRA Document for Consultant Review',
                          responsiblePerson: currentUser.name,
                          waitingFor: 'Consultant',
                          dueDate: new Date().toISOString().split('T')[0],
                          priority: 'HIGH',
                        });
                        setShowAddActionModal(true);
                      }}
                      className="w-full text-left rtl:text-right px-4 py-2 hover:bg-blue-50 hover:text-[#0073e6] flex items-center space-x-2 rtl:space-x-reverse"
                    >
                      <FileText className="w-3.5 h-3.5 text-purple-500" />
                      <span>Submit WIR / MIR / MSRA</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowQuickActionsDropdown(false);
                        if (projects.length > 0) {
                          setSelectedQuickUpdateProject(projects[0]);
                        }
                      }}
                      className="w-full text-left rtl:text-right px-4 py-2 hover:bg-blue-50 hover:text-[#0073e6] flex items-center space-x-2 rtl:space-x-reverse"
                    >
                      <Gauge className="w-3.5 h-3.5 text-rose-500" />
                      <span>1-Click Quick Project Update</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Quick Search Helper & Add SOR shortcut banner */}
          {globalSearch.trim() && (
            <div className="w-full bg-blue-50 border border-blue-200 rounded-xl px-3.5 py-2 text-xs flex items-center justify-between gap-3 animate-fade-in">
              <div className="flex items-center space-x-2 rtl:space-x-reverse text-slate-700">
                <Search className="w-3.5 h-3.5 text-[#0073e6] shrink-0" />
                <span className="truncate">
                  {filteredProjects.length > 0 ? (
                    <>Found <strong>{filteredProjects.length}</strong> matching project(s) for <span className="font-mono font-bold text-blue-900">"{globalSearch}"</span></>
                  ) : (
                    <>No existing project matches <span className="font-mono font-bold text-rose-700">"{globalSearch}"</span></>
                  )}
                </span>
              </div>
              <div className="flex items-center space-x-2 rtl:space-x-reverse shrink-0">
                {filteredProjects.length > 0 && (
                  <button
                    onClick={() => onSelectProject(filteredProjects[0])}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 rounded-lg font-bold text-[11px] transition-colors"
                  >
                    Open {filteredProjects[0].projectNumber} ↵
                  </button>
                )}
                <button
                  onClick={() => onOpenNewProjectModal(globalSearch.trim())}
                  className="px-3 py-1 bg-[#0073e6] hover:bg-blue-600 text-white rounded-lg font-bold text-[11px] flex items-center space-x-1 shadow-xs transition-colors"
                  title="Create a new project prefilled with this SOR / Project code"
                >
                  <Plus className="w-3 h-3" />
                  <span>+ Add with SOR "{globalSearch.trim()}"</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 1.5 AI PROJECT INSIGHTS BANNER CARD */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-950 to-sky-950 rounded-2xl p-5 border border-sky-500/30 text-white shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start space-x-3 rtl:space-x-reverse">
          <div className="p-2.5 rounded-xl bg-sky-500/20 border border-sky-500/30 text-sky-400 mt-0.5">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2 rtl:space-x-reverse mb-1">
              <span className="text-xs font-black uppercase tracking-wider text-sky-300">
                dyAI Executive Portfolio Intelligence
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Real-time Active
              </span>
            </div>
            <p className="text-xs text-slate-300 font-medium max-w-3xl">
              <span className="text-rose-400 font-bold">{delayedProjectsCount} projects delayed</span> • Blocker: <span className="text-amber-300 font-semibold">Chilled Water TDS test failed in Graded/Provis</span> • <span className="text-sky-300 font-semibold">{pendingApprovalsCount} submittals in consultant review</span>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 rtl:space-x-reverse w-full md:w-auto justify-end">
          <button
            onClick={onOpenAiAssistant}
            className="px-4 py-2.5 bg-[#0073e6] hover:bg-sky-500 text-white font-extrabold text-xs rounded-xl transition-all shadow-md flex items-center space-x-2 rtl:space-x-reverse"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Ask dyAI Assistant</span>
          </button>
        </div>
      </div>

      {/* 1.6 DAILY COMMAND CENTER (TOGGLEABLE INTERACTIVE VIEW) */}
      {showDailyCommandCenter && (
        <div className="animate-fade-in">
          <DailyCommandCenterView
            projects={projects}
            currentUser={currentUser}
            onSelectProject={onSelectProject}
            onUpdateProjects={onUpdateProjects}
          />
        </div>
      )}

      {/* 2. FIRST KPI ROW */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        {/* Active Projects */}
        <div
          onClick={() => {
            setSelectedKpiFilter(selectedKpiFilter === 'ACTIVE' ? null : 'ACTIVE');
            const el = document.getElementById('section-my-projects');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer select-none ${
            selectedKpiFilter === 'ACTIVE'
              ? 'bg-[#0073e6] text-white border-blue-600 shadow-lg shadow-blue-500/20 scale-102'
              : 'bg-white text-slate-800 border-slate-200 hover:border-blue-300 hover:shadow-md'
          }`}
          title="Filter and view Active Projects"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-80">
              {t('activeProjectsKpi')}
            </span>
            <FolderKanban className="w-4 h-4 opacity-70" />
          </div>
          <div className="text-2xl font-black">{activeProjectsCount}</div>
          <p className="text-[10px] opacity-70 mt-1 font-medium">Under execution</p>
        </div>

        {/* Overall Progress */}
        <div
          onClick={() => {
            const el = document.getElementById('section-project-schedule');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className="p-4 rounded-2xl bg-white text-slate-800 border border-slate-200 shadow-xs hover:border-blue-300 hover:shadow-md transition-all cursor-pointer select-none"
          title="View Project Schedule & Overall Progress breakdown"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {t('overallProgressKpi')}
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{avgProgress}%</div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
            <div
              className="bg-[#0073e6] h-1.5 rounded-full"
              style={{ width: `${avgProgress}%` }}
            />
          </div>
        </div>

        {/* Delayed Projects */}
        <div
          onClick={() => {
            setSelectedKpiFilter(selectedKpiFilter === 'DELAYED' ? null : 'DELAYED');
            const el = document.getElementById('section-attention-required');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer select-none ${
            selectedKpiFilter === 'DELAYED'
              ? 'bg-rose-600 text-white border-rose-700 shadow-lg shadow-rose-500/20 scale-102'
              : 'bg-white text-slate-800 border-slate-200 hover:border-rose-300 hover:shadow-md'
          }`}
          title="Filter and view Delayed Projects & Blockers"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {t('delayedProjectsKpi')}
            </span>
            <Clock className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black text-rose-600">{delayedProjectsCount}</div>
          <p className="text-[10px] text-rose-500 mt-1 font-bold">Action Required</p>
        </div>

        {/* Actions Requiring Attention */}
        <div
          onClick={() => {
            const el = document.getElementById('section-my-actions');
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else {
              setShowDailyCommandCenter(true);
            }
          }}
          className="p-4 rounded-2xl bg-white text-slate-800 border border-slate-200 shadow-xs hover:border-amber-400 hover:shadow-md transition-all cursor-pointer select-none"
          title="View Action Items & Daily Command Center"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Actions
            </span>
            <CheckSquare className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{actionsRequiringAttentionCount}</div>
          <p className="text-[10px] text-amber-600 font-semibold mt-1">Pending today</p>
        </div>

        {/* Pending Approvals */}
        <div
          onClick={() => {
            const el = document.getElementById('section-document-control');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className="p-4 rounded-2xl bg-white text-slate-800 border border-slate-200 shadow-xs hover:border-indigo-400 hover:shadow-md transition-all cursor-pointer select-none"
          title="Jump to Document & Submittal Control"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Approvals
            </span>
            <FileCheck className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{pendingApprovalsCount}</div>
          <p className="text-[10px] text-indigo-600 font-medium mt-1">Submittals in review</p>
        </div>

        {/* Commissioning Pending */}
        <div
          onClick={() => {
            const el = document.getElementById('section-commissioning');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className="p-4 rounded-2xl bg-white text-slate-800 border border-slate-200 shadow-xs hover:border-purple-400 hover:shadow-md transition-all cursor-pointer select-none"
          title="Jump to Testing & Commissioning Status"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Commissioning
            </span>
            <Gauge className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">{commissioningPendingCount}</div>
          <p className="text-[10px] text-purple-600 font-semibold mt-1">
            {commissioningPendingCount > 0 ? `${commissioningPendingCount} In T&C Progress` : 'All Complete'}
          </p>
        </div>

        {/* Handover Ready */}
        <div
          onClick={() => {
            setSelectedKpiFilter(selectedKpiFilter === 'HANDOVER' ? null : 'HANDOVER');
            const el = document.getElementById('section-handover');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer select-none ${
            selectedKpiFilter === 'HANDOVER'
              ? 'bg-emerald-600 text-white border-emerald-700 shadow-lg shadow-emerald-500/20 scale-102'
              : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-300 hover:shadow-md'
          }`}
          title="Filter and view Handover Ready Projects"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Handover Ready
            </span>
            <Award className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-emerald-600">{handoverReadyCount}</div>
          <p className="text-[10px] text-emerald-600 font-bold mt-1">Final documentation</p>
        </div>
      </div>

      {/* RESPONSIBILITY STATUS QUICK FILTERS */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs flex items-center justify-between flex-wrap gap-3 text-xs">
        <div className="flex items-center space-x-2 rtl:space-x-reverse font-bold text-slate-700">
          <Filter className="w-4 h-4 text-[#0073e6]" />
          <span>Quick Responsibility Filter:</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            'All',
            'My Action',
            'Waiting for Client',
            'Waiting for Consultant',
            'Waiting for Subcontractor',
            'Waiting for Daikin',
            'Waiting for Material',
            'Waiting for Approval',
          ].map((cat) => {
            const isSel = (responsibilityFilter || 'All') === cat;
            return (
              <button
                key={cat}
                onClick={() => setResponsibilityFilter(cat === 'All' ? null : cat)}
                className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all ${
                  isSel
                    ? 'bg-[#0073e6] text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. MAIN SECTION 1: MY PROJECTS TABLE */}
      <div id="section-my-projects" className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50">
          <div className="flex items-center space-x-3 rtl:space-x-reverse flex-wrap gap-2">
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center space-x-2 rtl:space-x-reverse">
              <FolderKanban className="w-5 h-5 text-[#0073e6]" />
              <span>MY PROJECTS REGISTER</span>
              <span className="text-xs font-normal text-slate-500">
                ({filteredProjects.length} projects found)
              </span>
            </h2>

            {/* Bulk Actions & Import Button */}
            <button
              onClick={() => {
                if (onOpenPasteProjectList) {
                  onOpenPasteProjectList();
                } else {
                  setIsPasteModalOpen(true);
                }
              }}
              className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all shadow-xs"
              title="Upload Excel (.xlsx/.xls), CSV, or paste spreadsheet rows"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Import Excel / CSV</span>
            </button>

            {selectedProjectIds.size > 0 && (
              <button
                onClick={() => setShowBulkDeleteModal(true)}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-all animate-fade-in"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Selected ({selectedProjectIds.size})</span>
              </button>
            )}
          </div>

          {/* Table Filters */}
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            {(['ALL', 'MY_PROJECTS', 'ACTION_REQ', 'DELAYED', 'COMPLETED'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === tab
                    ? 'bg-[#0073e6] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {tab === 'ALL' && 'All Projects'}
                {tab === 'MY_PROJECTS' && 'My Assigned Projects'}
                {tab === 'ACTION_REQ' && 'Action Required'}
                {tab === 'DELAYED' && 'Delayed / Critical'}
                {tab === 'COMPLETED' && 'Completed'}
              </button>
            ))}
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left rtl:text-right">
            <thead className="bg-slate-900 text-white font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-3 py-3.5 w-8 text-center">
                  <input
                    type="checkbox"
                    checked={filteredProjects.length > 0 && filteredProjects.every((p) => selectedProjectIds.has(p.id))}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedProjectIds(new Set(filteredProjects.map((p) => p.id)));
                      } else {
                        setSelectedProjectIds(new Set());
                      }
                    }}
                    className="w-3.5 h-3.5 text-[#0073e6] rounded border-slate-300 focus:ring-0 cursor-pointer"
                    title="Select all projects"
                  />
                </th>
                <th className="px-3 py-3.5 w-8 text-center">Fav</th>
                <th className="px-4 py-3.5">Project No.</th>
                <th className="px-4 py-3.5">Project Name</th>
                <th className="px-4 py-3.5">Client</th>
                <th className="px-4 py-3.5">Location</th>
                <th className="px-4 py-3.5">PM / PE</th>
                <th className="px-4 py-3.5">Progress</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Waiting For</th>
                <th className="px-4 py-3.5">Next Action</th>
                <th className="px-4 py-3.5">Target Date</th>
                <th className="px-4 py-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white font-medium">
              {filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={13} className="p-12 text-center">
                    <div className="max-w-md mx-auto flex flex-col items-center justify-center space-y-3">
                      <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#0073e6]">
                        <FolderX className="w-7 h-7" />
                      </div>
                      <h3 className="text-sm font-bold text-slate-800">
                        {projects.length === 0
                          ? 'Workspace is Empty'
                          : 'No matching HVAC projects found'}
                      </h3>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {projects.length === 0
                          ? 'All projects have been cleared. You have a clean workspace ready for new project entries or Excel imports.'
                          : 'Try changing your search keywords, responsibility filter, or selected tab.'}
                      </p>
                      <div className="flex items-center space-x-2 pt-2">
                        <button
                          onClick={onOpenNewProjectModal}
                          className="px-4 py-2 bg-[#0073e6] hover:bg-blue-600 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-sm transition-all"
                        >
                          <Plus className="w-4 h-4" />
                          <span>+ Create New Project</span>
                        </button>
                        <button
                          onClick={() => {
                            if (onOpenPasteProjectList) {
                              onOpenPasteProjectList();
                            } else {
                              setIsPasteModalOpen(true);
                            }
                          }}
                          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs flex items-center space-x-1.5 border border-slate-200 transition-all"
                        >
                          <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                          <span>Paste from Excel</span>
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredProjects.map((p) => {
                  const isFav = favoriteProjects.has(p.id);
                  const isSelected = selectedProjectIds.has(p.id);

                  return (
                    <tr
                      key={p.id}
                      onClick={() => onSelectProject(p)}
                      className={`hover:bg-blue-50/40 cursor-pointer transition-colors group ${
                        isSelected ? 'bg-blue-50/60' : ''
                      }`}
                    >
                      <td
                        className="px-3 py-3 text-center"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedProjectIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(p.id)) next.delete(p.id);
                            else next.add(p.id);
                            return next;
                          });
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          className="w-3.5 h-3.5 text-[#0073e6] rounded border-slate-300 focus:ring-0 cursor-pointer"
                        />
                      </td>
                      <td
                        className="px-3 py-3 text-center"
                        onClick={(e) => toggleFavorite(p.id, e)}
                      >
                        <Star
                          className={`w-4 h-4 inline-block ${
                            isFav
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-300 group-hover:text-slate-400'
                          }`}
                        />
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-[#0073e6]">{p.projectNumber}</td>
                      <td className="px-4 py-3 font-bold text-slate-900">{p.projectName}</td>
                      <td className="px-4 py-3 text-slate-600">{p.client}</td>
                      <td className="px-4 py-3 text-slate-600">{p.location}</td>
                      <td className="px-4 py-3 text-slate-700">
                        <div className="font-semibold">{p.projectManagerName}</div>
                        <div className="text-[10px] text-slate-400">{p.inCharge || 'Yahia'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center space-x-2 rtl:space-x-reverse">
                          <span className="font-bold text-slate-900 w-8">{p.overallProgress}%</span>
                          <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-[#0073e6] h-1.5 rounded-full"
                              style={{ width: `${p.overallProgress}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center space-x-1.5 flex-wrap gap-1">
                          {getStatusBadge(p.status)}
                          {(() => {
                            const health = calculateProjectHealth(p);
                            return (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedHealthProject(p);
                                }}
                                title={`Health Engine: ${health.status} (${health.score}/100) - Click to inspect reasons & blockers`}
                                className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border transition-all ${
                                  health.status === 'GREEN'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                                    : health.status === 'AMBER'
                                    ? 'bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100'
                                    : 'bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100'
                                }`}
                              >
                                {health.status} {health.score}%
                              </button>
                            );
                          })()}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">
                          {p.blockerCategory || 'None'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate">
                        {p.nextActionToClose || '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-500">
                        {p.plannedCompletionDate || '2026-06-30'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center space-x-1 rtl:space-x-reverse">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedQuickUpdateProject(p);
                            }}
                            title="1-Click Quick Update Project"
                            className="p-1.5 bg-amber-50 text-amber-600 hover:bg-amber-500 hover:text-white rounded-lg transition-colors border border-amber-200"
                          >
                            <Zap className="w-3.5 h-3.5 fill-current" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setProjectToDelete(p);
                            }}
                            title="Delete this project"
                            className="p-1.5 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white rounded-lg transition-colors border border-rose-200"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onSelectProject(p)}
                            title="View Project Details"
                            className="p-1.5 bg-blue-50 text-[#0073e6] hover:bg-[#0073e6] hover:text-white rounded-lg transition-colors"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* TWO COLUMN GRID FOR SECTIONS 2 & 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 4. MAIN SECTION 2: MY ACTIONS TODAY */}
        <div id="section-my-actions" className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center space-x-2 rtl:space-x-reverse">
              <CheckSquare className="w-4 h-4 text-[#0073e6]" />
              <span>MY ACTIONS TODAY</span>
            </h2>

            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              {selectedActionIds.size > 0 && (
                <button
                  onClick={handleCompleteSelectedActions}
                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg shadow-xs transition-colors"
                >
                  Complete Selected ({selectedActionIds.size})
                </button>
              )}

              <button
                onClick={() => setShowAddActionModal(true)}
                className="px-3 py-1 bg-[#0073e6] hover:bg-blue-600 text-white font-bold text-[11px] rounded-lg flex items-center space-x-1 rtl:space-x-reverse shadow-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Action</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-x-auto">
            {actionsList.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                <CheckCircle2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="font-semibold text-slate-600">No Pending Action Items</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Click "+ Add Action" to assign a priority task.</p>
              </div>
            ) : (
              <table className="w-full text-xs text-left rtl:text-right">
                <thead className="bg-slate-100 text-slate-600 font-bold text-[10px] uppercase">
                  <tr>
                    <th className="px-3 py-2 w-8 text-center">Sel</th>
                    <th className="px-3 py-2">Priority</th>
                    <th className="px-3 py-2">Action</th>
                    <th className="px-3 py-2">Responsible</th>
                    <th className="px-3 py-2">Waiting For</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {actionsList.map((act) => {
                    const isChecked = selectedActionIds.has(act.id);
                    return (
                      <tr key={act.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              setSelectedActionIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(act.id)) next.delete(act.id);
                                else next.add(act.id);
                                return next;
                              });
                            }}
                            className="w-3.5 h-3.5 text-[#0073e6] rounded border-slate-300"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`px-1.5 py-0.5 text-[9px] font-bold rounded ${
                              act.priority === 'CRITICAL'
                                ? 'bg-rose-100 text-rose-800'
                                : act.priority === 'HIGH'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {act.priority}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-bold text-slate-800 max-w-[200px]">
                          <div>{act.action}</div>
                          <div className="text-[10px] text-slate-400 font-normal">
                            {act.projectName}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-slate-600">{act.responsiblePerson}</td>
                        <td className="px-3 py-2">
                          <span className="px-2 py-0.5 bg-blue-50 text-[#0073e6] rounded text-[10px] font-semibold">
                            {act.waitingFor}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              act.status === 'Completed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : act.status === 'In Progress'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {act.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* 5. MAIN SECTION 3: ATTENTION REQUIRED (CRITICAL ITEMS) */}
        <div id="section-attention-required" className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-100 bg-rose-50/40 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-rose-900 flex items-center space-x-2 rtl:space-x-reverse">
              <AlertOctagon className="w-4 h-4 text-rose-600" />
              <span>ATTENTION REQUIRED (CRITICAL ITEMS)</span>
            </h2>

            <span className="px-2 py-0.5 bg-rose-200 text-rose-900 text-[10px] font-bold rounded-full">
              {attentionItemsList.length} Critical Issues
            </span>
          </div>

          <div className="flex-1 overflow-x-auto">
            {attentionItemsList.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                <p className="font-semibold text-slate-700">All Projects On Track</p>
                <p className="text-[11px] text-slate-400 mt-0.5">No critical issues or schedule delays recorded.</p>
              </div>
            ) : (
              <table className="w-full text-xs text-left rtl:text-right">
                <thead className="bg-slate-100 text-slate-600 font-bold text-[10px] uppercase">
                  <tr>
                    <th className="px-3 py-2">Severity</th>
                    <th className="px-3 py-2">Project</th>
                    <th className="px-3 py-2">Issue / Blocker</th>
                    <th className="px-3 py-2">Waiting For</th>
                    <th className="px-3 py-2">Days</th>
                    <th className="px-3 py-2">Required Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attentionItemsList.map((item) => (
                    <tr key={item.id} className="hover:bg-rose-50/20">
                      <td className="px-3 py-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[9px] font-extrabold ${
                            item.severity === 'CRITICAL'
                              ? 'bg-rose-600 text-white'
                              : 'bg-amber-500 text-white'
                          }`}
                        >
                          {item.severity}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono font-bold text-slate-800">
                        {item.projectId}
                      </td>
                      <td className="px-3 py-2 font-bold text-slate-900 max-w-[180px]">
                        {item.issue}
                      </td>
                      <td className="px-3 py-2">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-semibold text-[10px] rounded">
                          {item.waitingFor}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono text-rose-600 font-bold">
                        {item.daysOpen}d
                      </td>
                      <td className="px-3 py-2 text-slate-600 text-[11px]">
                        {item.requiredAction}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* 6. MAIN SECTION 4: HVAC EXECUTION STATUS */}
      <div id="section-hvac-execution" className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center space-x-2 rtl:space-x-reverse">
            <Wrench className="w-4 h-4 text-[#0073e6]" />
            <span>HVAC EQUIPMENT EXECUTION PROGRESS</span>
          </h2>
          <span className="text-xs text-slate-500 font-medium">Real-time status across all active sites</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {equipmentStats.map((eq) => (
            <div key={eq.tag} className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between font-bold text-xs text-slate-900">
                <span>{eq.tag}</span>
                <span className="text-[#0073e6]">{eq.pct}%</span>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-[#0073e6] h-2 rounded-full"
                  style={{ width: `${eq.pct}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-500 pt-1">
                <div>Total: <span className="font-bold text-slate-800">{eq.total}</span></div>
                <div>Installed: <span className="font-bold text-slate-800">{eq.installed}</span></div>
                <div>Commissioned: <span className="font-bold text-emerald-600">{eq.commissioned}</span></div>
                <div>Pending: <span className="font-bold text-amber-600">{eq.pending}</span></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 7. MAIN SECTION 5: COMMISSIONING READINESS */}
      <div id="section-commissioning" className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center space-x-2 rtl:space-x-reverse">
            <Gauge className="w-4 h-4 text-[#0073e6]" />
            <span>COMMISSIONING READINESS MATRIX</span>
          </h2>
          <span className="text-xs text-slate-500">Highlights system blockers before testing</span>
        </div>

        <div className="overflow-x-auto">
          {commissioningRows.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              <Gauge className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="font-semibold text-slate-600">No Commissioning Records</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Commissioning matrix items will appear as projects progress into installation.</p>
            </div>
          ) : (
            <table className="w-full text-xs text-left rtl:text-right">
              <thead className="bg-slate-900 text-white font-bold text-[10px] uppercase">
                <tr>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3 text-center">Mech. Ready</th>
                  <th className="px-4 py-3 text-center">Elec. Ready</th>
                  <th className="px-4 py-3 text-center">Power Avail</th>
                  <th className="px-4 py-3 text-center">Water Flow</th>
                  <th className="px-4 py-3 text-center">Water Quality</th>
                  <th className="px-4 py-3 text-center">Controls Ready</th>
                  <th className="px-4 py-3 text-center">BMS Integration</th>
                  <th className="px-4 py-3 text-center">Pre-Startup</th>
                  <th className="px-4 py-3">Blocker Reason</th>
                  <th className="px-4 py-3 text-right">Readiness %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {commissioningRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{row.proj}</td>
                    <td className="px-4 py-3 text-center text-emerald-600 font-bold">{row.mech}</td>
                    <td className="px-4 py-3 text-center text-emerald-600 font-bold">{row.elec}</td>
                    <td className={`px-4 py-3 text-center font-bold ${row.pwr === '✕' ? 'text-rose-600' : 'text-emerald-600'}`}>{row.pwr}</td>
                    <td className="px-4 py-3 text-center text-emerald-600 font-bold">{row.flow}</td>
                    <td className={`px-4 py-3 text-center font-bold ${row.qual === '✕' ? 'text-rose-600 font-black text-sm bg-rose-50' : 'text-emerald-600'}`}>{row.qual}</td>
                    <td className="px-4 py-3 text-center text-emerald-600 font-bold">{row.ctrl}</td>
                    <td className="px-4 py-3 text-center text-amber-600 font-bold">{row.bms}</td>
                    <td className="px-4 py-3 text-center text-emerald-600 font-bold">{row.ps}</td>
                    <td className="px-4 py-3 text-slate-600 text-[11px]">{row.reason}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-[#0073e6]">{row.pct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 8. MAIN SECTION 6: DOCUMENT CONTROL */}
      <div id="section-document-control" className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center space-x-2 rtl:space-x-reverse">
            <FileText className="w-4 h-4 text-[#0073e6]" />
            <span>ENGINEERING DOCUMENT CONTROL</span>
          </h2>
          <span className="text-xs text-slate-500">Material Submittals, WIR, MIR, Drawings & Method Statements</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-xs">
          {documentStats.map((doc) => (
            <div key={doc.label} className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1.5">
              <span className="font-bold text-slate-900 block truncate">{doc.label}</span>
              <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-500">
                <div>Appr: <span className="font-bold text-emerald-600">{doc.app}</span></div>
                <div>Pend: <span className="font-bold text-amber-600">{doc.pend}</span></div>
                <div>Rej: <span className="font-bold text-rose-600">{doc.rej}</span></div>
                <div>Overdue: <span className="font-bold text-rose-700">{doc.overdue}</span></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 9. MAIN SECTION 7: PROJECT SCHEDULE (PLANNED vs ACTUAL) */}
      <div id="section-project-schedule" className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center space-x-2 rtl:space-x-reverse">
            <Calendar className="w-4 h-4 text-[#0073e6]" />
            <span>PROJECT SCHEDULE (PLANNED vs ACTUAL VARIANCE)</span>
          </h2>
          <span className="text-xs text-slate-500">Negative variance highlighted in red</span>
        </div>

        <div className="overflow-x-auto">
          {scheduleRows.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="font-semibold text-slate-600">No Projects in Schedule</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Projects and their planned vs actual timelines will be tracked here.</p>
            </div>
          ) : (
            <table className="w-full text-xs text-left rtl:text-right">
              <thead className="bg-slate-900 text-white font-bold text-[10px] uppercase">
                <tr>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3 text-right">Planned %</th>
                  <th className="px-4 py-3 text-right">Actual %</th>
                  <th className="px-4 py-3 text-right">Variance %</th>
                  <th className="px-4 py-3">Current Activity</th>
                  <th className="px-4 py-3">Next Milestone</th>
                  <th className="px-4 py-3 font-mono">Planned Comp.</th>
                  <th className="px-4 py-3 font-mono">Forecast Comp.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {scheduleRows.map((s, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{s.proj}</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700">{s.plan}%</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">{s.act}%</td>
                    <td className={`px-4 py-3 text-right font-mono font-black ${s.var < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {s.var}%
                    </td>
                    <td className="px-4 py-3 text-slate-600">{s.curr}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{s.next}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">{s.date}</td>
                    <td className={`px-4 py-3 font-mono font-bold ${s.var < 0 ? 'text-rose-600' : 'text-slate-700'}`}>{s.fc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 10. MAIN SECTION 9: HANDOVER READINESS */}
      <div id="section-handover" className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center space-x-2 rtl:space-x-reverse">
            <Award className="w-4 h-4 text-[#0073e6]" />
            <span>HANDOVER READINESS CHECKLIST</span>
          </h2>
          <span className="text-xs text-slate-500">Track key completion package deliverables</span>
        </div>

        <div className="overflow-x-auto">
          {handoverRows.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              <Award className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="font-semibold text-slate-600">No Handover Checklists</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Handover completion items will be tracked here.</p>
            </div>
          ) : (
            <table className="w-full text-xs text-left rtl:text-right">
              <thead className="bg-slate-900 text-white font-bold text-[10px] uppercase">
                <tr>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3 text-center">T&C</th>
                  <th className="px-4 py-3 text-center">Snags</th>
                  <th className="px-4 py-3 text-center">O&M</th>
                  <th className="px-4 py-3 text-center">Warranty</th>
                  <th className="px-4 py-3 text-center">Training</th>
                  <th className="px-4 py-3 text-center">Asset Reg.</th>
                  <th className="px-4 py-3 text-center">As-Built</th>
                  <th className="px-4 py-3 text-center">Completion Rep.</th>
                  <th className="px-4 py-3 text-right">Handover %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {handoverRows.map((h, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{h.proj}</td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-600">{h.tc}</td>
                    <td className="px-4 py-3 text-center font-bold text-amber-600">{h.snag}</td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-600">{h.om}</td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-600">{h.war}</td>
                    <td className="px-4 py-3 text-center font-bold text-slate-400">{h.tr}</td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-600">{h.asset}</td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-600">{h.draw}</td>
                    <td className="px-4 py-3 text-center font-bold text-slate-400">{h.rep}</td>
                    <td className="px-4 py-3 text-right font-mono font-black text-[#0073e6]">{h.pct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Project Import Center Modal (Excel / CSV / Paste) */}
      <PasteProjectListModal
        isOpen={isPasteModalOpen}
        onClose={() => setIsPasteModalOpen(false)}
        currentUser={currentUser}
        allUsers={allUsers}
        existingProjects={projects}
        onImportProjects={async (imported, options) => {
          if (onImportProjects) {
            await onImportProjects(imported, options);
          } else {
            const merged = [...projects];
            imported.forEach((ip) => {
              const matchIdx = merged.findIndex(
                (m) => m.projectNumber.toLowerCase() === ip.projectNumber?.toLowerCase()
              );
              if (matchIdx >= 0) {
                merged[matchIdx] = { ...merged[matchIdx], ...ip };
              } else {
                const newProjObj: Project = {
                  id: `prj-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
                  projectNumber: ip.projectNumber || '5S99999',
                  sorNumber: ip.projectNumber || '5S99999',
                  projectName: ip.projectName || 'Imported HVAC Project',
                  client: ip.client || 'Client Representative',
                  consultant: ip.consultant || 'Consultant Engineer',
                  mainContractor: 'MEP Contractor',
                  location: ip.location || 'UAE Site',
                  projectManagerId: currentUser.id,
                  projectManagerName: ip.projectManagerName || currentUser.name,
                  projectEngineerIds: [currentUser.id],
                  projectEngineerNames: ip.projectEngineerNames || [currentUser.name],
                  plannedStartDate: new Date().toISOString().split('T')[0],
                  plannedCompletionDate: ip.plannedCompletionDate || '2026-12-31',
                  status: (ip.status as ProjectStatus) || 'ON_TRACK',
                  healthScore: 90,
                  quarter: 'Q3 FY26',
                  criticality: 'M',
                  inCharge: currentUser.name.split(' ')[0],
                  commercialValueAed: ip.commercialValueAed || 250000,
                  remainingValueAed: (ip.commercialValueAed || 250000) * (1 - (ip.overallProgress || 0) / 100),
                  blockerCategory: ip.blockerCategory || '—',
                  nextActionToClose: ip.nextActionToClose || '—',
                  overallProgress: ip.overallProgress || 0,
                  plannedProgress: ip.overallProgress || 0,
                  phaseProgress: {
                    engineering: 100, materialSubmittal: 80, procurement: 70, delivery: 50,
                    installation: 40, electricalWorks: 30, mechanicalWorks: 30, controlsBms: 10,
                    testingCommissioning: 0, documentation: 0, handover: 0
                  },
                  milestones: [],
                  equipment: [],
                  commissioning: [],
                  delays: [],
                  clientActions: [],
                  documents: [],
                  photos: [],
                  updates: [],
                  qrConfig: {
                    qrCodeId: `qr-${Date.now()}`,
                    isActive: true,
                    generatedAt: new Date().toISOString(),
                    generatedBy: currentUser.name,
                    publicAccessUrl: `/view/project/${ip.projectNumber || '5S99999'}`,
                  },
                  publicRemarks: 'Project imported via Project Import Center.',
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                };
                merged.unshift(newProjObj);
              }
            });

            onUpdateProjects(
              merged,
              `Successfully imported ${imported.length} projects via Project Import Center`
            );
          }
        }}
      />

      {/* Mass Edit Modal */}
      <MassProjectUpdateModal
        isOpen={isMassEditOpen}
        onClose={() => setIsMassEditOpen(false)}
        projects={projects}
        onSaveAll={(updated) => onUpdateProjects(updated, 'Bulk updated projects in grid mode')}
      />

      {/* Quick Project Update Modal */}
      {selectedQuickUpdateProject && (
        <QuickProjectUpdateModal
          isOpen={!!selectedQuickUpdateProject}
          onClose={() => setSelectedQuickUpdateProject(null)}
          project={selectedQuickUpdateProject}
          currentUser={currentUser}
          onSave={(updatedP) => {
            const updated = projects.map((p) => (p.id === updatedP.id ? updatedP : p));
            onUpdateProjects(updated, `Quick update logged for ${updatedP.projectName}`);
            setSelectedQuickUpdateProject(null);
          }}
        />
      )}

      {/* Add Action Modal */}
      {showAddActionModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2 rtl:space-x-reverse">
                <Plus className="w-5 h-5 text-[#0073e6]" />
                <span>Add Action Item</span>
              </h3>
              <button
                onClick={() => setShowAddActionModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddActionSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Select Project</label>
                <select
                  value={newActionForm.projectName}
                  onChange={(e) => setNewActionForm({ ...newActionForm, projectName: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:ring-2 focus:ring-[#0073e6]"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.projectName}>
                      {p.projectNumber} - {p.projectName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Action Description</label>
                <textarea
                  required
                  rows={3}
                  value={newActionForm.action}
                  onChange={(e) => setNewActionForm({ ...newActionForm, action: e.target.value })}
                  placeholder="e.g. Schedule joint site inspection with consultant for AHU sound attenuator sign-off"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:ring-2 focus:ring-[#0073e6]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Responsible Person</label>
                  <input
                    type="text"
                    value={newActionForm.responsiblePerson}
                    onChange={(e) => setNewActionForm({ ...newActionForm, responsiblePerson: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Waiting For</label>
                  <select
                    value={newActionForm.waitingFor}
                    onChange={(e) => setNewActionForm({ ...newActionForm, waitingFor: e.target.value as any })}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                  >
                    <option value="Client">Client</option>
                    <option value="Consultant">Consultant</option>
                    <option value="Subcontractor">Subcontractor</option>
                    <option value="Daikin">Daikin</option>
                    <option value="Material">Material</option>
                    <option value="Approval">Approval</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Priority</label>
                  <select
                    value={newActionForm.priority}
                    onChange={(e) => setNewActionForm({ ...newActionForm, priority: e.target.value as any })}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={newActionForm.dueDate}
                    onChange={(e) => setNewActionForm({ ...newActionForm, dueDate: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 rtl:space-x-reverse pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddActionModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0073e6] hover:bg-blue-600 text-white rounded-xl font-bold shadow-md shadow-blue-500/20"
                >
                  Save Action
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 1. Single Project Delete Confirmation Modal */}
      {projectToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
              <Trash2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900">Delete Project?</h3>
              <p className="text-xs text-slate-600 mt-1">
                Are you sure you want to delete <span className="font-bold text-slate-800">{projectToDelete.projectName}</span> ({projectToDelete.projectNumber})?
              </p>
              <p className="text-[11px] text-slate-500 mt-2">
                This project will be removed from your active register. A snapshot will be saved in the recycle bin archive.
              </p>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setProjectToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={async () => {
                  if (!onDeleteProject) return;
                  setIsDeleting(true);
                  try {
                    await onDeleteProject(projectToDelete.id);
                    setSelectedProjectIds((prev) => {
                      const next = new Set(prev);
                      next.delete(projectToDelete.id);
                      return next;
                    });
                    setProjectToDelete(null);
                  } catch (e: any) {
                    alert(`Failed to delete project: ${e.message}`);
                  } finally {
                    setIsDeleting(false);
                  }
                }}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-all shadow-md shadow-rose-600/20 flex items-center space-x-2"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirm Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Bulk Delete Selected Projects Modal */}
      {showBulkDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
              <Trash2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900">
                Delete {selectedProjectIds.size} Selected Projects?
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                You are about to delete <span className="font-bold text-slate-800">{selectedProjectIds.size} projects</span> from your workspace.
              </p>
              <div className="mt-3 max-h-36 overflow-y-auto bg-slate-50 rounded-xl p-2.5 border border-slate-200 divide-y divide-slate-100 text-[11px]">
                {projects
                  .filter((p) => selectedProjectIds.has(p.id))
                  .map((p) => (
                    <div key={p.id} className="py-1 flex items-center justify-between text-slate-700">
                      <span className="font-medium truncate max-w-[240px]">{p.projectName}</span>
                      <span className="font-mono text-slate-400 text-[10px]">{p.projectNumber}</span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowBulkDeleteModal(false)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={async () => {
                  if (!onBulkDeleteProjects) return;
                  setIsDeleting(true);
                  try {
                    await onBulkDeleteProjects(Array.from(selectedProjectIds));
                    setSelectedProjectIds(new Set());
                    setShowBulkDeleteModal(false);
                  } catch (e: any) {
                    alert(`Failed to delete projects: ${e.message}`);
                  } finally {
                    setIsDeleting(false);
                  }
                }}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-all shadow-md shadow-rose-600/20 flex items-center space-x-2"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete {selectedProjectIds.size} Projects</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Data Quality Checker Modal */}
      {showDataQualityModal && (
        <DataQualityCheckerModal
          isOpen={true}
          projects={projects}
          currentUser={currentUser}
          allUsers={allUsers || []}
          onClose={() => setShowDataQualityModal(false)}
          onSelectProject={(project) => {
            setShowDataQualityModal(false);
            onSelectProject(project);
          }}
          onUpdateProjects={(updatedProjects, auditMessage) => {
            onUpdateProjects(updatedProjects, auditMessage);
          }}
        />
      )}

      {/* Weekly Management Report Modal */}
      {showWeeklyReportModal && (
        <WeeklyManagementReportModal
          projects={projects}
          currentUser={currentUser}
          onClose={() => setShowWeeklyReportModal(false)}
        />
      )}

      {/* OWASP ASVS 5.0 Security Test Center Modal */}
      {showSecurityTestModal && (
        <SecurityTestCenterModal
          projects={projects}
          currentUser={currentUser}
          onClose={() => setShowSecurityTestModal(false)}
        />
      )}

      {/* Project Health Diagnostic Modal */}
      {selectedHealthProject && (
        <ProjectHealthModal
          project={selectedHealthProject}
          onClose={() => setSelectedHealthProject(null)}
          onOpenGateControl={() => {
            const p = selectedHealthProject;
            setSelectedHealthProject(null);
            onSelectProject(p);
          }}
        />
      )}
    </div>
  );
}
