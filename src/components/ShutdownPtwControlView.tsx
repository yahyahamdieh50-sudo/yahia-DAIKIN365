import React, { useState } from 'react';
import { Project, User, ShutdownPtwRecord, PermitType, ApprovalStatus } from '../types';
import {
  ShieldCheck,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Lock,
  Calendar,
  User as UserIcon,
  Phone,
  Flame,
  Zap,
  Truck,
  Droplets,
  Moon,
  Building,
  Check,
  X,
  FileCheck,
} from 'lucide-react';

interface ShutdownPtwControlViewProps {
  project: Project;
  currentUser: User;
  onUpdateProject: (updated: Project) => void;
}

export const ShutdownPtwControlView: React.FC<ShutdownPtwControlViewProps> = ({
  project,
  currentUser,
  onUpdateProject,
}) => {
  const permits: ShutdownPtwRecord[] = project.shutdownPermits || [];

  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [selectedPermit, setSelectedPermit] = useState<ShutdownPtwRecord | null>(null);

  // Form State
  const [newPermitType, setNewPermitType] = useState<PermitType>('ELECTRICAL_SHUTDOWN');
  const [newWorkDescription, setNewWorkDescription] = useState('');
  const [newLocationArea, setNewLocationArea] = useState('');
  const [newSubcontractor, setNewSubcontractor] = useState(project.subcontractor || 'Riverpac');
  const [newSafetyOfficer, setNewSafetyOfficer] = useState('Ramesh K. (HSE Lead)');
  const [newValidFrom, setNewValidFrom] = useState(
    new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16).replace('T', ' ')
  );
  const [newValidTo, setNewValidTo] = useState(
    new Date(Date.now() + 30 * 60 * 60 * 1000).toISOString().slice(0, 16).replace('T', ' ')
  );
  const [newLotoApplied, setNewLotoApplied] = useState<boolean>(true);
  const [newLotoTags, setNewLotoTags] = useState('');
  const [newEmergencyContact, setNewEmergencyContact] = useState('+971 50 123 4567');
  const [newNotes, setNewNotes] = useState('');

  // Stats
  const totalPermits = permits.length;
  const activePermits = permits.filter(p => p.status === 'ACTIVE' || p.status === 'APPROVED').length;
  const pendingApprovals = permits.filter(p => p.clientApproval === 'PENDING' || p.fmApproval === 'PENDING').length;
  const lotoAppliedCount = permits.filter(p => p.lotoApplied).length;

  const filteredPermits = permits.filter(p => {
    if (typeFilter !== 'ALL' && p.permitType !== typeFilter) return false;
    if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        p.referenceNo.toLowerCase().includes(q) ||
        p.workDescription.toLowerCase().includes(q) ||
        p.locationArea.toLowerCase().includes(q) ||
        p.subcontractor.toLowerCase().includes(q) ||
        p.safetyOfficer.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const handleAddPermit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkDescription.trim() || !newLocationArea.trim()) return;

    const newPermit: ShutdownPtwRecord = {
      id: `ptw-${Date.now()}`,
      referenceNo: `PTW-${new Date().getFullYear()}-${(permits.length + 42).toString().padStart(3, '0')}`,
      permitType: newPermitType,
      workDescription: newWorkDescription.trim(),
      locationArea: newLocationArea.trim(),
      subcontractor: newSubcontractor.trim(),
      safetyOfficer: newSafetyOfficer.trim(),
      validFrom: newValidFrom,
      validTo: newValidTo,
      clientApproval: 'PENDING',
      fmApproval: 'PENDING',
      lotoApplied: newLotoApplied,
      lotoTagNumbers: newLotoTags.trim() || undefined,
      status: 'SUBMITTED',
      emergencyContact: newEmergencyContact.trim(),
      riskAssessmentAttached: true,
      notes: newNotes.trim() || undefined,
    };

    onUpdateProject({
      ...project,
      shutdownPermits: [newPermit, ...permits],
      updatedAt: new Date().toISOString(),
    });

    setIsAddModalOpen(false);
    resetForm();
  };

  const handleApprove = (permitId: string, type: 'client' | 'fm') => {
    const updated = permits.map(p => {
      if (p.id === permitId) {
        const clientAppr = type === 'client' ? 'APPROVED' : p.clientApproval;
        const fmAppr = type === 'fm' ? 'APPROVED' : p.fmApproval;
        const bothApproved = clientAppr === 'APPROVED' && fmAppr === 'APPROVED';
        return {
          ...p,
          clientApproval: clientAppr as ApprovalStatus,
          fmApproval: fmAppr as ApprovalStatus,
          status: bothApproved ? ('ACTIVE' as const) : p.status,
        };
      }
      return p;
    });

    onUpdateProject({
      ...project,
      shutdownPermits: updated,
      updatedAt: new Date().toISOString(),
    });
  };

  const resetForm = () => {
    setNewWorkDescription('');
    setNewLocationArea('');
    setNewLotoTags('');
    setNewNotes('');
  };

  const getPermitTypeIcon = (type: PermitType) => {
    switch (type) {
      case 'ELECTRICAL_SHUTDOWN':
        return <Zap className="w-3.5 h-3.5 text-amber-400" />;
      case 'CHILLED_WATER_DRAIN':
        return <Droplets className="w-3.5 h-3.5 text-cyan-400" />;
      case 'HOT_WORK':
        return <Flame className="w-3.5 h-3.5 text-orange-400" />;
      case 'CRANE_LIFTING':
        return <Truck className="w-3.5 h-3.5 text-purple-400" />;
      case 'NIGHT_WORK':
        return <Moon className="w-3.5 h-3.5 text-indigo-400" />;
      default:
        return <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />;
    }
  };

  return (
    <div className="space-y-6" id="shutdown-ptw-container">
      {/* Header & Metrics */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  Shutdown, PTW & Access Control
                  <span className="text-xs font-normal text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">
                    Permit to Work & Isolation Records
                  </span>
                </h2>
                <p className="text-xs text-slate-400">
                  Manage CHW loop drains, electrical shutdowns, hot work permits, tandem crane lifting, and LOTO safety checks.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs transition-all shadow-md shadow-amber-600/20 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Issue PTW / Permit</span>
            </button>
          </div>
        </div>

        {/* Safety & PTW Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Permits</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-slate-100">{totalPermits}</span>
              <span className="text-[10px] text-slate-500">Issued</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-emerald-900/30 rounded-xl p-3">
            <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block">Active / Approved</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-emerald-300">{activePermits}</span>
              <span className="text-[10px] text-emerald-500/80">Authorized</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-amber-900/30 rounded-xl p-3">
            <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block">Pending Sign-off</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-amber-300">{pendingApprovals}</span>
              <span className="text-[10px] text-amber-500/80">Client / FM</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
            <span className="text-[11px] font-bold text-sky-400 uppercase tracking-wider block">LOTO Protected</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-sky-300">{lotoAppliedCount}</span>
              <span className="text-[10px] text-slate-500">Lockout / Tagout</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center flex-wrap gap-2">
          {(['ALL', 'ELECTRICAL_SHUTDOWN', 'CHILLED_WATER_DRAIN', 'HOT_WORK', 'CRANE_LIFTING', 'NIGHT_WORK'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                typeFilter === t
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {t === 'ALL' ? 'All Types' : t.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search permits..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg pl-8 pr-3 py-1.5 focus:outline-none focus:border-amber-500 placeholder:text-slate-600"
          />
        </div>
      </div>

      {/* Permits Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {filteredPermits.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="w-10 h-10 text-amber-400/60 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-300">No Active Permits Found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              All high-risk site isolations, crane lifting procedures, and night permits are recorded here.
            </p>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="mt-4 inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Issue First Permit</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">Permit Ref</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-4">Work Scope & Location</th>
                  <th className="py-3 px-3">Subcontractor & Safety Lead</th>
                  <th className="py-3 px-3">Validity Window</th>
                  <th className="py-3 px-3 text-center">Client Sign-off</th>
                  <th className="py-3 px-3 text-center">FM Sign-off</th>
                  <th className="py-3 px-3 text-center">LOTO</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredPermits.map(p => (
                  <tr
                    key={p.id}
                    className="hover:bg-slate-800/40 transition-colors group cursor-pointer"
                    onClick={() => setSelectedPermit(p)}
                  >
                    <td className="py-3.5 px-4 align-top font-mono font-bold text-amber-400 whitespace-nowrap">
                      {p.referenceNo}
                    </td>

                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      <div className="flex items-center space-x-1.5 bg-slate-950 px-2 py-1 rounded-md border border-slate-800">
                        {getPermitTypeIcon(p.permitType)}
                        <span className="font-semibold text-slate-200 text-[11px]">
                          {p.permitType.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top max-w-sm">
                      <div className="space-y-1">
                        <div className="font-bold text-slate-100 group-hover:text-amber-300 transition-colors">
                          {p.workDescription}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Building className="w-3 h-3 text-slate-500" />
                          <span>{p.locationArea}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      <div className="space-y-0.5">
                        <div className="text-slate-200 font-semibold">{p.subcontractor}</div>
                        <div className="text-[11px] text-slate-500">Safety: {p.safetyOfficer}</div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 align-top whitespace-nowrap font-mono text-[11px]">
                      <div className="text-slate-300">{p.validFrom}</div>
                      <div className="text-slate-500">to {p.validTo}</div>
                    </td>

                    <td className="py-3.5 px-3 align-top text-center whitespace-nowrap" onClick={e => e.stopPropagation()}>
                      {p.clientApproval === 'APPROVED' ? (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                          APPROVED
                        </span>
                      ) : (
                        <button
                          onClick={() => handleApprove(p.id, 'client')}
                          className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-950 hover:bg-amber-800 text-amber-300 border border-amber-800"
                        >
                          Sign Client
                        </button>
                      )}
                    </td>

                    <td className="py-3.5 px-3 align-top text-center whitespace-nowrap" onClick={e => e.stopPropagation()}>
                      {p.fmApproval === 'APPROVED' ? (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                          APPROVED
                        </span>
                      ) : (
                        <button
                          onClick={() => handleApprove(p.id, 'fm')}
                          className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-950 hover:bg-amber-800 text-amber-300 border border-amber-800"
                        >
                          Sign FM
                        </button>
                      )}
                    </td>

                    <td className="py-3.5 px-3 align-top text-center whitespace-nowrap">
                      {p.lotoApplied ? (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-sky-950 text-sky-300 border border-sky-800 flex items-center justify-center gap-1">
                          <Lock className="w-3 h-3" /> LOTO
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-600">N/A</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add New Permit Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-amber-400" />
                  Issue Permit to Work (PTW) & Isolation Authorization
                </h3>
                <p className="text-xs text-slate-400">
                  Coordinate high-risk HVAC operations with client facility management and safety leads.
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddPermit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Permit Category</label>
                  <select
                    value={newPermitType}
                    onChange={e => setNewPermitType(e.target.value as PermitType)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                  >
                    <option value="ELECTRICAL_SHUTDOWN">Electrical Header Isolation</option>
                    <option value="CHILLED_WATER_DRAIN">Chilled Water Drain & Tie-In</option>
                    <option value="HOT_WORK">Hot Work (Welding / Brazing)</option>
                    <option value="CRANE_LIFTING">Heavy Tandem Crane Lifting</option>
                    <option value="NIGHT_WORK">Night Work Isolation Window</option>
                    <option value="ROOF_ACCESS">Roof Deck Plant Access</option>
                    <option value="CONFINED_SPACE">Confined Space Entry</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Subcontractor Entity</label>
                  <input
                    type="text"
                    required
                    value={newSubcontractor}
                    onChange={e => setNewSubcontractor(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Scope of Work & Isolation Procedure <span className="text-rose-400">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Zone 1 Primary Chilled Water Header Isolation, Drain Down & Flange Tie-In for AHU-01 and AHU-02"
                  value={newWorkDescription}
                  onChange={e => setNewWorkDescription(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Exact Site Location / Room</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Level 1 Plant Room & AHU Room 02"
                    value={newLocationArea}
                    onChange={e => setNewLocationArea(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Assigned HSE Safety Lead</label>
                  <input
                    type="text"
                    required
                    value={newSafetyOfficer}
                    onChange={e => setNewSafetyOfficer(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Valid From</label>
                  <input
                    type="text"
                    placeholder="YYYY-MM-DD HH:MM"
                    value={newValidFrom}
                    onChange={e => setNewValidFrom(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Valid To</label>
                  <input
                    type="text"
                    placeholder="YYYY-MM-DD HH:MM"
                    value={newValidTo}
                    onChange={e => setNewValidTo(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              {/* LOTO Option */}
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="loto-check"
                    checked={newLotoApplied}
                    onChange={e => setNewLotoApplied(e.target.checked)}
                    className="rounded bg-slate-900 border-slate-700 text-amber-600 focus:ring-amber-500"
                  />
                  <label htmlFor="loto-check" className="font-semibold text-slate-200">
                    Lockout / Tagout (LOTO) Mandatory for this work
                  </label>
                </div>
                {newLotoApplied && (
                  <input
                    type="text"
                    placeholder="LOTO Tag Numbers (e.g. LOTO-VALVE-01, LOTO-MCC-B1)"
                    value={newLotoTags}
                    onChange={e => setNewLotoTags(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 text-slate-100 rounded-lg px-2.5 py-1.5 font-mono text-xs"
                  />
                )}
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
                  className="px-5 py-2 rounded-xl bg-amber-600 text-white font-bold hover:bg-amber-500 transition-colors shadow-md shadow-amber-600/30"
                >
                  Authorize Permit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
