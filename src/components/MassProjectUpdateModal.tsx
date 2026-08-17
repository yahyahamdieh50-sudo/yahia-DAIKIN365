import React, { useState, useEffect } from 'react';
import { Project, ProjectStatus } from '../types';
import {
  Table,
  Save,
  X,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  SlidersHorizontal,
  RefreshCw,
} from 'lucide-react';

interface MassProjectUpdateModalProps {
  isOpen: boolean;
  projects: Project[];
  onClose: () => void;
  onSaveAll: (updatedProjects: Project[]) => void;
}

export function MassProjectUpdateModal({
  isOpen,
  projects,
  onClose,
  onSaveAll,
}: MassProjectUpdateModalProps) {
  const [editedProjects, setEditedProjects] = useState<Project[]>(() => {
    try {
      return JSON.parse(JSON.stringify(projects || []));
    } catch {
      return [];
    }
  });
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (isOpen) {
      try {
        setEditedProjects(JSON.parse(JSON.stringify(projects || [])));
      } catch {
        setEditedProjects(projects || []);
      }
    }
  }, [isOpen, projects]);

  const handleFieldChange = (projectId: string, field: keyof Project, value: any) => {
    setEditedProjects((prev) =>
      prev.map((p) => {
        if (p.id === projectId) {
          return {
            ...p,
            [field]: value,
            updatedAt: new Date().toISOString(),
          };
        }
        return p;
      })
    );
  };

  const filtered = editedProjects.filter((p) => {
    const q = searchQuery.toLowerCase();
    return (
      p.projectName.toLowerCase().includes(q) ||
      p.projectNumber.toLowerCase().includes(q) ||
      (p.sorNumber && p.sorNumber.toLowerCase().includes(q)) ||
      p.client.toLowerCase().includes(q)
    );
  });

  const handleSave = () => {
    onSaveAll(editedProjects);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-6xl shadow-2xl overflow-hidden flex flex-col h-[85vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
              <Table className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100 flex items-center space-x-2">
                <span>Excel-Style Mass Project Table Edit Mode</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Bulk Quick Edit
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Directly edit progress, status, blocker, target date, and next actions across multiple projects
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Bulk Filter Controls */}
        <div className="p-4 bg-slate-950/50 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by project name, SOR, client..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="text-xs text-slate-400 font-medium">
            Editing <span className="text-sky-400 font-bold font-mono">{filtered.length}</span> of {projects.length} Projects
          </div>
        </div>

        {/* Editable Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-950 border-b border-slate-800 text-slate-400 font-bold sticky top-0 z-10">
              <tr>
                <th className="p-3 border-r border-slate-800/60 w-32">SOR / Ref #</th>
                <th className="p-3 border-r border-slate-800/60 w-64">Project Name & Client</th>
                <th className="p-3 border-r border-slate-800/60 w-28">Progress %</th>
                <th className="p-3 border-r border-slate-800/60 w-36">Status</th>
                <th className="p-3 border-r border-slate-800/60 w-36">Blocker Category</th>
                <th className="p-3 border-r border-slate-800/60 w-36">Target Completion</th>
                <th className="p-3 min-w-[200px]">Next Action / Site Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-950/40">
                  <td className="p-2 border-r border-slate-800/60 font-mono font-bold text-sky-400">
                    {p.sorNumber || p.projectNumber}
                  </td>
                  <td className="p-2 border-r border-slate-800/60">
                    <div className="font-bold text-slate-100 truncate max-w-[240px]">{p.projectName}</div>
                    <div className="text-[10px] text-slate-400 truncate max-w-[240px]">{p.client}</div>
                  </td>

                  {/* Progress % Input */}
                  <td className="p-2 border-r border-slate-800/60">
                    <div className="flex items-center space-x-1.5">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={p.overallProgress}
                        onChange={(e) => handleFieldChange(p.id, 'overallProgress', Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)))}
                        className="w-16 bg-slate-950 border border-slate-700 rounded p-1 text-xs font-mono font-bold text-emerald-400 text-center focus:outline-none focus:border-sky-500"
                      />
                      <span className="text-[10px] text-slate-400">%</span>
                    </div>
                  </td>

                  {/* Status Dropdown */}
                  <td className="p-2 border-r border-slate-800/60">
                    <select
                      value={p.status}
                      onChange={(e) => handleFieldChange(p.id, 'status', e.target.value as ProjectStatus)}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-1 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    >
                      <option value="ON_TRACK">ON TRACK</option>
                      <option value="ATTENTION_REQUIRED font-bold">ATTENTION</option>
                      <option value="AT_RISK">AT RISK</option>
                      <option value="DELAYED">DELAYED</option>
                      <option value="COMPLETED">COMPLETED</option>
                    </select>
                  </td>

                  {/* Blocker Category */}
                  <td className="p-2 border-r border-slate-800/60">
                    <select
                      value={p.blockerCategory || 'None'}
                      onChange={(e) => handleFieldChange(p.id, 'blockerCategory', e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-1 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    >
                      <option value="None">None</option>
                      <option value="CLIENT">CLIENT</option>
                      <option value="CONSULTANT">CONSULTANT</option>
                      <option value="DAIKIN">DAIKIN</option>
                      <option value="SUBCONTRACTOR">SUBCONTRACTOR</option>
                      <option value="MATERIAL">MATERIAL</option>
                    </select>
                  </td>

                  {/* Planned Completion Date */}
                  <td className="p-2 border-r border-slate-800/60">
                    <input
                      type="date"
                      value={p.plannedCompletionDate}
                      onChange={(e) => handleFieldChange(p.id, 'plannedCompletionDate', e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded p-1 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-500"
                    />
                  </td>

                  {/* Next Action */}
                  <td className="p-2">
                    <input
                      type="text"
                      value={p.nextActionToClose || ''}
                      onChange={(e) => handleFieldChange(p.id, 'nextActionToClose', e.target.value)}
                      placeholder="Add next action or site remark..."
                      className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-emerald-600/20 flex items-center space-x-2 transition-all"
          >
            <Save className="w-4 h-4" />
            <span>SAVE ALL {editedProjects.length} PROJECT CHANGES</span>
          </button>
        </div>
      </div>
    </div>
  );
}
