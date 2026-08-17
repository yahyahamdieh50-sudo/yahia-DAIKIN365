import React, { useState } from 'react';
import { Project, User, RaidItem, RaidCategory, RaidSeverity, RaidStatus } from '../types';
import { generateRiskCommercialPdf } from '../utils/pdfGenerator';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Plus,
  Search,
  Filter,
  ArrowUpRight,
  TrendingUp,
  FileSpreadsheet,
  FileDown,
  AlertOctagon,
  Calendar,
  User as UserIcon,
  Tag,
  Zap,
  HelpCircle,
  ChevronRight,
  Check,
  X,
} from 'lucide-react';

interface RaidRegisterControlViewProps {
  project: Project;
  currentUser: User;
  onUpdateProject: (updated: Project) => void;
}

export const RaidRegisterControlView: React.FC<RaidRegisterControlViewProps> = ({
  project,
  currentUser,
  onUpdateProject,
}) => {
  const raidItems: RaidItem[] = project.raidItems || [];

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [selectedItem, setSelectedItem] = useState<RaidItem | null>(null);

  // New Item Form State
  const [newItemCategory, setNewItemCategory] = useState<RaidCategory>('RISK');
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemDescription, setNewItemDescription] = useState('');
  const [newItemImpact, setNewItemImpact] = useState<RaidSeverity>('HIGH');
  const [newItemProbability, setNewItemProbability] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');
  const [newItemOwner, setNewItemOwner] = useState(currentUser.name);
  const [newItemDueDate, setNewItemDueDate] = useState(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [newItemMitigation, setNewItemMitigation] = useState('');
  const [newItemEscalation, setNewItemEscalation] = useState('');
  const [newItemCostImpact, setNewItemCostImpact] = useState<number>(0);
  const [newItemScheduleImpact, setNewItemScheduleImpact] = useState<number>(0);
  const [newItemEquipmentTag, setNewItemEquipmentTag] = useState('');

  // Metrics
  const totalRisks = raidItems.filter(i => i.category === 'RISK').length;
  const totalActions = raidItems.filter(i => i.category === 'ACTION').length;
  const totalIssues = raidItems.filter(i => i.category === 'ISSUE').length;
  const totalDecisions = raidItems.filter(i => i.category === 'DECISION').length;
  const criticalCount = raidItems.filter(i => i.severity === 'CRITICAL' && i.status !== 'CLOSED' && i.status !== 'RESOLVED').length;
  const openCount = raidItems.filter(i => i.status === 'OPEN' || i.status === 'IN_PROGRESS' || i.status === 'ESCALATED').length;

  const filteredItems = raidItems.filter(item => {
    if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
    if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
    if (severityFilter !== 'ALL' && item.severity !== severityFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.owner.toLowerCase().includes(q) ||
        (item.referenceNo && item.referenceNo.toLowerCase().includes(q)) ||
        (item.mitigation && item.mitigation.toLowerCase().includes(q)) ||
        (item.relatedEquipmentTag && item.relatedEquipmentTag.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemTitle.trim()) return;

    const prefix =
      newItemCategory === 'RISK' ? 'RSK' :
      newItemCategory === 'ACTION' ? 'ACT' :
      newItemCategory === 'ISSUE' ? 'ISS' : 'DEC';

    const newItem: RaidItem = {
      id: `raid-${Date.now()}`,
      referenceNo: `${prefix}-${project.projectNumber.toUpperCase().replace(/[^A-Z0-9]/g, '')}-${(raidItems.length + 1).toString().padStart(2, '0')}`,
      category: newItemCategory,
      title: newItemTitle.trim(),
      description: newItemDescription.trim(),
      impact: newItemImpact,
      probability: newItemCategory === 'RISK' ? newItemProbability : undefined,
      severity: newItemImpact,
      owner: newItemOwner.trim() || currentUser.name,
      dueDate: newItemDueDate,
      status: 'OPEN',
      mitigation: newItemMitigation.trim(),
      escalation: newItemEscalation.trim(),
      dateRaised: new Date().toISOString().split('T')[0],
      costImpactAed: newItemCostImpact || undefined,
      scheduleImpactDays: newItemScheduleImpact || undefined,
      relatedEquipmentTag: newItemEquipmentTag.trim() || undefined,
      source: 'Internal Daikin Project Control',
    };

    const updated = {
      ...project,
      raidItems: [newItem, ...raidItems],
      updatedAt: new Date().toISOString(),
    };

    onUpdateProject(updated);
    setIsAddModalOpen(false);
    resetForm();
  };

  const handleStatusChange = (itemId: string, newStatus: RaidStatus) => {
    const updatedItems = raidItems.map(item => {
      if (item.id === itemId) {
        return {
          ...item,
          status: newStatus,
          resolvedDate: newStatus === 'RESOLVED' || newStatus === 'CLOSED' ? new Date().toISOString().split('T')[0] : item.resolvedDate,
        };
      }
      return item;
    });

    onUpdateProject({
      ...project,
      raidItems: updatedItems,
      updatedAt: new Date().toISOString(),
    });
  };

  const resetForm = () => {
    setNewItemTitle('');
    setNewItemDescription('');
    setNewItemMitigation('');
    setNewItemEscalation('');
    setNewItemCostImpact(0);
    setNewItemScheduleImpact(0);
    setNewItemEquipmentTag('');
  };

  const getCategoryBadge = (cat: RaidCategory) => {
    switch (cat) {
      case 'RISK':
        return <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">RISK</span>;
      case 'ACTION':
        return <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20">ACTION</span>;
      case 'ISSUE':
        return <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">ISSUE</span>;
      case 'DECISION':
        return <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20">DECISION</span>;
    }
  };

  const getSeverityBadge = (sev: RaidSeverity) => {
    switch (sev) {
      case 'CRITICAL':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-950 text-rose-300 border border-rose-800 animate-pulse">CRITICAL</span>;
      case 'HIGH':
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-orange-950 text-orange-300 border border-orange-800">HIGH</span>;
      case 'MEDIUM':
        return <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-amber-950 text-amber-300 border border-amber-800">MEDIUM</span>;
      case 'LOW':
        return <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-950 text-emerald-300 border border-emerald-800">LOW</span>;
    }
  };

  const getStatusBadge = (status: RaidStatus) => {
    switch (status) {
      case 'OPEN':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">Open</span>;
      case 'IN_PROGRESS':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">In Progress</span>;
      case 'RESOLVED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">Resolved</span>;
      case 'CLOSED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400 border border-slate-700">Closed</span>;
      case 'ESCALATED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-900/60 text-red-200 border border-red-700 animate-bounce">Escalated</span>;
    }
  };

  return (
    <div className="space-y-6" id="raid-register-container">
      {/* Header & Metrics Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
                <ShieldAlert className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  Project RAID Register
                  <span className="text-xs font-normal text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">
                    Risks • Actions • Issues • Decisions
                  </span>
                </h2>
                <p className="text-xs text-slate-400">
                  Comprehensive tracking for shutdown approvals, water quality, material ETA, commissioning blockers & client decisions.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => generateRiskCommercialPdf(project)}
              className="inline-flex items-center space-x-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium text-xs transition-all cursor-pointer"
              title="Export RAID & Commercial Risk PDF"
            >
              <FileDown className="w-4 h-4 text-sky-400" />
              <span>Export PDF</span>
            </button>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs transition-all shadow-md shadow-sky-600/20 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Log RAID Item</span>
            </button>
          </div>
        </div>

        {/* 4 Pillars Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 mt-5">
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
            <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block">Risks</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-slate-100">{totalRisks}</span>
              <span className="text-[10px] text-slate-500">Active</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
            <span className="text-[11px] font-bold text-sky-400 uppercase tracking-wider block">Actions</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-slate-100">{totalActions}</span>
              <span className="text-[10px] text-slate-500">Tracked</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
            <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wider block">Issues</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-slate-100">{totalIssues}</span>
              <span className="text-[10px] text-slate-500">Site Blockers</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
            <span className="text-[11px] font-bold text-purple-400 uppercase tracking-wider block">Decisions</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-slate-100">{totalDecisions}</span>
              <span className="text-[10px] text-slate-500">Ratified</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-rose-900/40 rounded-xl p-3">
            <span className="text-[11px] font-bold text-rose-300 uppercase tracking-wider block">Critical</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-rose-400">{criticalCount}</span>
              <span className="text-[10px] text-rose-500/80">Immediate</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Open Items</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-slate-200">{openCount}</span>
              <span className="text-[10px] text-slate-500">In Play</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Controls Bar */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center flex-wrap gap-2">
          {/* Category Tabs */}
          {(['ALL', 'RISK', 'ACTION', 'ISSUE', 'DECISION'] as const).map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {cat === 'ALL' ? 'All Items' : cat}
            </button>
          ))}

          <div className="h-4 w-px bg-slate-800 mx-1 hidden sm:block" />

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-sky-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
            <option value="ESCALATED">Escalated</option>
          </select>

          {/* Severity Filter */}
          <select
            value={severityFilter}
            onChange={e => setSeverityFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-sky-500"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>

        {/* Search */}
        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search RAID items..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg pl-8 pr-3 py-1.5 focus:outline-none focus:border-sky-500 placeholder:text-slate-600"
          />
        </div>
      </div>

      {/* RAID Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {filteredItems.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="w-10 h-10 text-emerald-400/60 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-300">No RAID Items Matching Current Filter</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              All project risks, site actions, critical issues, and technical decisions are recorded and tracked here.
            </p>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="mt-4 inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add First RAID Item</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">Ref / Pillar</th>
                  <th className="py-3 px-4">Item Details & Context</th>
                  <th className="py-3 px-3">Impact & Severity</th>
                  <th className="py-3 px-3">Owner & Due Date</th>
                  <th className="py-3 px-4">Mitigation / Escalation</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredItems.map(item => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-800/40 transition-colors group cursor-pointer"
                    onClick={() => setSelectedItem(item)}
                  >
                    {/* Ref & Category */}
                    <td className="py-3.5 px-4 align-top">
                      <div className="space-y-1.5">
                        <span className="font-mono text-[11px] font-bold text-slate-300 block">
                          {item.referenceNo || item.id}
                        </span>
                        {getCategoryBadge(item.category)}
                      </div>
                    </td>

                    {/* Title, Description & Tags */}
                    <td className="py-3.5 px-4 align-top max-w-sm">
                      <div className="space-y-1">
                        <div className="font-bold text-slate-100 group-hover:text-sky-300 transition-colors text-sm">
                          {item.title}
                        </div>
                        <p className="text-slate-400 text-xs leading-relaxed line-clamp-2">
                          {item.description}
                        </p>
                        {item.relatedEquipmentTag && (
                          <div className="flex items-center space-x-1 text-[11px] text-cyan-400 font-mono">
                            <Tag className="w-3 h-3" />
                            <span>{item.relatedEquipmentTag}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Impact & Severity */}
                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      <div className="space-y-1.5">
                        <div className="flex items-center space-x-1.5">
                          <span className="text-[10px] text-slate-500 uppercase">Sev:</span>
                          {getSeverityBadge(item.severity)}
                        </div>
                        {item.probability && (
                          <div className="text-[11px] text-slate-400">
                            Prob: <span className="font-semibold text-slate-200">{item.probability}</span>
                          </div>
                        )}
                        {item.scheduleImpactDays ? (
                          <div className="text-[11px] text-amber-400 font-semibold">
                            +{item.scheduleImpactDays}d delay
                          </div>
                        ) : null}
                      </div>
                    </td>

                    {/* Owner & Due */}
                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-1 text-slate-200 font-medium">
                          <UserIcon className="w-3 h-3 text-slate-400" />
                          <span>{item.owner}</span>
                        </div>
                        <div className="flex items-center space-x-1 text-[11px] text-slate-400">
                          <Calendar className="w-3 h-3 text-slate-500" />
                          <span>{item.dueDate}</span>
                        </div>
                      </div>
                    </td>

                    {/* Mitigation / Escalation */}
                    <td className="py-3.5 px-4 align-top max-w-xs">
                      <div className="space-y-1 text-xs">
                        {item.mitigation && (
                          <div>
                            <span className="text-[10px] font-bold text-emerald-400 uppercase">Mitigation: </span>
                            <span className="text-slate-300">{item.mitigation}</span>
                          </div>
                        )}
                        {item.escalation && (
                          <div className="mt-1">
                            <span className="text-[10px] font-bold text-rose-400 uppercase">Escalation: </span>
                            <span className="text-slate-400">{item.escalation}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-3 align-top text-center whitespace-nowrap">
                      {getStatusBadge(item.status)}
                    </td>

                    {/* Quick Action */}
                    <td className="py-3.5 px-3 align-top text-right whitespace-nowrap" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center justify-end space-x-1.5">
                        {item.status !== 'RESOLVED' && item.status !== 'CLOSED' ? (
                          <button
                            onClick={() => handleStatusChange(item.id, 'RESOLVED')}
                            className="p-1.5 rounded-lg bg-emerald-950/80 border border-emerald-800 text-emerald-400 hover:bg-emerald-800 hover:text-white transition-colors"
                            title="Mark as Resolved"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStatusChange(item.id, 'OPEN')}
                            className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-400 hover:bg-slate-700 hover:text-white transition-colors"
                            title="Re-open Item"
                          >
                            <Clock className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => setSelectedItem(item)}
                          className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
                          title="Inspect Details"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add New RAID Item Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-sky-400" />
                  Log New RAID Item
                </h3>
                <p className="text-xs text-slate-400">
                  Record risks, site actions, critical blockers, or binding engineering decisions.
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddItem} className="space-y-4 text-xs">
              {/* Category Picker */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Pillar Category</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['RISK', 'ACTION', 'ISSUE', 'DECISION'] as RaidCategory[]).map(cat => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => setNewItemCategory(cat)}
                      className={`py-2 px-3 rounded-xl font-bold border text-center transition-all ${
                        newItemCategory === cat
                          ? 'bg-sky-600 text-white border-sky-500 shadow-md shadow-sky-600/30'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Item Title / Summary <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chilled Water Isolation Approval Delay from Mall FM"
                  value={newItemTitle}
                  onChange={e => setNewItemTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Full Description & Site Context</label>
                <textarea
                  rows={3}
                  placeholder="Detailed description of the technical constraint, equipment impact, or decision rationale..."
                  value={newItemDescription}
                  onChange={e => setNewItemDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* Severity & Probability & Equipment */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Impact / Severity</label>
                  <select
                    value={newItemImpact}
                    onChange={e => setNewItemImpact(e.target.value as RaidSeverity)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>

                {newItemCategory === 'RISK' ? (
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Probability</label>
                    <select
                      value={newItemProbability}
                      onChange={e => setNewItemProbability(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                    >
                      <option value="HIGH">High (Likely)</option>
                      <option value="MEDIUM">Medium (Possible)</option>
                      <option value="LOW">Low (Unlikely)</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Schedule Impact (Days)</label>
                    <input
                      type="number"
                      min={0}
                      value={newItemScheduleImpact}
                      onChange={e => setNewItemScheduleImpact(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Related Equipment Tag</label>
                  <input
                    type="text"
                    placeholder="e.g. AHU-01, FAHU-02"
                    value={newItemEquipmentTag}
                    onChange={e => setNewItemEquipmentTag(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              {/* Owner & Due Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Responsible Owner</label>
                  <input
                    type="text"
                    placeholder="e.g. Yahia Hamdieh, Riverpac Safety Lead"
                    value={newItemOwner}
                    onChange={e => setNewItemOwner(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Target Due Date</label>
                  <input
                    type="date"
                    value={newItemDueDate}
                    onChange={e => setNewItemDueDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              {/* Mitigation Strategy */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Mitigation Strategy / Corrective Action</label>
                <textarea
                  rows={2}
                  placeholder="Steps being taken to neutralize this risk or resolve the issue..."
                  value={newItemMitigation}
                  onChange={e => setNewItemMitigation(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                />
              </div>

              {/* Escalation Path */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Escalation Trigger & Path</label>
                <input
                  type="text"
                  placeholder="e.g. Escalate to Project Manager Nasr Ammari & Client Project Director if no permit by Thursday"
                  value={newItemEscalation}
                  onChange={e => setNewItemEscalation(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                />
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-600 text-white font-bold hover:bg-sky-500 transition-colors shadow-md shadow-sky-600/30"
                >
                  Save to RAID Register
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Item Detail Inspector Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <span className="font-mono text-xs font-bold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20">
                  {selectedItem.referenceNo || selectedItem.id}
                </span>
                {getCategoryBadge(selectedItem.category)}
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h3 className="text-base font-extrabold text-slate-100">{selectedItem.title}</h3>
              <p className="text-slate-300 mt-2 leading-relaxed whitespace-pre-wrap">{selectedItem.description}</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800/80">
              <div>
                <span className="text-[10px] text-slate-500 uppercase block">Severity</span>
                <span className="font-bold text-slate-200">{selectedItem.severity}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase block">Owner</span>
                <span className="font-bold text-slate-200">{selectedItem.owner}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase block">Due Date</span>
                <span className="font-bold text-slate-200">{selectedItem.dueDate}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase block">Status</span>
                <span className="font-bold text-slate-200">{selectedItem.status}</span>
              </div>
            </div>

            {selectedItem.mitigation && (
              <div className="bg-emerald-950/20 border border-emerald-800/40 p-3 rounded-xl">
                <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wide block">Mitigation Strategy</span>
                <p className="text-emerald-200 mt-1">{selectedItem.mitigation}</p>
              </div>
            )}

            {selectedItem.escalation && (
              <div className="bg-rose-950/20 border border-rose-800/40 p-3 rounded-xl">
                <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wide block">Escalation Protocol</span>
                <p className="text-rose-200 mt-1">{selectedItem.escalation}</p>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <div className="flex items-center space-x-2">
                <span className="text-slate-400">Change Status:</span>
                {(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'ESCALATED'] as RaidStatus[]).map(st => (
                  <button
                    key={st}
                    onClick={() => {
                      handleStatusChange(selectedItem.id, st);
                      setSelectedItem(null);
                    }}
                    className={`px-2 py-1 rounded text-[11px] font-semibold border transition-all ${
                      selectedItem.status === st
                        ? 'bg-sky-600 text-white border-sky-500'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setSelectedItem(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-800 text-slate-300 font-semibold hover:bg-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
