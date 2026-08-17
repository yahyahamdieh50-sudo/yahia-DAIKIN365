import React, { useState, useMemo } from 'react';
import { Project, User, DataQualityIssue, DataQualityIssueType } from '../types';
import { checkProjectDataQuality } from '../utils/dataQualityChecker';
import {
  ShieldAlert,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  X,
  Search,
  Filter,
  Wrench,
  Sparkles,
  Download,
  FileSpreadsheet,
  ArrowRight,
  UserCheck,
  Calendar,
  Layers,
} from 'lucide-react';

interface DataQualityCheckerModalProps {
  projects: Project[];
  allUsers?: User[];
  currentUser?: User;
  isOpen?: boolean;
  onClose: () => void;
  onSelectProject?: (project: Project) => void;
  onUpdateProjects?: (updatedProjects: Project[], auditMessage?: string) => void;
}

export const DataQualityCheckerModal: React.FC<DataQualityCheckerModalProps> = ({
  projects,
  allUsers = [],
  currentUser = { id: 'usr-1', name: 'Yahia Hamdieh', email: 'yahia@daikin.com', role: 'ADMIN' },
  isOpen = true,
  onClose,
  onSelectProject,
  onUpdateProjects,
}) => {
  const [selectedIssueType, setSelectedIssueType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | 'ERROR' | 'WARNING'>('ALL');
  const [fixedIssueIds, setFixedIssueIds] = useState<Set<string>>(new Set());
  const [fixNotification, setFixNotification] = useState<string | null>(null);

  const issues: DataQualityIssue[] = useMemo(() => {
    return checkProjectDataQuality(projects, allUsers || []).filter((issue) => !fixedIssueIds.has(issue.id));
  }, [projects, allUsers, fixedIssueIds]);

  if (isOpen === false) return null;

  const errorCount = issues.filter((i) => i.severity === 'ERROR').length;
  const warningCount = issues.filter((i) => i.severity === 'WARNING').length;

  const filteredIssues = issues.filter((issue) => {
    if (severityFilter !== 'ALL' && issue.severity !== severityFilter) return false;
    if (selectedIssueType !== 'ALL' && issue.issueType !== selectedIssueType) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      return (
        issue.projectNumber.toLowerCase().includes(q) ||
        issue.projectName.toLowerCase().includes(q) ||
        issue.description.toLowerCase().includes(q) ||
        issue.field.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleQuickFix = (issue: DataQualityIssue) => {
    if (!onUpdateProjects) return;

    const targetProject = projects.find((p) => p.id === issue.projectId);
    if (!targetProject) return;

    let updatedProject: Project = { ...targetProject };

    switch (issue.issueType) {
      case 'MISSING_OWNER':
        updatedProject.inCharge = currentUser.name.split(' ')[0] || 'Yahia';
        updatedProject.ownerName = currentUser.name;
        updatedProject.ownerEmail = currentUser.email;
        updatedProject.ownerUserId = currentUser.id;
        break;
      case 'INVALID_PROGRESS':
        updatedProject.overallProgress = Math.max(0, Math.min(100, targetProject.overallProgress || 0));
        break;
      case 'INCONSISTENT_STATUS':
        if (targetProject.overallProgress === 100) {
          updatedProject.status = 'COMPLETED';
        } else if (targetProject.status === 'COMPLETED' && targetProject.overallProgress < 100) {
          updatedProject.overallProgress = 100;
        }
        break;
      case 'MISSING_NEXT_ACTION':
        updatedProject.nextActionToClose = 'Follow up on pending site inspection & milestone deliverables';
        break;
      case 'IMPOSSIBLE_DATES':
        if (targetProject.startDate && targetProject.targetEndDate && new Date(targetProject.startDate) > new Date(targetProject.targetEndDate)) {
          const newEndDate = new Date(new Date(targetProject.startDate).getTime() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
          updatedProject.targetEndDate = newEndDate;
        }
        break;
      case 'MISSING_VALUE':
        updatedProject.commercialValueAed = 500000;
        break;
      case 'UNKNOWN_ENGINEER':
        updatedProject.inCharge = 'Yahia';
        break;
      default:
        break;
    }

    updatedProject.updatedAt = new Date().toISOString();

    const updatedList = projects.map((p) => (p.id === updatedProject.id ? updatedProject : p));
    onUpdateProjects(updatedList, `Auto-fixed Data Quality Issue [${issue.issueType}] for project ${targetProject.projectNumber}`);

    setFixedIssueIds(new Set([...Array.from(fixedIssueIds), issue.id]));
    setFixNotification(`Fixed [${issue.issueType}] on project ${targetProject.projectNumber}`);
    setTimeout(() => setFixNotification(null), 4000);
  };

  const handleFixAllErrors = () => {
    if (!onUpdateProjects) return;

    let modifiedProjects = [...projects];
    const newFixed = new Set(fixedIssueIds);

    issues.forEach((issue) => {
      const idx = modifiedProjects.findIndex((p) => p.id === issue.projectId);
      if (idx === -1) return;

      let p = { ...modifiedProjects[idx] };
      if (issue.issueType === 'MISSING_OWNER') {
        p.inCharge = currentUser.name.split(' ')[0] || 'Yahia';
        p.ownerName = currentUser.name;
        p.ownerEmail = currentUser.email;
      } else if (issue.issueType === 'INVALID_PROGRESS') {
        p.overallProgress = Math.max(0, Math.min(100, p.overallProgress || 0));
      } else if (issue.issueType === 'INCONSISTENT_STATUS') {
        if (p.overallProgress === 100) p.status = 'COMPLETED';
        else if (p.status === 'COMPLETED') p.overallProgress = 100;
      } else if (issue.issueType === 'MISSING_NEXT_ACTION') {
        p.nextActionToClose = 'Review commissioning & submittal status';
      } else if (issue.issueType === 'MISSING_VALUE') {
        if (!p.commercialValueAed || p.commercialValueAed <= 0) p.commercialValueAed = 500000;
      } else if (issue.issueType === 'UNKNOWN_ENGINEER') {
        p.inCharge = 'Yahia';
      }
      p.updatedAt = new Date().toISOString();
      modifiedProjects[idx] = p;
      newFixed.add(issue.id);
    });

    onUpdateProjects(modifiedProjects, `Bulk Auto-fixed ${issues.length} Data Quality Issues`);
    setFixedIssueIds(newFixed);
    setFixNotification(`Successfully resolved ${issues.length} data quality issues!`);
    setTimeout(() => setFixNotification(null), 4000);
  };

  const handleExportCsv = () => {
    const headers = ['Project Number', 'Project Name', 'Field', 'Issue Type', 'Severity', 'Current Value', 'Description', 'Suggested Fix'];
    const rows = issues.map((i) => [
      `"${i.projectNumber}"`,
      `"${i.projectName.replace(/"/g, '""')}"`,
      `"${i.field}"`,
      `"${i.issueType}"`,
      `"${i.severity}"`,
      `"${String(i.currentValue).replace(/"/g, '""')}"`,
      `"${i.description.replace(/"/g, '""')}"`,
      `"${i.suggestedFix.replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Daikin_Data_Quality_Audit_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-4xl w-full p-6 shadow-2xl space-y-5 my-6 text-slate-100">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-2 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-xl">
                <ShieldAlert className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-100">
                  Project Data Quality & Excel Consistency Checker
                </h2>
                <p className="text-xs text-slate-400">
                  Automated scan of all projects across ERP & Excel import attributes
                </p>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notification Toast */}
        {fixNotification && (
          <div className="p-3 bg-emerald-950/80 border border-emerald-500/40 rounded-xl flex items-center justify-between text-emerald-200 text-xs animate-fade-in shadow-lg">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{fixNotification}</span>
            </div>
            <button
              onClick={() => setFixNotification(null)}
              className="text-emerald-400 hover:text-emerald-200 text-[11px] font-bold"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Summary Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Total Issues Found
              </span>
              <span className="text-xl font-bold font-mono text-slate-100 mt-0.5 block">
                {issues.length} Issues
              </span>
            </div>
            <div className="p-2.5 bg-slate-900 rounded-xl text-slate-400">
              <Layers className="w-5 h-5" />
            </div>
          </div>

          <div className="p-3.5 bg-rose-950/20 border border-rose-500/30 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-rose-300 uppercase tracking-wider block">
                Critical Errors
              </span>
              <span className="text-xl font-bold font-mono text-rose-400 mt-0.5 block">
                {errorCount}
              </span>
            </div>
            <div className="p-2.5 bg-rose-500/10 rounded-xl text-rose-400">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>

          <div className="p-3.5 bg-amber-950/20 border border-amber-500/30 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider block">
                Warnings / Inconsistencies
              </span>
              <span className="text-xl font-bold font-mono text-amber-400 mt-0.5 block">
                {warningCount}
              </span>
            </div>
            <div className="p-2.5 bg-amber-500/10 rounded-xl text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-1">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by project, SO number or field..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>

          {/* Issue Type Filter */}
          <div className="flex items-center space-x-2">
            <select
              value={selectedIssueType}
              onChange={(e) => setSelectedIssueType(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
            >
              <option value="ALL">All Issue Types</option>
              <option value="MISSING_OWNER">Missing Owner</option>
              <option value="DUPLICATE_SOR">Duplicate SOR</option>
              <option value="INVALID_PROGRESS">Invalid Progress</option>
              <option value="INCONSISTENT_STATUS">Inconsistent Status</option>
              <option value="UNKNOWN_ENGINEER">Unknown Engineer</option>
              <option value="IMPOSSIBLE_DATES">Impossible Dates</option>
              <option value="MISSING_VALUE">Missing Project Value</option>
              <option value="MISSING_NEXT_ACTION">Missing Next Action</option>
            </select>

            <button
              onClick={handleExportCsv}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition-colors flex items-center space-x-1.5 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            {issues.length > 0 && (
              <button
                onClick={handleFixAllErrors}
                className="px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl shadow transition-all flex items-center space-x-1.5 shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>⚡ Auto-Fix All Safe Issues</span>
              </button>
            )}
          </div>
        </div>

        {/* Issue List Table */}
        <div className="border border-slate-800 rounded-xl overflow-hidden max-h-96 overflow-y-auto">
          {filteredIssues.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
              <p className="text-xs font-bold text-slate-200">
                {issues.length === 0 ? 'All Project Data is 100% Clean & Consistent!' : 'No matching issues found for current filter.'}
              </p>
              <p className="text-[11px] text-slate-500">
                No missing owners, duplicate SORs, impossible dates, or progress mismatches detected.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950 border-b border-slate-800 text-[10px] uppercase font-bold text-slate-400">
                  <th className="p-3">Severity</th>
                  <th className="p-3">Project</th>
                  <th className="p-3">Issue Category</th>
                  <th className="p-3">Description & Current Value</th>
                  <th className="p-3">Suggested Fix</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-sans">
                {filteredIssues.map((issue) => (
                  <tr key={issue.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="p-3 align-top">
                      {issue.severity === 'ERROR' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                          Error
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          Warning
                        </span>
                      )}
                    </td>
                    <td className="p-3 align-top">
                      {onSelectProject ? (
                        <button
                          type="button"
                          onClick={() => {
                            const p = projects.find((proj) => proj.id === issue.projectId);
                            if (p) {
                              onClose();
                              onSelectProject(p);
                            }
                          }}
                          className="text-left group hover:opacity-80 transition-opacity"
                          title="Click to open this project"
                        >
                          <span className="font-mono font-bold text-sky-400 group-hover:underline block flex items-center space-x-1">
                            <span>{issue.projectNumber}</span>
                            <ArrowRight className="w-3 h-3 text-sky-400 inline" />
                          </span>
                          <span className="text-[11px] text-slate-300 line-clamp-1">{issue.projectName}</span>
                        </button>
                      ) : (
                        <div>
                          <span className="font-mono font-bold text-sky-400 block">{issue.projectNumber}</span>
                          <span className="text-[11px] text-slate-300 line-clamp-1">{issue.projectName}</span>
                        </div>
                      )}
                    </td>
                    <td className="p-3 align-top">
                      <span className="font-mono text-[11px] text-purple-300 bg-purple-950/60 px-1.5 py-0.5 rounded border border-purple-500/20">
                        {issue.issueType}
                      </span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">Field: {issue.field}</span>
                    </td>
                    <td className="p-3 align-top max-w-xs">
                      <p className="text-slate-200 text-xs">{issue.description}</p>
                      <p className="text-[10px] font-mono text-slate-400 mt-0.5">
                        Current: <strong className="text-amber-300">{String(issue.currentValue)}</strong>
                      </p>
                    </td>
                    <td className="p-3 align-top text-emerald-300 text-[11px]">
                      {issue.suggestedFix}
                    </td>
                    <td className="p-3 align-top text-right">
                      <div className="flex items-center justify-end space-x-1.5">
                        {onSelectProject && (
                          <button
                            type="button"
                            onClick={() => {
                              const p = projects.find((proj) => proj.id === issue.projectId);
                              if (p) {
                                onClose();
                                onSelectProject(p);
                              }
                            }}
                            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[10px] rounded-lg transition-colors"
                            title="Open project details"
                          >
                            Open
                          </button>
                        )}
                        <button
                          onClick={() => handleQuickFix(issue)}
                          className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] rounded-lg transition-colors shadow flex items-center space-x-1"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>Fix</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs text-slate-400">
          <span>Daikin Project Data Governance Engine (ISO 9001 Compliant)</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
