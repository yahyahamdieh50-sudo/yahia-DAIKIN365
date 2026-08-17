import React, { useState } from 'react';
import { Project, User, VariationItem, VariationReason, VariationStatus } from '../types';
import {
  FileCode2,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  DollarSign,
  TrendingUp,
  Calendar,
  Check,
  X,
  FileCheck,
  Building,
  User as UserIcon,
  Layers,
  Sparkles,
} from 'lucide-react';

interface VariationChangeControlViewProps {
  project: Project;
  currentUser: User;
  onUpdateProject: (updated: Project) => void;
}

export const VariationChangeControlView: React.FC<VariationChangeControlViewProps> = ({
  project,
  currentUser,
  onUpdateProject,
}) => {
  const variations: VariationItem[] = project.variations || [];

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [reasonFilter, setReasonFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [selectedVariation, setSelectedVariation] = useState<VariationItem | null>(null);

  // New Variation State
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newReason, setNewReason] = useState<VariationReason>('AUTHORITY_REQUIREMENT');
  const [newTechnicalImpact, setNewTechnicalImpact] = useState('');
  const [newCostImpact, setNewCostImpact] = useState<number>(0);
  const [newScheduleImpact, setNewScheduleImpact] = useState<number>(0);
  const [newNotes, setNewNotes] = useState('');

  // Commercial Metrics
  const totalClaimedValue = variations.reduce((acc, v) => acc + (v.costImpactAed || 0), 0);
  const totalApprovedValue = variations.reduce((acc, v) => acc + (v.status === 'APPROVED' ? (v.approvedAmountAed || v.costImpactAed || 0) : 0), 0);
  const totalScheduleDays = variations.reduce((acc, v) => acc + (v.scheduleImpactDays || 0), 0);
  const pendingValue = variations.reduce((acc, v) => acc + (v.status === 'SUBMITTED' || v.status === 'UNDER_EVALUATION' ? (v.costImpactAed || 0) : 0), 0);

  const filteredVariations = variations.filter(v => {
    if (statusFilter !== 'ALL' && v.status !== statusFilter) return false;
    if (reasonFilter !== 'ALL' && v.reason !== reasonFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        v.variationNumber.toLowerCase().includes(q) ||
        v.title.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        (v.technicalImpact && v.technicalImpact.toLowerCase().includes(q)) ||
        (v.raisedBy && v.raisedBy.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  const handleAddVariation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newVar: VariationItem = {
      id: `var-${Date.now()}`,
      variationNumber: `VAR-${project.projectNumber.toUpperCase().replace(/[^A-Z0-9]/g, '')}-${(variations.length + 1).toString().padStart(2, '0')}`,
      title: newTitle.trim(),
      description: newDescription.trim(),
      reason: newReason,
      technicalImpact: newTechnicalImpact.trim() || undefined,
      costImpactAed: newCostImpact || 0,
      scheduleImpactDays: newScheduleImpact || 0,
      dateRaised: new Date().toISOString().split('T')[0],
      dateSubmitted: new Date().toISOString().split('T')[0],
      status: 'SUBMITTED',
      raisedBy: currentUser.name,
      notes: newNotes.trim() || undefined,
    };

    onUpdateProject({
      ...project,
      variations: [newVar, ...variations],
      updatedAt: new Date().toISOString(),
    });

    setIsAddModalOpen(false);
    resetForm();
  };

  const handleStatusChange = (varId: string, newStatus: VariationStatus, approvedAmount?: number) => {
    const updated = variations.map(v => {
      if (v.id === varId) {
        return {
          ...v,
          status: newStatus,
          approvedAmountAed: newStatus === 'APPROVED' ? (approvedAmount || v.costImpactAed) : undefined,
          dateApproved: newStatus === 'APPROVED' ? new Date().toISOString().split('T')[0] : v.dateApproved,
        };
      }
      return v;
    });

    onUpdateProject({
      ...project,
      variations: updated,
      updatedAt: new Date().toISOString(),
    });
  };

  const resetForm = () => {
    setNewTitle('');
    setNewDescription('');
    setNewTechnicalImpact('');
    setNewCostImpact(0);
    setNewScheduleImpact(0);
    setNewNotes('');
  };

  const getReasonBadge = (reason: VariationReason) => {
    switch (reason) {
      case 'AUTHORITY_REQUIREMENT':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-950 text-purple-300 border border-purple-800">CIVIL DEFENCE / AUTH</span>;
      case 'CLIENT_REQUEST':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-sky-950 text-sky-300 border border-sky-800">CLIENT SCOPE CHANGE</span>;
      case 'SITE_CONDITION':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-950 text-amber-300 border border-amber-800">SITE CONDITION</span>;
      case 'DESIGN_DISCREPANCY':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-950 text-rose-300 border border-rose-800">DESIGN CONFLICT</span>;
      case 'VALUE_ENGINEERING':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">VALUE ENG</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-800 text-slate-400">OTHER</span>;
    }
  };

  const getStatusBadge = (status: VariationStatus) => {
    switch (status) {
      case 'IDENTIFIED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400">Identified</span>;
      case 'SUBMITTED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/30">Submitted</span>;
      case 'UNDER_EVALUATION':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">Under Evaluation</span>;
      case 'APPROVED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1"><Check className="w-3 h-3" /> Approved</span>;
      case 'REJECTED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">Rejected</span>;
      case 'INVOICED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-500/10 text-purple-400 border border-purple-500/30">Invoiced</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400">{status}</span>;
    }
  };

  return (
    <div className="space-y-6" id="variation-register-container">
      {/* Header & Commercial Summary */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                <FileCode2 className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  Variation & Change Control Register
                  <span className="text-xs font-normal text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">
                    Commercial & Scope Modifications
                  </span>
                </h2>
                <p className="text-xs text-slate-400">
                  Track variations with official cost impact, technical justifications, schedule extensions, and approval references.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-all shadow-md shadow-purple-600/20 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Raise Variation</span>
            </button>
          </div>
        </div>

        {/* Commercial Financial Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Claimed Value</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-slate-100">
                {totalClaimedValue.toLocaleString()} <span className="text-xs font-normal text-slate-400">AED</span>
              </span>
              <span className="text-[10px] text-slate-500">{variations.length} Items</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-emerald-900/30 rounded-xl p-3">
            <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block">Approved Amount</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-emerald-300">
                {totalApprovedValue.toLocaleString()} <span className="text-xs font-normal text-emerald-400/80">AED</span>
              </span>
              <span className="text-[10px] text-emerald-500/80">Secured</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-amber-900/30 rounded-xl p-3">
            <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block">Under Evaluation</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-amber-300">
                {pendingValue.toLocaleString()} <span className="text-xs font-normal text-amber-400/80">AED</span>
              </span>
              <span className="text-[10px] text-amber-500/80">Pending Sign-off</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
            <span className="text-[11px] font-bold text-sky-400 uppercase tracking-wider block">Time Extension (EOT)</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-sky-300">
                +{totalScheduleDays} <span className="text-xs font-normal text-sky-400/80">Days</span>
              </span>
              <span className="text-[10px] text-slate-500">Claimed Days</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center flex-wrap gap-2">
          {(['ALL', 'SUBMITTED', 'UNDER_EVALUATION', 'APPROVED', 'REJECTED'] as const).map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {st === 'ALL' ? 'All Statuses' : st.replace('_', ' ')}
            </button>
          ))}

          <div className="h-4 w-px bg-slate-800 mx-1 hidden sm:block" />

          <select
            value={reasonFilter}
            onChange={e => setReasonFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-purple-500"
          >
            <option value="ALL">All Reasons</option>
            <option value="AUTHORITY_REQUIREMENT">Civil Defence / Authority</option>
            <option value="CLIENT_REQUEST">Client Scope Change</option>
            <option value="SITE_CONDITION">Site Condition</option>
            <option value="DESIGN_DISCREPANCY">Design Discrepancy</option>
            <option value="VALUE_ENGINEERING">Value Engineering</option>
          </select>
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search variations..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg pl-8 pr-3 py-1.5 focus:outline-none focus:border-purple-500 placeholder:text-slate-600"
          />
        </div>
      </div>

      {/* Variation Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {filteredVariations.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="w-10 h-10 text-purple-400/60 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-300">No Variations Found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              All commercial additions, authority compliance upgrades, and scope adjustments are documented here.
            </p>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="mt-4 inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-400 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Raise First Variation</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">Variation No.</th>
                  <th className="py-3 px-4">Description & Technical Impact</th>
                  <th className="py-3 px-3">Reason Category</th>
                  <th className="py-3 px-3 text-right">Cost Impact</th>
                  <th className="py-3 px-3 text-center">Schedule Impact</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Approval Ref</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredVariations.map(v => (
                  <tr
                    key={v.id}
                    className="hover:bg-slate-800/40 transition-colors group cursor-pointer"
                    onClick={() => setSelectedVariation(v)}
                  >
                    <td className="py-3.5 px-4 align-top font-mono font-bold text-purple-400 whitespace-nowrap">
                      {v.variationNumber}
                    </td>

                    <td className="py-3.5 px-4 align-top max-w-md">
                      <div className="space-y-1">
                        <div className="font-bold text-slate-100 group-hover:text-purple-300 transition-colors">
                          {v.title}
                        </div>
                        <p className="text-slate-400 text-xs line-clamp-2 leading-relaxed">
                          {v.description}
                        </p>
                        {v.technicalImpact && (
                          <div className="text-[11px] text-slate-500">
                            Tech Impact: <span className="text-slate-400">{v.technicalImpact}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      {getReasonBadge(v.reason)}
                    </td>

                    <td className="py-3.5 px-3 align-top text-right whitespace-nowrap">
                      <div className="space-y-0.5">
                        <div className="font-mono font-bold text-slate-200">
                          {(v.costImpactAed || 0).toLocaleString()} AED
                        </div>
                        {v.approvedAmountAed && v.status === 'APPROVED' ? (
                          <div className="text-[10px] text-emerald-400 font-bold">
                            Appr: {v.approvedAmountAed.toLocaleString()} AED
                          </div>
                        ) : null}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 align-top text-center whitespace-nowrap">
                      <span className={`font-semibold ${v.scheduleImpactDays && v.scheduleImpactDays > 0 ? 'text-amber-400' : 'text-slate-400'}`}>
                        {v.scheduleImpactDays ? `+${v.scheduleImpactDays} days` : '0 days'}
                      </span>
                    </td>

                    <td className="py-3.5 px-3 align-top text-center whitespace-nowrap">
                      {getStatusBadge(v.status)}
                    </td>

                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap" onClick={e => e.stopPropagation()}>
                      <div className="space-y-0.5 text-[11px]">
                        {v.clientApprovalRef && (
                          <div className="text-emerald-400 font-mono font-semibold">
                            Client: {v.clientApprovalRef}
                          </div>
                        )}
                        {v.consultantApprovalRef && (
                          <div className="text-slate-400 font-mono">
                            Cons: {v.consultantApprovalRef}
                          </div>
                        )}
                        {!v.clientApprovalRef && !v.consultantApprovalRef && (
                          <span className="text-slate-600">Pending Ref</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add New Variation Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <FileCode2 className="w-5 h-5 text-purple-400" />
                  Raise Project Variation / Change Order
                </h3>
                <p className="text-xs text-slate-400">
                  Document scope additions, authority requirements, and cost/schedule claims for official evaluation.
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddVariation} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Variation Title <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Additional Motorized Fire Smoke Dampers with 24V Actuators"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Reason Category</label>
                <select
                  value={newReason}
                  onChange={e => setNewReason(e.target.value as VariationReason)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                >
                  <option value="AUTHORITY_REQUIREMENT">Civil Defence / Municipality Authority Requirement</option>
                  <option value="CLIENT_REQUEST">Client / Tenant Requested Change</option>
                  <option value="SITE_CONDITION">Unforeseen Site Condition</option>
                  <option value="DESIGN_DISCREPANCY">Design / Drawing Discrepancy</option>
                  <option value="VALUE_ENGINEERING">Value Engineering / Optimization</option>
                  <option value="SITE_MODIFICATION">Site Modification / Scope Adjustment</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Detailed Description of Change</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Detailed breakdown of equipment, materials, piping modifications, and site installation scope..."
                  value={newDescription}
                  onChange={e => setNewDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Technical Impact / Operational Benefits</label>
                <textarea
                  rows={2}
                  placeholder="Impact on HVAC performance, compliance, airflow modulation, or equipment life..."
                  value={newTechnicalImpact}
                  onChange={e => setNewTechnicalImpact(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Cost Impact (AED)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    placeholder="e.g. 42500"
                    value={newCostImpact}
                    onChange={e => setNewCostImpact(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Schedule Impact (Days)</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="e.g. 4"
                    value={newScheduleImpact}
                    onChange={e => setNewScheduleImpact(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 text-white font-bold hover:bg-purple-500 transition-colors shadow-md shadow-purple-600/30"
                >
                  Save to Variation Register
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Variation Detail Modal */}
      {selectedVariation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <span className="font-mono text-xs font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                  {selectedVariation.variationNumber}
                </span>
                {getReasonBadge(selectedVariation.reason)}
              </div>
              <button
                onClick={() => setSelectedVariation(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h3 className="text-base font-extrabold text-slate-100">{selectedVariation.title}</h3>
              <p className="text-slate-300 mt-2 leading-relaxed whitespace-pre-wrap">{selectedVariation.description}</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div>
                <span className="text-[10px] text-slate-500 uppercase block">Claimed AED</span>
                <span className="font-bold font-mono text-slate-200">{(selectedVariation.costImpactAed || 0).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase block">Time Impact</span>
                <span className="font-bold text-slate-200">+{selectedVariation.scheduleImpactDays || 0} days</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase block">Submitted</span>
                <span className="font-bold text-slate-200">{selectedVariation.dateSubmitted || selectedVariation.dateRaised}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase block">Status</span>
                <span className="font-bold text-slate-200">{selectedVariation.status}</span>
              </div>
            </div>

            {selectedVariation.technicalImpact && (
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Technical Impact</span>
                <p className="text-slate-300">{selectedVariation.technicalImpact}</p>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    handleStatusChange(selectedVariation.id, 'APPROVED');
                    setSelectedVariation(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Approve Variation
                </button>
                <button
                  onClick={() => {
                    handleStatusChange(selectedVariation.id, 'REJECTED');
                    setSelectedVariation(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-950 border border-rose-800 hover:bg-rose-800 text-rose-300 text-xs font-semibold"
                >
                  Reject
                </button>
              </div>

              <button
                onClick={() => setSelectedVariation(null)}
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
