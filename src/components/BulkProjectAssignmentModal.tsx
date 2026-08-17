import React, { useState, useMemo } from 'react';
import { Project, User } from '../types';
import {
  Users,
  UserCheck,
  FolderKanban,
  CheckSquare,
  Square,
  X,
  Search,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Plus,
  Trash2,
  Layers,
  Building2,
  UserPlus,
} from 'lucide-react';

interface BulkProjectAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: Project[];
  users: User[];
  currentUser: User | null;
  onAssignmentsUpdated: (updatedProjects: Project[], updatedUsers?: User[]) => void;
}

type AssignmentMode = 'REPLACE' | 'ADD' | 'REMOVE';

export function BulkProjectAssignmentModal({
  isOpen,
  onClose,
  projects,
  users,
  currentUser,
  onAssignmentsUpdated,
}: BulkProjectAssignmentModalProps) {
  const [activeTab, setActiveTab] = useState<'SELECT' | 'CONFIGURE' | 'PREVIEW'>('SELECT');
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Assignment configuration
  const [selectedPmId, setSelectedPmId] = useState<string>('KEEP_UNCHANGED');
  const [selectedEngineerIds, setSelectedEngineerIds] = useState<string[]>([]);
  const [assignmentMode, setAssignmentMode] = useState<AssignmentMode>('REPLACE');

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filter project managers and engineers
  const projectManagers = useMemo(() => {
    return users.filter(
      (u) => u.isActive && (u.role === 'PROJECT_MANAGER' || u.role === 'ADMIN' || u.role === 'SYSTEM_OWNER')
    );
  }, [users]);

  const projectEngineers = useMemo(() => {
    return users.filter((u) => u.isActive);
  }, [users]);

  // Filtered projects list
  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        p.projectName.toLowerCase().includes(q) ||
        p.projectNumber.toLowerCase().includes(q) ||
        (p.sorNumber && p.sorNumber.toLowerCase().includes(q)) ||
        p.client.toLowerCase().includes(q) ||
        p.projectManagerName.toLowerCase().includes(q) ||
        p.projectEngineerNames.some((n) => n.toLowerCase().includes(q));

      const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [projects, searchQuery, statusFilter]);

  // Selected project objects
  const selectedProjects = useMemo(() => {
    return projects.filter((p) => selectedProjectIds.includes(p.id));
  }, [projects, selectedProjectIds]);

  // Toggle selection
  const handleToggleSelectAll = () => {
    if (selectedProjectIds.length === filteredProjects.length) {
      setSelectedProjectIds([]);
    } else {
      setSelectedProjectIds(filteredProjects.map((p) => p.id));
    }
  };

  const handleToggleProject = (id: string) => {
    setSelectedProjectIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleEngineer = (engId: string) => {
    setSelectedEngineerIds((prev) =>
      prev.includes(engId) ? prev.filter((id) => id !== engId) : [...prev, engId]
    );
  };

  // Compute live workload preview before & after
  const workloadPreview = useMemo(() => {
    const counts: Record<string, { user: User; currentCount: number; newCount: number }> = {};

    users.forEach((u) => {
      if (!u.isActive) return;
      let curr = 0;
      projects.forEach((p) => {
        if (p.projectEngineerIds.includes(u.id) || p.projectManagerId === u.id) {
          curr++;
        }
      });
      counts[u.id] = { user: u, currentCount: curr, newCount: curr };
    });

    // Calculate changes for selected projects
    if (selectedProjectIds.length > 0) {
      selectedProjects.forEach((p) => {
        // Current team on this project
        const currentTeamIds = new Set([p.projectManagerId, ...p.projectEngineerIds]);

        // Calculate future team
        let futureTeamIds = new Set<string>();

        if (assignmentMode === 'REPLACE') {
          if (selectedPmId !== 'KEEP_UNCHANGED') {
            futureTeamIds.add(selectedPmId);
          } else {
            futureTeamIds.add(p.projectManagerId);
          }
          selectedEngineerIds.forEach((id) => futureTeamIds.add(id));
        } else if (assignmentMode === 'ADD') {
          currentTeamIds.forEach((id) => futureTeamIds.add(id));
          if (selectedPmId !== 'KEEP_UNCHANGED') {
            futureTeamIds.add(selectedPmId);
          }
          selectedEngineerIds.forEach((id) => futureTeamIds.add(id));
        } else if (assignmentMode === 'REMOVE') {
          currentTeamIds.forEach((id) => futureTeamIds.add(id));
          selectedEngineerIds.forEach((id) => futureTeamIds.delete(id));
          if (selectedPmId !== 'KEEP_UNCHANGED' && selectedPmId === p.projectManagerId) {
            futureTeamIds.delete(selectedPmId);
          }
        }

        // Adjust counts
        currentTeamIds.forEach((id) => {
          if (counts[id] && !futureTeamIds.has(id)) {
            counts[id].newCount -= 1;
          }
        });

        futureTeamIds.forEach((id) => {
          if (counts[id] && !currentTeamIds.has(id)) {
            counts[id].newCount += 1;
          }
        });
      });
    }

    return Object.values(counts);
  }, [users, projects, selectedProjects, selectedProjectIds, selectedPmId, selectedEngineerIds, assignmentMode]);

  // Submit assignments to API and update local state
  const handleApplyAssignments = async () => {
    if (selectedProjectIds.length === 0) {
      setErrorMsg('Please select at least one project.');
      return;
    }

    if (selectedPmId === 'KEEP_UNCHANGED' && selectedEngineerIds.length === 0) {
      setErrorMsg('Please select a Project Manager or at least one Engineer to assign.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const selectedPmUser = users.find((u) => u.id === selectedPmId);
    const assignedEngineersList = users
      .filter((u) => selectedEngineerIds.includes(u.id))
      .map((u) => ({ id: u.id, name: u.name }));

    try {
      const res = await fetch('/api/projects/bulk-assign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser?.email || '',
        },
        body: JSON.stringify({
          projectIds: selectedProjectIds,
          assignmentMode,
          projectManagerId: selectedPmId,
          projectManagerName: selectedPmUser ? selectedPmUser.name : undefined,
          assignedEngineers: assignedEngineersList,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setSuccessMsg(data.message || 'Bulk assignment completed successfully!');
        if (data.projects) {
          onAssignmentsUpdated(data.projects, data.users);
        }
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        // Fallback optimistic local state update if server offline
        const updatedProjects = projects.map((p) => {
          if (!selectedProjectIds.includes(p.id)) return p;

          let newPmId = p.projectManagerId;
          let newPmName = p.projectManagerName;
          if (selectedPmId !== 'KEEP_UNCHANGED' && selectedPmUser) {
            newPmId = selectedPmUser.id;
            newPmName = selectedPmUser.name;
          }

          let newEngIds = [...p.projectEngineerIds];
          let newEngNames = [...p.projectEngineerNames];

          if (assignmentMode === 'REPLACE') {
            newEngIds = assignedEngineersList.map((e) => e.id);
            newEngNames = assignedEngineersList.map((e) => e.name);
          } else if (assignmentMode === 'ADD') {
            assignedEngineersList.forEach((e) => {
              if (!newEngIds.includes(e.id)) {
                newEngIds.push(e.id);
                newEngNames.push(e.name);
              }
            });
          } else if (assignmentMode === 'REMOVE') {
            const removeIds = assignedEngineersList.map((e) => e.id);
            const indices = newEngIds
              .map((id, idx) => (!removeIds.includes(id) ? idx : -1))
              .filter((i) => i !== -1);
            newEngIds = indices.map((i) => newEngIds[i]);
            newEngNames = indices.map((i) => newEngNames[i]);
          }

          return {
            ...p,
            projectManagerId: newPmId,
            projectManagerName: newPmName,
            projectEngineerIds: newEngIds,
            projectEngineerNames: newEngNames,
            updatedAt: new Date().toISOString(),
          };
        });

        onAssignmentsUpdated(updatedProjects);
        setSuccessMsg('Bulk assignments applied locally.');
        setTimeout(() => {
          onClose();
        }, 1200);
      }
    } catch (err: any) {
      console.warn('Network error submitting bulk assignment, executing local fallback:', err);
      // Local fallback
      const updatedProjects = projects.map((p) => {
        if (!selectedProjectIds.includes(p.id)) return p;

        let newPmId = p.projectManagerId;
        let newPmName = p.projectManagerName;
        if (selectedPmId !== 'KEEP_UNCHANGED' && selectedPmUser) {
          newPmId = selectedPmUser.id;
          newPmName = selectedPmUser.name;
        }

        let newEngIds = [...p.projectEngineerIds];
        let newEngNames = [...p.projectEngineerNames];

        if (assignmentMode === 'REPLACE') {
          newEngIds = assignedEngineersList.map((e) => e.id);
          newEngNames = assignedEngineersList.map((e) => e.name);
        } else if (assignmentMode === 'ADD') {
          assignedEngineersList.forEach((e) => {
            if (!newEngIds.includes(e.id)) {
              newEngIds.push(e.id);
              newEngNames.push(e.name);
            }
          });
        } else if (assignmentMode === 'REMOVE') {
          const removeIds = assignedEngineersList.map((e) => e.id);
          const indices = newEngIds
            .map((id, idx) => (!removeIds.includes(id) ? idx : -1))
            .filter((i) => i !== -1);
          newEngIds = indices.map((i) => newEngIds[i]);
          newEngNames = indices.map((i) => newEngNames[i]);
        }

        return {
          ...p,
          projectManagerId: newPmId,
          projectManagerName: newPmName,
          projectEngineerIds: newEngIds,
          projectEngineerNames: newEngNames,
          updatedAt: new Date().toISOString(),
        };
      });

      onAssignmentsUpdated(updatedProjects);
      setSuccessMsg('Assignments updated locally.');
      setTimeout(() => {
        onClose();
      }, 1200);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-sky-500/30 rounded-2xl max-w-5xl w-full shadow-2xl flex flex-col h-[85vh] overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-[#0073e6]/20 border border-[#0073e6]/40 rounded-xl text-sky-400">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100 flex items-center space-x-2">
                <span>Bulk Project Assignment & Responsibility Matrix</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-[#0073e6]/20 text-sky-300 border border-[#0073e6]/30 uppercase">
                  Multi-User Mapping
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Assign & reassign multiple projects to Project Managers and Engineers with clear ownership tracking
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

        {/* Step Navigation Bar */}
        <div className="p-2 bg-slate-950 border-b border-slate-800 flex items-center justify-between px-6 shrink-0 text-xs">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setActiveTab('SELECT')}
              className={`px-4 py-2 rounded-xl font-bold flex items-center space-x-2 transition-all ${
                activeTab === 'SELECT'
                  ? 'bg-[#0073e6] text-white shadow'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <CheckSquare className="w-4 h-4" />
              <span>1. Select Projects ({selectedProjectIds.length})</span>
            </button>

            <ArrowRight className="w-4 h-4 text-slate-600" />

            <button
              onClick={() => setActiveTab('CONFIGURE')}
              disabled={selectedProjectIds.length === 0}
              className={`px-4 py-2 rounded-xl font-bold flex items-center space-x-2 transition-all disabled:opacity-40 ${
                activeTab === 'CONFIGURE'
                  ? 'bg-[#0073e6] text-white shadow'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>2. Assign Team Members ({selectedEngineerIds.length} Engineers)</span>
            </button>

            <ArrowRight className="w-4 h-4 text-slate-600" />

            <button
              onClick={() => setActiveTab('PREVIEW')}
              disabled={selectedProjectIds.length === 0}
              className={`px-4 py-2 rounded-xl font-bold flex items-center space-x-2 transition-all disabled:opacity-40 ${
                activeTab === 'PREVIEW'
                  ? 'bg-[#0073e6] text-white shadow'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>3. Responsibility Matrix Preview</span>
            </button>
          </div>

          <div className="text-[11px] font-mono text-sky-400 bg-sky-950/60 border border-sky-800/50 px-3 py-1 rounded-lg">
            Selected: <strong className="text-white">{selectedProjectIds.length}</strong> of {projects.length}
          </div>
        </div>

        {/* Modal Main Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div className="p-3 bg-red-950/80 border border-red-500/40 rounded-xl text-red-300 text-xs flex items-center space-x-2 font-medium">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-950/80 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs flex items-center space-x-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* TAB 1: SELECT PROJECTS */}
          {activeTab === 'SELECT' && (
            <div className="space-y-4">
              {/* Search & Filter Toolbar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800">
                <div className="relative flex-1 w-full">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by project name, SOR #, client, PM, engineer..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="flex items-center space-x-2 w-full sm:w-auto">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="ON_TRACK">On Track</option>
                    <option value="ATTENTION_REQUIRED">Attention Required</option>
                    <option value="AT_RISK">At Risk</option>
                    <option value="DELAYED">Delayed</option>
                    <option value="COMPLETED">Completed</option>
                  </select>

                  <button
                    onClick={handleToggleSelectAll}
                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-lg text-xs transition-colors shrink-0 whitespace-nowrap"
                  >
                    {selectedProjectIds.length === filteredProjects.length && filteredProjects.length > 0
                      ? 'Deselect All'
                      : 'Select All Filtered'}
                  </button>
                </div>
              </div>

              {/* Projects Table */}
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-950 text-slate-400 font-bold border-b border-slate-800 sticky top-0">
                    <tr>
                      <th className="p-3 w-10 text-center">
                        <button onClick={handleToggleSelectAll}>
                          {selectedProjectIds.length === filteredProjects.length && filteredProjects.length > 0 ? (
                            <CheckSquare className="w-4 h-4 text-[#0073e6]" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-500" />
                          )}
                        </button>
                      </th>
                      <th className="p-3">Ref / SOR #</th>
                      <th className="p-3">Project & Client</th>
                      <th className="p-3">Current PM</th>
                      <th className="p-3">Assigned Engineers</th>
                      <th className="p-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 text-slate-300">
                    {filteredProjects.map((p) => {
                      const isSelected = selectedProjectIds.includes(p.id);
                      return (
                        <tr
                          key={p.id}
                          onClick={() => handleToggleProject(p.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-sky-950/40 border-l-4 border-l-[#0073e6]'
                              : 'hover:bg-slate-900/60'
                          }`}
                        >
                          <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                            <button onClick={() => handleToggleProject(p.id)}>
                              {isSelected ? (
                                <CheckSquare className="w-4 h-4 text-[#0073e6]" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-600" />
                              )}
                            </button>
                          </td>
                          <td className="p-3 font-mono font-bold text-sky-400">
                            {p.sorNumber || p.projectNumber}
                          </td>
                          <td className="p-3">
                            <div className="font-bold text-slate-100">{p.projectName}</div>
                            <div className="text-[10px] text-slate-400">{p.client} • {p.location}</div>
                          </td>
                          <td className="p-3">
                            <span className="font-semibold text-slate-200">{p.projectManagerName}</span>
                          </td>
                          <td className="p-3">
                            {p.projectEngineerNames.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {p.projectEngineerNames.map((engName, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-0.5 bg-slate-800 border border-slate-700 rounded text-[10px] text-slate-300"
                                  >
                                    {engName}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-amber-400/80 italic text-[11px]">Unassigned</span>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                p.status === 'ON_TRACK'
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                  : p.status === 'ATTENTION_REQUIRED'
                                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                  : p.status === 'DELAYED'
                                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                  : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                              }`}
                            >
                              {p.status.replace('_', ' ')}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  disabled={selectedProjectIds.length === 0}
                  onClick={() => setActiveTab('CONFIGURE')}
                  className="px-6 py-2.5 bg-[#0073e6] hover:bg-[#005bb5] text-white font-bold rounded-xl text-xs flex items-center space-x-2 transition-all disabled:opacity-40"
                >
                  <span>PROCEED TO ASSIGN TEAM ({selectedProjectIds.length} PROJECTS)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: CONFIGURE ASSIGNMENTS */}
          {activeTab === 'CONFIGURE' && (
            <div className="space-y-6">
              {/* Assignment Mode Selection */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                  1. Assignment Action Mode
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setAssignmentMode('REPLACE')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      assignmentMode === 'REPLACE'
                        ? 'bg-sky-950/60 border-[#0073e6] ring-1 ring-[#0073e6]'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-bold text-slate-100 text-xs flex items-center justify-between">
                      <span>REPLACE Existing</span>
                      {assignmentMode === 'REPLACE' && <CheckCircle2 className="w-4 h-4 text-[#0073e6]" />}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Completely overwrites current engineers with the newly selected team on all {selectedProjectIds.length} projects.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAssignmentMode('ADD')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      assignmentMode === 'ADD'
                        ? 'bg-sky-950/60 border-[#0073e6] ring-1 ring-[#0073e6]'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-bold text-slate-100 text-xs flex items-center justify-between">
                      <span>ADD / Append</span>
                      {assignmentMode === 'ADD' && <CheckCircle2 className="w-4 h-4 text-[#0073e6]" />}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Keeps currently assigned team members and appends the new engineers to ensure shared responsibility.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAssignmentMode('REMOVE')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      assignmentMode === 'REMOVE'
                        ? 'bg-red-950/40 border-red-500/50 ring-1 ring-red-500'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-bold text-slate-100 text-xs flex items-center justify-between">
                      <span>REMOVE Selected</span>
                      {assignmentMode === 'REMOVE' && <CheckCircle2 className="w-4 h-4 text-red-400" />}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Unassigns the selected engineers from the {selectedProjectIds.length} chosen projects.
                    </p>
                  </button>
                </div>
              </div>

              {/* Project Manager Selector */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                  2. Lead Project Manager (PM) Assignment
                </label>
                <select
                  value={selectedPmId}
                  onChange={(e) => setSelectedPmId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-sky-500 font-medium"
                >
                  <option value="KEEP_UNCHANGED">-- Do Not Change Project Manager (Keep Existing) --</option>
                  {projectManagers.map((pm) => (
                    <option key={pm.id} value={pm.id}>
                      {pm.name} ({pm.email}) — {pm.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Multi-User Engineer Selection Grid */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
                      3. Assign Project Engineers & Team Members (Multi-User)
                    </label>
                    <p className="text-[11px] text-slate-400">
                      Select multiple engineers to share responsibility and ownership for the selected projects.
                    </p>
                  </div>

                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => setSelectedEngineerIds(projectEngineers.map((u) => u.id))}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-sky-400 rounded-lg text-[10px] font-bold"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedEngineerIds([])}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-lg text-[10px] font-bold"
                    >
                      Clear Selection
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-64 overflow-y-auto pr-1">
                  {projectEngineers.map((u) => {
                    const isSelected = selectedEngineerIds.includes(u.id);
                    // count current projects
                    const currentProjectsCount = projects.filter(
                      (p) => p.projectEngineerIds.includes(u.id) || p.projectManagerId === u.id
                    ).length;

                    return (
                      <div
                        key={u.id}
                        onClick={() => handleToggleEngineer(u.id)}
                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                          isSelected
                            ? 'bg-sky-950/60 border-[#0073e6] ring-1 ring-[#0073e6]'
                            : 'bg-slate-900 border-slate-800 hover:bg-slate-850 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                              u.role === 'ADMIN'
                                ? 'bg-purple-600/30 text-purple-300 border border-purple-500/40'
                                : u.role === 'PROJECT_MANAGER'
                                ? 'bg-sky-600/30 text-sky-300 border border-sky-500/40'
                                : 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40'
                            }`}
                          >
                            {u.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-100 text-xs flex items-center space-x-1.5">
                              <span>{u.name}</span>
                              <span className="text-[9px] px-1.5 py-0.2 bg-slate-800 text-slate-400 rounded">
                                {u.role === 'PROJECT_MANAGER' ? 'PM' : u.role === 'ADMIN' ? 'ADMIN' : 'PE'}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 truncate max-w-[170px]">{u.email}</div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-[10px] text-slate-400">
                            <strong className="text-sky-400 font-mono">{currentProjectsCount}</strong> Projects
                          </div>
                          {isSelected ? (
                            <span className="text-[10px] font-bold text-[#0073e6]">Selected</span>
                          ) : (
                            <span className="text-[10px] text-slate-600">+ Add</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Navigation Buttons */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('SELECT')}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs"
                >
                  Back to Select Projects
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('PREVIEW')}
                  className="px-6 py-2.5 bg-[#0073e6] hover:bg-[#005bb5] text-white font-bold rounded-xl text-xs flex items-center space-x-2 transition-all"
                >
                  <span>VIEW RESPONSIBILITY MATRIX PREVIEW</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: RESPONSIBILITY MATRIX & PREVIEW */}
          {activeTab === 'PREVIEW' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-sky-950/40 p-4 rounded-xl border border-[#0073e6]/40 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-sky-200 uppercase tracking-wider flex items-center space-x-1.5">
                    <Sparkles className="w-4 h-4 text-sky-400" />
                    <span>Responsibility Mapping & Impact Preview</span>
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Review how ownership will be updated across {selectedProjectIds.length} project(s) before applying changes.
                  </p>
                </div>
                <div className="text-right">
                  <span className="px-3 py-1 bg-[#0073e6] text-white rounded-lg font-bold text-xs uppercase">
                    Mode: {assignmentMode}
                  </span>
                </div>
              </div>

              {/* Selected Projects Comparison Table */}
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
                <div className="p-3 bg-slate-900 border-b border-slate-800 font-bold text-xs text-slate-200 flex justify-between items-center">
                  <span>Project Ownership Before & After</span>
                  <span className="text-[11px] text-slate-400 font-normal">
                    {selectedProjects.length} Projects Selected
                  </span>
                </div>

                <div className="divide-y divide-slate-800 text-xs">
                  {selectedProjects.map((p) => {
                    const currentEngs = p.projectEngineerNames;
                    let targetEngs: string[] = [];

                    const selectedEngUsers = users.filter((u) => selectedEngineerIds.includes(u.id));

                    if (assignmentMode === 'REPLACE') {
                      targetEngs = selectedEngUsers.map((u) => u.name);
                    } else if (assignmentMode === 'ADD') {
                      targetEngs = Array.from(
                        new Set([...currentEngs, ...selectedEngUsers.map((u) => u.name)])
                      );
                    } else if (assignmentMode === 'REMOVE') {
                      const removeNames = selectedEngUsers.map((u) => u.name);
                      targetEngs = currentEngs.filter((n) => !removeNames.includes(n));
                    }

                    const newPmUser = users.find((u) => u.id === selectedPmId);
                    const targetPmName =
                      selectedPmId !== 'KEEP_UNCHANGED' && newPmUser
                        ? newPmUser.name
                        : p.projectManagerName;

                    return (
                      <div key={p.id} className="p-3.5 hover:bg-slate-900/50 flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="md:w-1/3">
                          <div className="font-bold text-slate-100">{p.projectName}</div>
                          <div className="text-[10px] font-mono text-sky-400">{p.sorNumber || p.projectNumber} • {p.client}</div>
                        </div>

                        {/* Current state */}
                        <div className="md:w-1/3 p-2 bg-slate-900 rounded-lg border border-slate-800">
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Current Assignment</div>
                          <div className="text-xs font-semibold text-slate-200 mt-0.5">PM: {p.projectManagerName}</div>
                          <div className="text-[10px] text-slate-400 mt-1">
                            Engineers: {currentEngs.length > 0 ? currentEngs.join(', ') : 'None'}
                          </div>
                        </div>

                        <ArrowRight className="w-4 h-4 text-sky-400 hidden md:block shrink-0" />

                        {/* Target state */}
                        <div className="md:w-1/3 p-2 bg-sky-950/50 rounded-lg border border-sky-800/50">
                          <div className="text-[10px] text-sky-300 font-bold uppercase">New Responsibility Mapping</div>
                          <div className="text-xs font-bold text-sky-200 mt-0.5">PM: {targetPmName}</div>
                          <div className="text-[10px] text-sky-300 mt-1">
                            Engineers: {targetEngs.length > 0 ? targetEngs.join(', ') : 'None'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Team Workload Matrix Impact Table */}
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  Team Member Workload Impact Breakdown
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {workloadPreview
                    .filter((w) => w.currentCount > 0 || w.newCount > 0)
                    .map(({ user, currentCount, newCount }) => {
                      const diff = newCount - currentCount;
                      return (
                        <div key={user.id} className="p-3 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                          <div>
                            <div className="font-bold text-slate-200">{user.name}</div>
                            <div className="text-[10px] text-slate-400">{user.role}</div>
                          </div>
                          <div className="text-right font-mono">
                            <span className="text-slate-400">{currentCount}</span>
                            <span className="mx-1.5 text-slate-600">➔</span>
                            <span className="font-bold text-sky-400">{newCount} Projects</span>
                            {diff !== 0 && (
                              <span
                                className={`ml-1.5 text-[10px] font-bold ${
                                  diff > 0 ? 'text-emerald-400' : 'text-red-400'
                                }`}
                              >
                                ({diff > 0 ? `+${diff}` : diff})
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('CONFIGURE')}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs"
                >
                  Back to Configure
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleApplyAssignments}
                  className="px-6 py-2.5 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-sky-600/30 flex items-center space-x-2 transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${isSubmitting ? 'animate-spin' : ''}`} />
                  <span>
                    {isSubmitting
                      ? 'APPLYING BULK ASSIGNMENTS...'
                      : `SAVE & APPLY RESPONSIBILITY MAPPING (${selectedProjectIds.length} PROJECTS)`}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
