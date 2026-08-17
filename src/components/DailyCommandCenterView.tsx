import React, { useState, useMemo } from 'react';
import { Project, User, ProjectStatus } from '../types';
import { normalizeProjects } from '../utils/projectNormalizer';
import {
  CheckSquare,
  Clock,
  AlertTriangle,
  Users,
  Building2,
  Wrench,
  Calendar,
  ChevronRight,
  Sparkles,
  ExternalLink,
  MessageSquare,
  Mail,
  CheckCircle2,
  AlertCircle,
  Filter,
  Search,
  Activity,
  ArrowUpRight,
} from 'lucide-react';

interface DailyCommandCenterViewProps {
  projects: Project[];
  currentUser: User;
  onSelectProject: (project: Project) => void;
  onUpdateProject?: (updatedProject: Project, auditMessage?: string) => void;
  onOpenQuickUpdateModal?: (project: Project) => void;
}

type CommandTab =
  | 'ACTIONS_TODAY'
  | 'OVERDUE'
  | 'NEED_CLIENT'
  | 'NEED_CONSULTANT'
  | 'NEED_SUBCONTRACTOR'
  | 'COMMISSIONING_THIS_WEEK'
  | 'NOT_UPDATED';

export const DailyCommandCenterView: React.FC<DailyCommandCenterViewProps> = ({
  projects = [],
  currentUser,
  onSelectProject,
  onUpdateProject,
  onOpenQuickUpdateModal,
}) => {
  const [activeTab, setActiveTab] = useState<CommandTab>('ACTIONS_TODAY');
  const [searchQuery, setSearchQuery] = useState('');

  const safeProjects = useMemo(() => normalizeProjects(projects), [projects]);
  const now = new Date();

  // Categorize projects and action items
  const categorizedData = useMemo(() => {
    // 1. Actions Today & Overdue
    const allActions: Array<{
      id: string;
      project: Project;
      title: string;
      responsible: string;
      dueDate?: string;
      waitingFor: 'Client' | 'Consultant' | 'Subcontractor' | 'Daikin';
      isOverdue: boolean;
      status: string;
    }> = [];

    safeProjects.forEach((p) => {
      // From clientActions
      (p.clientActions || []).forEach((ca) => {
        const isOverdue = ca.status === 'OVERDUE' || (Boolean(ca.dueDate) && new Date(ca.dueDate) < now);
        let waitingFor: 'Client' | 'Consultant' | 'Subcontractor' | 'Daikin' = 'Client';
        const resp = (ca.responsiblePerson || '').toLowerCase();
        if (resp.includes('consultant')) waitingFor = 'Consultant';
        else if (resp.includes('subcontractor') || resp.includes('contractor')) waitingFor = 'Subcontractor';
        else if (resp.includes('daikin') || resp.includes('yahia') || resp.includes('munawar') || resp.includes('syed')) waitingFor = 'Daikin';

        allActions.push({
          id: `ca-${ca.id}`,
          project: p,
          title: ca.item || ca.requiredAction,
          responsible: ca.responsiblePerson,
          dueDate: ca.dueDate,
          waitingFor,
          isOverdue,
          status: ca.status,
        });
      });

      // From delays
      (p.delays || []).filter((d) => d.status !== 'RESOLVED').forEach((d) => {
        let waitingFor: 'Client' | 'Consultant' | 'Subcontractor' | 'Daikin' = 'Daikin';
        if (d.category === 'CLIENT') waitingFor = 'Client';
        else if (d.category === 'CONSULTANT') waitingFor = 'Consultant';
        else if (d.category === 'SUBCONTRACTOR') waitingFor = 'Subcontractor';

        const isOverdue = Boolean(d.dueDate) && new Date(d.dueDate) < now;
        allActions.push({
          id: `delay-${d.id}`,
          project: p,
          title: `${d.title}: ${d.mitigationAction || d.description}`,
          responsible: d.responsibleOwner || 'Assigned Engineer',
          dueDate: d.dueDate,
          waitingFor,
          isOverdue,
          status: d.status,
        });
      });

      // From Next Action to Close
      if (p.nextActionToClose && p.status !== 'COMPLETED') {
        allActions.push({
          id: `next-act-${p.id}`,
          project: p,
          title: p.nextActionToClose,
          responsible: p.inCharge || p.ownerName || 'Engineer',
          dueDate: p.targetEndDate || p.plannedCompletionDate,
          waitingFor: 'Daikin',
          isOverdue: p.status === 'DELAYED',
          status: 'IN_PROGRESS',
        });
      }
    });

    // 2. Commissioning This Week
    const commissioningThisWeek = safeProjects.filter((p) => {
      if (p.status === 'COMPLETED') return false;
      const isCommStage = (p.commissioning && p.commissioning.length > 0) || p.overallProgress >= 70;
      return isCommStage;
    });

    // 3. Projects Not Updated (> 5 days)
    const notUpdatedProjects = safeProjects.filter((p) => {
      if (p.status === 'COMPLETED') return false;
      if (!p.updatedAt) return true;
      const daysSince = Math.floor((now.getTime() - new Date(p.updatedAt).getTime()) / (1000 * 60 * 60 * 24));
      return daysSince >= 5;
    });

    return {
      allActions,
      actionsToday: allActions.filter((a) => !a.isOverdue && a.status !== 'COMPLETED'),
      overdueActions: allActions.filter((a) => a.isOverdue && a.status !== 'COMPLETED'),
      needClient: allActions.filter((a) => a.waitingFor === 'Client' && a.status !== 'COMPLETED'),
      needConsultant: allActions.filter((a) => a.waitingFor === 'Consultant' && a.status !== 'COMPLETED'),
      needSubcontractor: allActions.filter((a) => a.waitingFor === 'Subcontractor' && a.status !== 'COMPLETED'),
      commissioningThisWeek,
      notUpdatedProjects,
    };
  }, [safeProjects]);

  const getFilteredData = () => {
    let items: any[] = [];
    switch (activeTab) {
      case 'ACTIONS_TODAY':
        items = categorizedData.actionsToday;
        break;
      case 'OVERDUE':
        items = categorizedData.overdueActions;
        break;
      case 'NEED_CLIENT':
        items = categorizedData.needClient;
        break;
      case 'NEED_CONSULTANT':
        items = categorizedData.needConsultant;
        break;
      case 'NEED_SUBCONTRACTOR':
        items = categorizedData.needSubcontractor;
        break;
      case 'COMMISSIONING_THIS_WEEK':
        items = categorizedData.commissioningThisWeek;
        break;
      case 'NOT_UPDATED':
        items = categorizedData.notUpdatedProjects;
        break;
    }

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      items = items.filter((item) => {
        const title = item.title || item.projectName || '';
        const projNum = item.project?.projectNumber || item.projectNumber || '';
        const resp = item.responsible || item.inCharge || '';
        return title.toLowerCase().includes(q) || projNum.toLowerCase().includes(q) || resp.toLowerCase().includes(q);
      });
    }

    return items;
  };

  const currentItems = getFilteredData();

  const handleCopyReminder = (item: any) => {
    const text = `*Daikin MEA Project Coordination Update*\nProject: ${item.project?.projectName || item.projectName} (${item.project?.projectNumber || item.projectNumber})\nRequired Action: ${item.title || item.nextActionToClose || 'Progress review'}\nResponsible: ${item.responsible || item.inCharge}\nDue: ${item.dueDate || 'Immediate'}\nStatus: Urgent Site Attention Required`;
    navigator.clipboard.writeText(text);
    alert('WhatsApp / Email Reminder text copied to clipboard!');
  };

  return (
    <div id="section-daily-command" className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5 shadow-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-2 bg-gradient-to-br from-sky-500/20 to-blue-600/20 border border-sky-500/30 text-sky-400 rounded-xl">
              <CheckSquare className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-100 flex items-center space-x-2">
                <span>My Daily Command Center</span>
                <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-bold rounded-full">
                  Live Engine
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Consolidated daily execution dashboard: Overdue, Pending External Approvals, Commissioning & Stale Projects
              </p>
            </div>
          </div>
        </div>

        {/* Quick Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search daily actions..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
        </div>
      </div>

      {/* 7 Tab Filter Pills */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs font-bold no-scrollbar">
        <button
          onClick={() => setActiveTab('ACTIONS_TODAY')}
          className={`px-3.5 py-2 rounded-xl border transition-all flex items-center space-x-1.5 whitespace-nowrap ${
            activeTab === 'ACTIONS_TODAY'
              ? 'bg-sky-600 border-sky-500 text-white shadow-lg shadow-sky-900/30'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <CheckSquare className="w-3.5 h-3.5" />
          <span>My Actions Today</span>
          <span className="px-1.5 py-0.2 bg-slate-900/80 rounded-full text-[10px] font-mono">
            {categorizedData.actionsToday.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('OVERDUE')}
          className={`px-3.5 py-2 rounded-xl border transition-all flex items-center space-x-1.5 whitespace-nowrap ${
            activeTab === 'OVERDUE'
              ? 'bg-rose-600 border-rose-500 text-white shadow-lg shadow-rose-900/30'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
          <span>Overdue Actions</span>
          <span className="px-1.5 py-0.2 bg-rose-950 text-rose-300 rounded-full text-[10px] font-mono">
            {categorizedData.overdueActions.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('NEED_CLIENT')}
          className={`px-3.5 py-2 rounded-xl border transition-all flex items-center space-x-1.5 whitespace-nowrap ${
            activeTab === 'NEED_CLIENT'
              ? 'bg-amber-600 border-amber-500 text-white shadow-lg shadow-amber-900/30'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Need Client</span>
          <span className="px-1.5 py-0.2 bg-slate-900 rounded-full text-[10px] font-mono">
            {categorizedData.needClient.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('NEED_CONSULTANT')}
          className={`px-3.5 py-2 rounded-xl border transition-all flex items-center space-x-1.5 whitespace-nowrap ${
            activeTab === 'NEED_CONSULTANT'
              ? 'bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-900/30'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Need Consultant</span>
          <span className="px-1.5 py-0.2 bg-slate-900 rounded-full text-[10px] font-mono">
            {categorizedData.needConsultant.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('NEED_SUBCONTRACTOR')}
          className={`px-3.5 py-2 rounded-xl border transition-all flex items-center space-x-1.5 whitespace-nowrap ${
            activeTab === 'NEED_SUBCONTRACTOR'
              ? 'bg-teal-600 border-teal-500 text-white shadow-lg shadow-teal-900/30'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>Need Subcontractor</span>
          <span className="px-1.5 py-0.2 bg-slate-900 rounded-full text-[10px] font-mono">
            {categorizedData.needSubcontractor.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('COMMISSIONING_THIS_WEEK')}
          className={`px-3.5 py-2 rounded-xl border transition-all flex items-center space-x-1.5 whitespace-nowrap ${
            activeTab === 'COMMISSIONING_THIS_WEEK'
              ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-900/30'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Commissioning This Week</span>
          <span className="px-1.5 py-0.2 bg-slate-900 rounded-full text-[10px] font-mono">
            {categorizedData.commissioningThisWeek.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('NOT_UPDATED')}
          className={`px-3.5 py-2 rounded-xl border transition-all flex items-center space-x-1.5 whitespace-nowrap ${
            activeTab === 'NOT_UPDATED'
              ? 'bg-orange-600 border-orange-500 text-white shadow-lg shadow-orange-900/30'
              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Projects Not Updated (&gt;5d)</span>
          <span className="px-1.5 py-0.2 bg-slate-900 rounded-full text-[10px] font-mono">
            {categorizedData.notUpdatedProjects.length}
          </span>
        </button>
      </div>

      {/* Content List */}
      <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
        {currentItems.length === 0 ? (
          <div className="p-8 text-center bg-slate-950/60 border border-slate-800/80 rounded-xl space-y-1">
            <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto" />
            <p className="text-xs font-bold text-slate-200">No Pending Items in this Category!</p>
            <p className="text-[11px] text-slate-500">
              All actions are closed and milestones are up to date.
            </p>
          </div>
        ) : (
          currentItems.map((item, idx) => {
            const isProjectObj = !item.title && Boolean(item.projectNumber);
            const targetProject = isProjectObj ? (item as Project) : item.project;

            return (
              <div
                key={item.id || idx}
                className="p-3.5 bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition-colors"
              >
                <div className="space-y-1 flex-1">
                  <div className="flex items-center space-x-2">
                    <span className="px-2 py-0.5 bg-sky-500/10 border border-sky-500/30 text-sky-400 font-mono text-[10px] font-bold rounded">
                      {targetProject.projectNumber}
                    </span>
                    <button
                      onClick={() => onSelectProject(targetProject)}
                      className="font-bold text-slate-100 hover:text-sky-400 transition-colors text-left"
                    >
                      {targetProject.projectName}
                    </button>
                    {item.waitingFor && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                          item.waitingFor === 'Client'
                            ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                            : item.waitingFor === 'Consultant'
                            ? 'bg-purple-500/10 text-purple-300 border border-purple-500/30'
                            : item.waitingFor === 'Subcontractor'
                            ? 'bg-teal-500/10 text-teal-300 border border-teal-500/30'
                            : 'bg-sky-500/10 text-sky-300 border border-sky-500/30'
                        }`}
                      >
                        Waiting on {item.waitingFor}
                      </span>
                    )}
                    {item.isOverdue && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse">
                        Overdue
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-200 font-medium">
                    {item.title || targetProject.nextActionToClose || targetProject.scopeSummary || 'Routine execution monitoring'}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 pt-0.5">
                    <span>In-Charge: <strong className="text-slate-300">{item.responsible || targetProject.inCharge || 'Yahia'}</strong></span>
                    {item.dueDate && (
                      <span>Due: <strong className="text-slate-300 font-mono">{item.dueDate}</strong></span>
                    )}
                    <span>Overall Progress: <strong className="text-emerald-400 font-mono">{targetProject.overallProgress}%</strong></span>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    onClick={() => handleCopyReminder(item)}
                    title="Copy WhatsApp/Email Reminder"
                    className="p-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-sky-400 border border-slate-800 rounded-xl transition-colors flex items-center space-x-1"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span className="text-[11px] font-bold hidden sm:inline">Draft Reminder</span>
                  </button>

                  <button
                    onClick={() => onSelectProject(targetProject)}
                    className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl transition-all shadow flex items-center space-x-1"
                  >
                    <span>Open</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
