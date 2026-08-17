import React, { useState } from 'react';
import { Project, User, ProjectStatus } from '../types';
import { generateProjectExcelReport } from '../utils/excelGenerator';
import { generateProjectPdfReport } from '../utils/pdfGenerator';
import { BulkImportModal } from './BulkImportModal';
import { QuickProjectUpdateModal } from './QuickProjectUpdateModal';
import { MassProjectUpdateModal } from './MassProjectUpdateModal';
import { MyActionsTodayWidget } from './MyActionsTodayWidget';

import {
  FolderKanban,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  ChevronRight,
  TrendingUp,
  ShieldCheck,
  Building,
  Table,
  MapPin,
  AlertCircle,
  DollarSign,
  Plus,
  FileSpreadsheet,
  FileText,
  Zap,
  SlidersHorizontal,
  UserCheck,
  ListFilter,
  Sparkles,
} from 'lucide-react';

interface DashboardOverviewProps {
  projects: Project[];
  currentUser: User;
  onSelectProject: (project: Project) => void;
  onOpenNewProjectModal: () => void;
  onUpdateProjects: (updatedProjects: Project[], auditMessage?: string) => void;
}

export function DashboardOverview({
  projects,
  currentUser,
  onSelectProject,
  onOpenNewProjectModal,
  onUpdateProjects,
}: DashboardOverviewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'ALL' | 'MY_PROJECTS' | 'ACTION_REQ' | 'DELAYED' | 'COMPLETED'>('ALL');
  const [viewMode, setViewMode] = useState<'TABLE' | 'GRID'>('TABLE');

  // Modal States
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [isMassEditOpen, setIsMassEditOpen] = useState(false);
  const [selectedQuickUpdateProject, setSelectedQuickUpdateProject] = useState<Project | null>(null);

  // KPI Calculations
  const totalProjects = projects.length;
  const completedProjects = projects.filter((p) => p.status === 'COMPLETED').length;
  const onTrackProjects = projects.filter((p) => p.status === 'ON_TRACK').length;
  const attentionProjects = projects.filter((p) => p.status === 'ATTENTION_REQUIRED').length;
  const atRiskProjects = projects.filter((p) => p.status === 'AT_RISK').length;
  const delayedProjects = projects.filter((p) => p.status === 'DELAYED').length;

  const totalPortfolioVal = projects.reduce((acc, p) => acc + (p.commercialValueAed || 0), 0);
  const totalRemainingVal = projects.reduce(
    (acc, p) => acc + (p.remainingValueAed !== undefined ? p.remainingValueAed : (p.commercialValueAed || 0) * (1 - p.overallProgress / 100)),
    0
  );
  const totalDeliveredVal = totalPortfolioVal - totalRemainingVal;

  // Personal Projects filter
  const myProjectsCount = projects.filter(
    (p) =>
      p.inCharge?.toLowerCase().includes(currentUser.name.toLowerCase()) ||
      p.projectManagerName?.toLowerCase().includes(currentUser.name.toLowerCase()) ||
      p.projectEngineerNames?.some((pe) => pe.toLowerCase().includes(currentUser.name.toLowerCase()))
  ).length;

  // Deep Search & Tab Filter
  const filteredProjects = projects.filter((p) => {
    const query = searchQuery.toLowerCase();

    const matchesSearch =
      p.projectName.toLowerCase().includes(query) ||
      p.projectNumber.toLowerCase().includes(query) ||
      (p.sorNumber && p.sorNumber.toLowerCase().includes(query)) ||
      p.client.toLowerCase().includes(query) ||
      p.consultant.toLowerCase().includes(query) ||
      p.location.toLowerCase().includes(query) ||
      (p.inCharge && p.inCharge.toLowerCase().includes(query)) ||
      (p.blockerCategory && p.blockerCategory.toLowerCase().includes(query)) ||
      (p.nextActionToClose && p.nextActionToClose.toLowerCase().includes(query)) ||
      p.equipment.some((e) => e.tagNo.toLowerCase().includes(query) || (e.serialNumber && e.serialNumber.toLowerCase().includes(query))) ||
      p.documents.some((d) => d.title.toLowerCase().includes(query));

    let matchesTab = true;
    if (activeTab === 'MY_PROJECTS') {
      matchesTab =
        p.inCharge?.toLowerCase().includes(currentUser.name.toLowerCase()) ||
        p.projectManagerName?.toLowerCase().includes(currentUser.name.toLowerCase()) ||
        p.projectEngineerNames?.some((pe) => pe.toLowerCase().includes(currentUser.name.toLowerCase()));
    } else if (activeTab === 'ACTION_REQ') {
      matchesTab = p.status === 'ATTENTION_REQUIRED' || p.status === 'AT_RISK' || (!!p.nextActionToClose && p.status !== 'COMPLETED');
    } else if (activeTab === 'DELAYED') {
      matchesTab = p.status === 'DELAYED' || p.status === 'AT_RISK';
    } else if (activeTab === 'COMPLETED') {
      matchesTab = p.status === 'COMPLETED';
    }

    return matchesSearch && matchesTab;
  });

  const getStatusBadge = (status: ProjectStatus) => {
    switch (status) {
      case 'ON_TRACK':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            ON TRACK
          </span>
        );
      case 'ATTENTION_REQUIRED':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
            ATTENTION
          </span>
        );
      case 'AT_RISK':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-orange-500/10 text-orange-400 border border-orange-500/30 flex items-center gap-1">
            <AlertCircle className="w-3 h-3 text-orange-400 shrink-0" />
            AT RISK
          </span>
        );
      case 'DELAYED':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30 flex items-center gap-1">
            <Clock className="w-3 h-3 text-rose-400 shrink-0" />
            DELAYED
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/30 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-blue-400 shrink-0" />
            COMPLETED
          </span>
        );
      default:
        return null;
    }
  };

  const handleBulkImportSuccess = (newProjects: Project[], auditDetails: string) => {
    // Merge new projects with existing, replacing matching IDs
    const merged = [...projects];
    newProjects.forEach((np) => {
      const idx = merged.findIndex((p) => p.id === np.id || p.projectNumber === np.projectNumber);
      if (idx >= 0) merged[idx] = np;
      else merged.unshift(np);
    });

    onUpdateProjects(merged, auditDetails);
  };

  return (
    <div className="space-y-8">
      {/* Role Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 border border-sky-500/20 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-sky-500/10 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-sky-400" />
              <span className="text-xs font-semibold text-sky-400 uppercase tracking-widest">
                DAIKIN MEA CENTRAL PROJECT CONTROL PLATFORM
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-100 tracking-tight">
              Welcome back, {currentUser.name}
            </h1>
            <p className="text-xs text-slate-400 max-w-xl leading-relaxed">
              Professional HVAC project control tracker with automated Excel reports, executive PDFs, smart paste import, and 1-click status updates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsBulkImportOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-sky-500/40 text-sky-300 font-bold text-xs flex items-center gap-2 transition-all shadow-md"
            >
              <FileSpreadsheet className="w-4 h-4 text-sky-400" />
              <span>Paste My Project List</span>
            </button>

            <button
              onClick={() => setIsMassEditOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center gap-2 transition-all shadow-md"
            >
              <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
              <span>Excel Table Edit Mode</span>
            </button>

            {currentUser.role === 'ADMIN' && (
              <button
                onClick={onOpenNewProjectModal}
                className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-md shadow-sky-600/20"
              >
                <Plus className="w-4 h-4" />
                <span>New Project</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Daily Actions Widget */}
      <MyActionsTodayWidget projects={projects} currentUser={currentUser} onSelectProject={onSelectProject} />

      {/* Commercial Financial Metrics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-950/80 border border-sky-500/30 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold text-sky-400 uppercase tracking-wider">Total Portfolio Value</p>
            <p className="text-xl font-extrabold text-slate-100 mt-1">
              AED {totalPortfolioVal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">Across {totalProjects} projects</p>
          </div>
          <div className="p-3 bg-sky-500/10 rounded-xl border border-sky-500/20 text-sky-400">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-950/80 border border-emerald-500/30 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">Delivered Value</p>
            <p className="text-xl font-extrabold text-emerald-400 mt-1">
              AED {totalDeliveredVal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {totalPortfolioVal > 0 ? ((totalDeliveredVal / totalPortfolioVal) * 100).toFixed(1) : 0}% progress achieved
            </p>
          </div>
          <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-emerald-400">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-950/80 border border-amber-500/30 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider">Remaining Unbilled</p>
            <p className="text-xl font-extrabold text-amber-300 mt-1">
              AED {totalRemainingVal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">Pending milestones & commissioning</p>
          </div>
          <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20 text-amber-400">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-950/80 border border-blue-500/30 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-semibold text-blue-400 uppercase tracking-wider">Completion Ratio</p>
            <p className="text-xl font-extrabold text-blue-300 mt-1">
              {completedProjects} / {totalProjects} Projects
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {totalProjects > 0 ? ((completedProjects / totalProjects) * 100).toFixed(0) : 0}% handed over
            </p>
          </div>
          <div className="p-3 bg-blue-500/10 rounded-xl border border-blue-500/20 text-blue-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
          <div className="relative w-full lg:w-96">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
            <input
              type="text"
              placeholder="Search SOR, project, client, serial #, tag, doc..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-sky-500 transition-colors"
            />
          </div>

          {/* Quick Filter Tabs */}
          <div className="flex items-center space-x-1.5 overflow-x-auto w-full lg:w-auto pb-1 lg:pb-0">
            <button
              onClick={() => setActiveTab('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                activeTab === 'ALL'
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-600/20'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              All Projects ({projects.length})
            </button>

            <button
              onClick={() => setActiveTab('MY_PROJECTS')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                activeTab === 'MY_PROJECTS'
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-600/20'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 text-sky-400" />
              <span>My Projects ({myProjectsCount})</span>
            </button>

            <button
              onClick={() => setActiveTab('ACTION_REQ')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                activeTab === 'ACTION_REQ'
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              Action Required ({attentionProjects + atRiskProjects})
            </button>

            <button
              onClick={() => setActiveTab('DELAYED')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                activeTab === 'DELAYED'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              Delayed / Critical ({delayedProjects})
            </button>

            <button
              onClick={() => setActiveTab('COMPLETED')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                activeTab === 'COMPLETED'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              Completed ({completedProjects})
            </button>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="p-4 border-b border-slate-800/80 bg-slate-900/60 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Table className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
              DAIKIN PROJECT CONTROL TRACKER — REAL SITES REGISTER
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            Showing {filteredProjects.length} of {totalProjects} Projects
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900/90 text-slate-400 border-b border-slate-800 uppercase text-[10px] font-bold tracking-wider">
                <th className="p-3">SOR / Ref #</th>
                <th className="p-3">Project & Client</th>
                <th className="p-3">Location</th>
                <th className="p-3">Progress</th>
                <th className="p-3">In-Charge</th>
                <th className="p-3 text-right">Contract Sum (AED)</th>
                <th className="p-3">Status</th>
                <th className="p-3">Blocker / Next Action</th>
                <th className="p-3 text-center">Quick Tools & Reports</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredProjects.length > 0 ? (
                filteredProjects.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => onSelectProject(p)}
                    className="hover:bg-slate-900/80 cursor-pointer transition-colors group"
                  >
                    <td className="p-3 whitespace-nowrap font-mono font-bold text-sky-400">
                      {p.sorNumber || p.projectNumber}
                    </td>

                    <td className="p-3 max-w-[240px]">
                      <div className="font-bold text-slate-100 group-hover:text-sky-300 transition-colors line-clamp-1">
                        {p.projectName}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">{p.client}</div>
                    </td>

                    <td className="p-3 whitespace-nowrap text-slate-400">
                      <div className="flex items-center space-x-1">
                        <MapPin className="w-3 h-3 text-slate-500" />
                        <span>{p.location}</span>
                      </div>
                    </td>

                    <td className="p-3 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        <span
                          className={`font-mono font-bold text-xs ${
                            p.overallProgress === 100
                              ? 'text-blue-400'
                              : p.overallProgress > 0
                              ? 'text-emerald-400'
                              : 'text-slate-500'
                          }`}
                        >
                          {p.overallProgress}%
                        </span>
                        <div className="w-12 bg-slate-900 h-1.5 rounded-full overflow-hidden border border-slate-800">
                          <div
                            className={`h-full ${p.overallProgress === 100 ? 'bg-blue-400' : 'bg-emerald-400'}`}
                            style={{ width: `${p.overallProgress}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="p-3 whitespace-nowrap text-slate-300 font-medium">{p.inCharge || 'Yahia'}</td>

                    <td className="p-3 whitespace-nowrap text-right font-mono font-bold text-slate-200">
                      {p.commercialValueAed && p.commercialValueAed > 0
                        ? `AED ${p.commercialValueAed.toLocaleString('en-US')}`
                        : '—'}
                    </td>

                    <td className="p-3 whitespace-nowrap">{getStatusBadge(p.status)}</td>

                    <td className="p-3 max-w-[220px] text-[11px]">
                      <p className="line-clamp-1 text-slate-200 font-medium">
                        {p.nextActionToClose || 'On track per schedule'}
                      </p>
                      {p.blockerCategory && p.blockerCategory !== 'None' && (
                        <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          Blocker: {p.blockerCategory}
                        </span>
                      )}
                    </td>

                    {/* Quick Report Download Buttons on Row */}
                    <td className="p-3 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center space-x-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setSelectedQuickUpdateProject(p)}
                          className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 hover:bg-amber-500 hover:text-slate-950 border border-amber-500/30 transition-all"
                          title="1-Click Quick Update"
                        >
                          <Zap className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => generateProjectExcelReport(p)}
                          className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-slate-950 border border-emerald-500/30 transition-all"
                          title="Download Excel Report (.xlsx)"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => generateProjectPdfReport(p)}
                          className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white border border-rose-500/30 transition-all"
                          title="Download Executive PDF Report (.pdf)"
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectProject(p)}
                          className="px-2 py-1 rounded-lg bg-sky-600/20 border border-sky-500/30 text-sky-300 hover:bg-sky-600 hover:text-white transition-all text-[11px] font-bold flex items-center gap-1 ml-1"
                        >
                          <span>Manage</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    No projects found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bulk Import Modal */}
      <BulkImportModal
        isOpen={isBulkImportOpen}
        onClose={() => setIsBulkImportOpen(false)}
        currentUser={currentUser}
        existingProjects={projects}
        onImportSuccess={handleBulkImportSuccess}
      />

      {/* Quick Project Update Modal */}
      <QuickProjectUpdateModal
        isOpen={!!selectedQuickUpdateProject}
        project={selectedQuickUpdateProject}
        onClose={() => setSelectedQuickUpdateProject(null)}
        onSave={(updatedProject) => {
          const updatedList = projects.map((p) => (p.id === updatedProject.id ? updatedProject : p));
          onUpdateProjects(updatedList, `Quick updated project ${updatedProject.projectName}`);
        }}
      />

      {/* Mass Project Table Edit Mode Modal */}
      <MassProjectUpdateModal
        isOpen={isMassEditOpen}
        projects={projects}
        onClose={() => setIsMassEditOpen(false)}
        onSaveAll={(updatedProjects) => {
          onUpdateProjects(updatedProjects, 'Mass updated multiple projects via Table Edit Mode');
        }}
      />
    </div>
  );
}
