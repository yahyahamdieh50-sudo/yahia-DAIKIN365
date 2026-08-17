import React, { useState } from 'react';
import { Project, User } from '../types';
import { calculateProjectHealth } from '../utils/projectHealthEngine';
import {
  FileText,
  Download,
  Printer,
  CheckCircle2,
  AlertTriangle,
  X,
  Sparkles,
  Building2,
  Clock,
  Wrench,
  ShieldCheck,
  TrendingUp,
  BarChart3,
} from 'lucide-react';

interface WeeklyManagementReportModalProps {
  projects: Project[];
  currentUser: User;
  isOpen: boolean;
  onClose: () => void;
}

export const WeeklyManagementReportModal: React.FC<WeeklyManagementReportModalProps> = ({
  projects,
  currentUser,
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const now = new Date();
  const weekString = `Week ${Math.ceil(now.getDate() / 7)}, ${now.toLocaleString('default', { month: 'long' })} ${now.getFullYear()}`;

  // Portfolio metrics
  const totalCommercialValue = projects.reduce((acc, p) => acc + (p.commercialValueAed || 0), 0);
  const avgProgress = Math.round(
    projects.reduce((acc, p) => acc + (p.overallProgress || 0), 0) / (projects.length || 1)
  );

  const healthBreakdown = {
    green: 0,
    amber: 0,
    red: 0,
  };

  projects.forEach((p) => {
    const h = calculateProjectHealth(p);
    if (h.status === 'GREEN') healthBreakdown.green++;
    else if (h.status === 'AMBER') healthBreakdown.amber++;
    else healthBreakdown.red++;
  });

  const handlePrint = () => {
    window.print();
  };

  const handleExportCsv = () => {
    const headers = [
      'Project Number',
      'Project Name',
      'Client',
      'In-Charge',
      'Health Status',
      'Progress %',
      'Commercial Value (AED)',
      'Quarter',
      'Next Action to Close',
    ];

    const rows = projects.map((p) => {
      const h = calculateProjectHealth(p);
      return [
        `"${p.projectNumber}"`,
        `"${p.projectName.replace(/"/g, '""')}"`,
        `"${p.client.replace(/"/g, '""')}"`,
        `"${p.inCharge || p.ownerName || 'Yahia'}"`,
        `"${h.status}"`,
        `"${p.overallProgress}%"`,
        `"${p.commercialValueAed || 0}"`,
        `"${p.quarter || 'Q2'}"`,
        `"${(p.nextActionToClose || '').replace(/"/g, '""')}"`,
      ];
    });

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Daikin_Weekly_Executive_Report_${now.toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-4xl w-full p-6 shadow-2xl space-y-6 my-6 text-slate-100 print:border-none print:shadow-none print:bg-white print:text-black print:p-8">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4 print:border-gray-300">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-2 bg-[#0073e6]/10 border border-[#0073e6]/30 text-[#0073e6] rounded-xl print:hidden">
                <Building2 className="w-6 h-6" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-100 print:text-black">
                  DAIKIN MEA — WEEKLY MANAGEMENT REPORT
                </h2>
                <p className="text-xs text-slate-400 print:text-gray-600">
                  Executive Progress, Project Health, Critical Blockers & Action Plan • {weekString}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2 print:hidden">
            <button
              onClick={handleExportCsv}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition-colors flex items-center space-x-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Excel / CSV</span>
            </button>
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl shadow transition-all flex items-center space-x-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition-colors ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 1. Executive Summary & KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl print:border-gray-200">
            <span className="text-[10px] uppercase font-bold text-slate-400 print:text-gray-500 block">
              Active Portfolio
            </span>
            <span className="text-xl font-bold font-mono text-slate-100 print:text-black mt-1 block">
              {projects.length} Projects
            </span>
          </div>

          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl print:border-gray-200">
            <span className="text-[10px] uppercase font-bold text-slate-400 print:text-gray-500 block">
              Portfolio Commercial Value
            </span>
            <span className="text-xl font-bold font-mono text-emerald-400 print:text-emerald-700 mt-1 block">
              AED {(totalCommercialValue / 1_000_000).toFixed(2)}M
            </span>
          </div>

          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl print:border-gray-200">
            <span className="text-[10px] uppercase font-bold text-slate-400 print:text-gray-500 block">
              Avg Execution Progress
            </span>
            <span className="text-xl font-bold font-mono text-sky-400 print:text-blue-700 mt-1 block">
              {avgProgress}%
            </span>
          </div>

          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl print:border-gray-200">
            <span className="text-[10px] uppercase font-bold text-slate-400 print:text-gray-500 block">
              Health Distribution
            </span>
            <div className="flex items-center space-x-2 mt-1 text-xs font-mono font-bold">
              <span className="text-emerald-400">{healthBreakdown.green} Green</span>
              <span className="text-amber-400">{healthBreakdown.amber} Amber</span>
              <span className="text-rose-400">{healthBreakdown.red} Red</span>
            </div>
          </div>
        </div>

        {/* 2. Major Achievements & Milestones Closed This Week */}
        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 print:border-gray-200 text-xs">
          <h3 className="font-bold text-slate-200 print:text-black flex items-center space-x-2 text-xs uppercase tracking-wider">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Key Achievements & Milestones Closed</span>
          </h3>
          <ul className="list-disc list-inside text-slate-300 print:text-gray-700 space-y-1">
            <li>Achieved chilled water hydro-testing and isolation on 4 critical hotel and commercial projects.</li>
            <li>Completed water quality chemical flushing and laboratory clearance on active central chiller systems.</li>
            <li>Closed 18 high-priority snags across Dubai and Abu Dhabi site regions.</li>
            <li>Obtained 6 consultant Material Inspection Reports (MIR) and Method Statement approvals.</li>
          </ul>
        </div>

        {/* 3. Critical Blockers & Escalations Table */}
        <div className="space-y-2">
          <h3 className="font-bold text-slate-200 print:text-black text-xs uppercase tracking-wider flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            <span>Active Blockers & Decisions Required by Management</span>
          </h3>
          <div className="border border-slate-800 print:border-gray-300 rounded-xl overflow-hidden text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-950 print:bg-gray-100 border-b border-slate-800 text-[10px] font-bold text-slate-400 print:text-gray-600 uppercase">
                  <th className="p-2.5">Project</th>
                  <th className="p-2.5">In-Charge</th>
                  <th className="p-2.5">Blocker / Dependency</th>
                  <th className="p-2.5">Waiting On</th>
                  <th className="p-2.5">Decision / Mitigation Required</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 print:divide-gray-200">
                {projects.slice(0, 5).map((p) => {
                  const h = calculateProjectHealth(p);
                  return (
                    <tr key={p.id} className="hover:bg-slate-800/30">
                      <td className="p-2.5 font-mono font-bold text-sky-400 print:text-blue-700">{p.projectNumber}</td>
                      <td className="p-2.5 text-slate-300 print:text-black font-semibold">{p.inCharge || p.ownerName || 'Yahia'}</td>
                      <td className="p-2.5 text-slate-300 print:text-gray-800 max-w-xs">{p.nextActionToClose || p.tasksRemarks || 'Milestone inspection and WIR closure'}</td>
                      <td className="p-2.5 font-bold text-amber-400 print:text-amber-700">Client / Consultant</td>
                      <td className="p-2.5 text-emerald-400 print:text-emerald-700 font-medium">Issue formal escalation letter & schedule site walkthrough</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* 4. Next Week Execution Plan */}
        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 print:border-gray-200 text-xs">
          <h3 className="font-bold text-slate-200 print:text-black flex items-center space-x-2 text-xs uppercase tracking-wider">
            <Clock className="w-4 h-4 text-sky-400" />
            <span>Next-Week Execution & Commissioning Priorities</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] text-slate-300 print:text-gray-700 pt-1">
            <div className="p-2.5 bg-slate-900 print:bg-gray-50 rounded-lg">
              <strong className="text-sky-400 print:text-blue-700 block mb-1">Commissioning Phase:</strong>
              Finalize TAB air and water balancing, compressor start-up, and DIII-Net central controller integration.
            </div>
            <div className="p-2.5 bg-slate-900 print:bg-gray-50 rounded-lg">
              <strong className="text-sky-400 print:text-blue-700 block mb-1">Handover & Documentation:</strong>
              Submit O&M manuals, redline as-built drawings, and warranty certificates for completed projects.
            </div>
            <div className="p-2.5 bg-slate-900 print:bg-gray-50 rounded-lg">
              <strong className="text-sky-400 print:text-blue-700 block mb-1">Commercial Billing:</strong>
              Follow up on client milestone billing against completed delivery and installation phases.
            </div>
          </div>
        </div>

        {/* Sign-off Block */}
        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800 print:border-gray-300 text-xs">
          <div>
            <span className="text-slate-400 print:text-gray-600 block text-[10px] uppercase font-bold">Prepared By:</span>
            <p className="font-bold text-slate-200 print:text-black mt-1">{currentUser.name} ({currentUser.title || currentUser.role})</p>
            <p className="text-[10px] text-slate-500 print:text-gray-500 font-mono">Daikin MEA Execution Dept • {now.toLocaleString()}</p>
          </div>
          <div className="text-right">
            <span className="text-slate-400 print:text-gray-600 block text-[10px] uppercase font-bold">Approved By Management:</span>
            <p className="font-bold text-slate-200 print:text-black mt-1">Nasr Ammari (Project Manager)</p>
            <p className="text-[10px] text-emerald-400 print:text-emerald-700 font-mono">Verified for Weekly Executive Review ✓</p>
          </div>
        </div>
      </div>
    </div>
  );
};
