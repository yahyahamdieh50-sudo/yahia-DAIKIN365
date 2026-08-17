import React, { useState } from 'react';
import { Project, User, ProjectDecisionItem, DecisionStatus } from '../types';
import {
  Gavel,
  Plus,
  Search,
  CheckCircle2,
  Calendar,
  User as UserIcon,
  FileText,
  Clock,
  Check,
  X,
  Sparkles,
  Link,
} from 'lucide-react';

interface ProjectDecisionLogViewProps {
  project: Project;
  currentUser: User;
  onUpdateProject: (updated: Project) => void;
}

export const ProjectDecisionLogView: React.FC<ProjectDecisionLogViewProps> = ({
  project,
  currentUser,
  onUpdateProject,
}) => {
  const decisions: ProjectDecisionItem[] = project.decisionLog || [];

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [selectedDecision, setSelectedDecision] = useState<ProjectDecisionItem | null>(null);

  // Form State
  const [newTitle, setNewTitle] = useState('');
  const [newDecisionText, setNewDecisionText] = useState('');
  const [newDecidedBy, setNewDecidedBy] = useState(`${currentUser.name} & Client Director`);
  const [newReason, setNewReason] = useState('');
  const [newImpact, setNewImpact] = useState('');
  const [newEvidence, setNewEvidence] = useState('');
  const [newFollowUp, setNewFollowUp] = useState('');
  const [newResponsible, setNewResponsible] = useState(currentUser.name);

  const filteredDecisions = decisions.filter(d => {
    if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        d.decisionNumber.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.decision.toLowerCase().includes(q) ||
        d.decidedBy.toLowerCase().includes(q) ||
        (d.evidence && d.evidence.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  const handleAddDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDecisionText.trim()) return;

    const newDec: ProjectDecisionItem = {
      id: `dec-${Date.now()}`,
      decisionNumber: `DEC-${project.projectNumber.toUpperCase().replace(/[^A-Z0-9]/g, '')}-${(decisions.length + 1).toString().padStart(2, '0')}`,
      title: newTitle.trim(),
      decision: newDecisionText.trim(),
      decidedBy: newDecidedBy.trim(),
      date: new Date().toISOString().split('T')[0],
      reason: newReason.trim(),
      impact: newImpact.trim(),
      evidence: newEvidence.trim(),
      followUpAction: newFollowUp.trim(),
      responsiblePerson: newResponsible.trim() || currentUser.name,
      status: 'IMPLEMENTED',
    };

    onUpdateProject({
      ...project,
      decisionLog: [newDec, ...decisions],
      updatedAt: new Date().toISOString(),
    });

    setIsAddModalOpen(false);
    resetForm();
  };

  const handleStatusChange = (decId: string, newStatus: DecisionStatus) => {
    const updated = decisions.map(d => {
      if (d.id === decId) {
        return { ...d, status: newStatus };
      }
      return d;
    });

    onUpdateProject({
      ...project,
      decisionLog: updated,
      updatedAt: new Date().toISOString(),
    });
  };

  const resetForm = () => {
    setNewTitle('');
    setNewDecisionText('');
    setNewReason('');
    setNewImpact('');
    setNewEvidence('');
    setNewFollowUp('');
  };

  const getStatusBadge = (st: DecisionStatus) => {
    switch (st) {
      case 'IMPLEMENTED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">Implemented</span>;
      case 'IN_PROGRESS':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/10 text-sky-400 border border-sky-500/30">In Progress</span>;
      case 'PENDING_CONFIRMATION':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">Pending Confirmation</span>;
      case 'SUPERSEDED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-500">Superseded</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400">{st}</span>;
    }
  };

  return (
    <div className="space-y-6" id="decision-log-container">
      {/* Header */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                <Gavel className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  Project Decision Log
                  <span className="text-xs font-normal text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">
                    Audit-Grade Technical Agreements
                  </span>
                </h2>
                <p className="text-xs text-slate-400">
                  Track technical & site agreements so commitments are not lost in verbal discussions, WhatsApp chats, or meeting notes.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-all shadow-md shadow-purple-600/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Record Decision</span>
          </button>
        </div>
      </div>

      {/* Decisions List */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {filteredDecisions.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="w-10 h-10 text-purple-400/60 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-300">No Decisions Recorded</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Record key decisions on commission sequences, staging, scope agreements, and client approvals.
            </p>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="mt-4 inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-400 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record First Decision</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {filteredDecisions.map(d => (
              <div key={d.id} className="p-5 hover:bg-slate-800/30 transition-colors space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-xs font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                      {d.decisionNumber}
                    </span>
                    <h3 className="text-sm font-bold text-slate-100">{d.title}</h3>
                  </div>
                  <div className="flex items-center space-x-2">
                    {getStatusBadge(d.status)}
                    <span className="text-xs text-slate-500 font-mono">{d.date}</span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                  {d.decision}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {d.reason && (
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Why / Rationale</span>
                      <span className="text-slate-300">{d.reason}</span>
                    </div>
                  )}
                  {d.impact && (
                    <div>
                      <span className="text-[10px] font-bold text-emerald-400 uppercase block">Impact / Benefit</span>
                      <span className="text-emerald-200">{d.impact}</span>
                    </div>
                  )}
                  {d.evidence && (
                    <div>
                      <span className="text-[10px] font-bold text-sky-400 uppercase block">Evidence / Reference</span>
                      <span className="text-slate-300 font-mono">{d.evidence}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 text-[11px] text-slate-500 border-t border-slate-800/40">
                  <div>Decided By: <strong className="text-slate-300">{d.decidedBy}</strong></div>
                  <div>Responsible: <strong className="text-slate-300">{d.responsiblePerson || 'Yahia Hamdieh'}</strong></div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Decision Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Gavel className="w-5 h-5 text-purple-400" />
                  Log Project Decision
                </h3>
                <p className="text-xs text-slate-400">
                  Document agreed technical stances and site arrangements.
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddDecision} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Decision Title <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Proceed with Standalone AHU Commissioning; BMS Interface in Phase 2"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Agreed Decision Statement <span className="text-rose-400">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Exact agreed decision text and technical scope..."
                  value={newDecisionText}
                  onChange={e => setNewDecisionText(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Decided By (Parties Involved)</label>
                  <input
                    type="text"
                    required
                    value={newDecidedBy}
                    onChange={e => setNewDecidedBy(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Evidence / Document Ref</label>
                  <input
                    type="text"
                    placeholder="e.g. MOM-03 Item 4.1 or Email DKN-MM-ENG-088"
                    value={newEvidence}
                    onChange={e => setNewEvidence(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Rationale / Technical Justification</label>
                <textarea
                  rows={2}
                  placeholder="Why was this decision taken..."
                  value={newReason}
                  onChange={e => setNewReason(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Expected Impact / Benefit</label>
                <input
                  type="text"
                  placeholder="e.g. Recovers 14 days on project baseline schedule"
                  value={newImpact}
                  onChange={e => setNewImpact(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                />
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
                  className="px-5 py-2 rounded-xl bg-purple-600 text-white font-bold hover:bg-purple-500 shadow-md shadow-purple-600/30"
                >
                  Record Decision
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
