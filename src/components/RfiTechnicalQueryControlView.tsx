import React, { useState } from 'react';
import { Project, User, RfiItem, RfiDiscipline, RfiStatus, RfiImpactType } from '../types';
import {
  FileQuestion,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Paperclip,
  Send,
  MessageSquare,
  ArrowUpRight,
  Filter,
  Check,
  X,
  FileText,
  Calendar,
  User as UserIcon,
  Tag,
  Building,
} from 'lucide-react';

interface RfiTechnicalQueryControlViewProps {
  project: Project;
  currentUser: User;
  onUpdateProject: (updated: Project) => void;
}

export const RfiTechnicalQueryControlView: React.FC<RfiTechnicalQueryControlViewProps> = ({
  project,
  currentUser,
  onUpdateProject,
}) => {
  const rfis: RfiItem[] = project.rfis || [];

  const [disciplineFilter, setDisciplineFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [selectedRfi, setSelectedRfi] = useState<RfiItem | null>(null);
  const [isReplyModalOpen, setIsReplyModalOpen] = useState<boolean>(false);

  // New RFI State
  const [newDiscipline, setNewDiscipline] = useState<RfiDiscipline>('MECHANICAL');
  const [newSubject, setNewSubject] = useState('');
  const [newQuestion, setNewQuestion] = useState('');
  const [newProposedSolution, setNewProposedSolution] = useState('');
  const [newSentTo, setNewSentTo] = useState('Consultant / MEP Engineer');
  const [newRequiredByDate, setNewRequiredByDate] = useState(
    new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [newImpact, setNewImpact] = useState<RfiImpactType>('SCHEDULE');
  const [newScheduleImpact, setNewScheduleImpact] = useState<number>(0);
  const [newCostImpact, setNewCostImpact] = useState<number>(0);
  const [newAttachmentName, setNewAttachmentName] = useState('');

  // Reply State
  const [replyText, setReplyText] = useState('');
  const [replyReviewedBy, setReplyReviewedBy] = useState('');

  // Stats
  const totalRfis = rfis.length;
  const pendingCount = rfis.filter(r => r.status === 'SUBMITTED' || r.status === 'UNDER_REVIEW').length;
  const repliedCount = rfis.filter(r => r.status === 'REPLIED' || r.status === 'CLOSED').length;
  const overdueCount = rfis.filter(r => {
    if (r.status === 'REPLIED' || r.status === 'CLOSED') return false;
    const reqDate = new Date(r.requiredByDate).getTime();
    return Date.now() > reqDate;
  }).length;

  const filteredRfis = rfis.filter(rfi => {
    if (disciplineFilter !== 'ALL' && rfi.discipline !== disciplineFilter) return false;
    if (statusFilter !== 'ALL' && rfi.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        rfi.referenceNumber.toLowerCase().includes(q) ||
        rfi.subject.toLowerCase().includes(q) ||
        rfi.question.toLowerCase().includes(q) ||
        rfi.raisedBy.toLowerCase().includes(q) ||
        rfi.sentTo.toLowerCase().includes(q) ||
        (rfi.consultantReply && rfi.consultantReply.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  const handleCreateRfi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim() || !newQuestion.trim()) return;

    const newRfi: RfiItem = {
      id: `rfi-${Date.now()}`,
      referenceNumber: `RFI-${project.projectNumber.toUpperCase().replace(/[^A-Z0-9]/g, '')}-${(rfis.length + 1).toString().padStart(3, '0')}`,
      discipline: newDiscipline,
      subject: newSubject.trim(),
      question: newQuestion.trim(),
      proposedSolution: newProposedSolution.trim() || undefined,
      raisedBy: currentUser.name,
      sentTo: newSentTo.trim(),
      dateRaised: new Date().toISOString().split('T')[0],
      requiredByDate: newRequiredByDate,
      status: 'SUBMITTED',
      impact: newImpact,
      scheduleImpactDays: newScheduleImpact || undefined,
      costImpactAed: newCostImpact || undefined,
      attachmentName: newAttachmentName.trim() || undefined,
      daysPending: 0,
    };

    onUpdateProject({
      ...project,
      rfis: [newRfi, ...rfis],
      updatedAt: new Date().toISOString(),
    });

    setIsAddModalOpen(false);
    resetForm();
  };

  const handleSaveReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRfi || !replyText.trim()) return;

    const updatedRfis = rfis.map(r => {
      if (r.id === selectedRfi.id) {
        return {
          ...r,
          consultantReply: replyText.trim(),
          reviewedBy: replyReviewedBy.trim() || 'Consultant MEP Engineer',
          replyDate: new Date().toISOString().split('T')[0],
          status: 'REPLIED' as RfiStatus,
        };
      }
      return r;
    });

    onUpdateProject({
      ...project,
      rfis: updatedRfis,
      updatedAt: new Date().toISOString(),
    });

    setIsReplyModalOpen(false);
    setSelectedRfi(null);
    setReplyText('');
    setReplyReviewedBy('');
  };

  const resetForm = () => {
    setNewSubject('');
    setNewQuestion('');
    setNewProposedSolution('');
    setNewScheduleImpact(0);
    setNewCostImpact(0);
    setNewAttachmentName('');
  };

  const getDisciplineBadge = (disc: RfiDiscipline) => {
    switch (disc) {
      case 'MECHANICAL':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-sky-950 text-sky-300 border border-sky-800">MECHANICAL</span>;
      case 'ELECTRICAL':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-950 text-amber-300 border border-amber-800">ELECTRICAL</span>;
      case 'CONTROLS_BMS':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-950 text-purple-300 border border-purple-800">BMS / CONTROLS</span>;
      case 'PIPING':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-cyan-950 text-cyan-300 border border-cyan-800">CHW PIPING</span>;
      case 'CIVIL_STRUCTURAL':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-800 text-slate-300 border border-slate-700">STRUCTURAL</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-800 text-slate-400">GENERAL</span>;
    }
  };

  const getStatusBadge = (status: RfiStatus, requiredDate: string) => {
    const isOverdue = (status === 'SUBMITTED' || status === 'UNDER_REVIEW') && Date.now() > new Date(requiredDate).getTime();

    if (isOverdue) {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse flex items-center gap-1">
          <AlertCircle className="w-3 h-3" /> Overdue
        </span>
      );
    }

    switch (status) {
      case 'DRAFT':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400">Draft</span>;
      case 'SUBMITTED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/30">Submitted</span>;
      case 'UNDER_REVIEW':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">Under Review</span>;
      case 'REPLIED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">Replied / Clarified</span>;
      case 'CLOSED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400">Closed</span>;
    }
  };

  return (
    <div className="space-y-6" id="rfi-register-container">
      {/* Header & Metrics */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                <FileQuestion className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  RFI / Technical Query Register
                  <span className="text-xs font-normal text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">
                    Requests for Information & Clarifications
                  </span>
                </h2>
                <p className="text-xs text-slate-400">
                  Track technical queries, drawing conflicts, electrical feed sizing, and site MEP discrepancies with consultant responses.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition-all shadow-md shadow-cyan-600/20 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Raise New RFI</span>
            </button>
          </div>
        </div>

        {/* Quick Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total RFIs</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-slate-100">{totalRfis}</span>
              <span className="text-[10px] text-slate-500">Raised</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-amber-900/30 rounded-xl p-3">
            <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block">Pending Review</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-amber-300">{pendingCount}</span>
              <span className="text-[10px] text-amber-500/80">With Consultant</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-emerald-900/30 rounded-xl p-3">
            <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block">Replied & Closed</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-emerald-300">{repliedCount}</span>
              <span className="text-[10px] text-emerald-500/80">Clarified</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-rose-900/40 rounded-xl p-3">
            <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wider block">Overdue Queries</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-xl font-black text-rose-300">{overdueCount}</span>
              <span className="text-[10px] text-rose-500/80">&gt; 7 Days Pending</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center flex-wrap gap-2">
          {(['ALL', 'MECHANICAL', 'ELECTRICAL', 'CONTROLS_BMS', 'PIPING', 'CIVIL_STRUCTURAL'] as const).map(d => (
            <button
              key={d}
              onClick={() => setDisciplineFilter(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                disciplineFilter === d
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {d === 'ALL' ? 'All Disciplines' : d.replace('_', ' ')}
            </button>
          ))}

          <div className="h-4 w-px bg-slate-800 mx-1 hidden sm:block" />

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="REPLIED">Replied</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search RFIs..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg pl-8 pr-3 py-1.5 focus:outline-none focus:border-cyan-500 placeholder:text-slate-600"
          />
        </div>
      </div>

      {/* RFI Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {filteredRfis.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="w-10 h-10 text-cyan-400/60 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-300">No RFIs Matching Filter</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              All engineering queries, site clarifications, and consultant responses are tracked here.
            </p>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="mt-4 inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Raise First RFI</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">RFI Ref</th>
                  <th className="py-3 px-3">Discipline</th>
                  <th className="py-3 px-4">Subject & Question</th>
                  <th className="py-3 px-3">Raised By / Sent To</th>
                  <th className="py-3 px-3">Required By</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Consultant Reply</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredRfis.map(rfi => (
                  <tr
                    key={rfi.id}
                    className="hover:bg-slate-800/40 transition-colors group cursor-pointer"
                    onClick={() => setSelectedRfi(rfi)}
                  >
                    <td className="py-3.5 px-4 align-top font-mono font-bold text-cyan-400 whitespace-nowrap">
                      {rfi.referenceNumber}
                    </td>

                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      {getDisciplineBadge(rfi.discipline)}
                    </td>

                    <td className="py-3.5 px-4 align-top max-w-sm">
                      <div className="space-y-1">
                        <div className="font-bold text-slate-100 group-hover:text-cyan-300 transition-colors">
                          {rfi.subject}
                        </div>
                        <p className="text-slate-400 text-xs line-clamp-2 leading-relaxed">
                          {rfi.question}
                        </p>
                        {rfi.attachmentName && (
                          <div className="flex items-center space-x-1 text-[11px] text-slate-500 font-mono">
                            <Paperclip className="w-3 h-3 text-slate-400" />
                            <span>{rfi.attachmentName}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      <div className="space-y-0.5">
                        <div className="text-slate-200 font-medium">{rfi.raisedBy}</div>
                        <div className="text-[11px] text-slate-500">To: {rfi.sentTo}</div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 align-top whitespace-nowrap">
                      <div className="space-y-0.5">
                        <div className="text-slate-300 font-mono">{rfi.requiredByDate}</div>
                        <div className="text-[11px] text-slate-500">Raised: {rfi.dateRaised}</div>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 align-top text-center whitespace-nowrap">
                      {getStatusBadge(rfi.status, rfi.requiredByDate)}
                    </td>

                    <td className="py-3.5 px-4 align-top text-right max-w-xs" onClick={e => e.stopPropagation()}>
                      {rfi.consultantReply ? (
                        <div className="text-left bg-emerald-950/20 border border-emerald-800/40 p-2 rounded-lg">
                          <span className="text-[10px] font-bold text-emerald-400 uppercase block">Reply:</span>
                          <p className="text-[11px] text-emerald-200 line-clamp-2">{rfi.consultantReply}</p>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setSelectedRfi(rfi);
                            setIsReplyModalOpen(true);
                          }}
                          className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 text-xs font-semibold"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Log Reply</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Raise New RFI Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <FileQuestion className="w-5 h-5 text-cyan-400" />
                  Raise Technical Query / RFI
                </h3>
                <p className="text-xs text-slate-400">
                  Formulate a technical question or drawing clarification for the Consultant / Client MEP Engineer.
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRfi} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Discipline</label>
                  <select
                    value={newDiscipline}
                    onChange={e => setNewDiscipline(e.target.value as RfiDiscipline)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                  >
                    <option value="MECHANICAL">Mechanical (HVAC / AHU / FAHU)</option>
                    <option value="ELECTRICAL">Electrical (VFD / Feeder / DB)</option>
                    <option value="CONTROLS_BMS">Controls & BMS (BACnet / DDC)</option>
                    <option value="PIPING">Chilled Water Piping & Valves</option>
                    <option value="CIVIL_STRUCTURAL">Civil / Structural Girder</option>
                    <option value="GENERAL">General Technical Query</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Sent To (Recipient)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Riverpac / Consultant MEP Lead"
                    value={newSentTo}
                    onChange={e => setNewSentTo(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Subject / Topic <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Discrepancy between HVAC Chilled Water Pipe Routing and Structural Girder"
                  value={newSubject}
                  onChange={e => setNewSubject(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Question / Clarification Details <span className="text-rose-400">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Specify the exact drawing reference, site condition conflict, or technical question..."
                  value={newQuestion}
                  onChange={e => setNewQuestion(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Proposed Contractor Solution / Recommendation</label>
                <textarea
                  rows={2}
                  placeholder="Daikin / Site Engineering recommended technical resolution..."
                  value={newProposedSolution}
                  onChange={e => setNewProposedSolution(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Required By Date</label>
                  <input
                    type="date"
                    required
                    value={newRequiredByDate}
                    onChange={e => setNewRequiredByDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Potential Impact</label>
                  <select
                    value={newImpact}
                    onChange={e => setNewImpact(e.target.value as RfiImpactType)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                  >
                    <option value="NONE">No Impact</option>
                    <option value="SCHEDULE">Schedule Impact</option>
                    <option value="COST">Cost Impact</option>
                    <option value="COST_AND_SCHEDULE">Cost & Schedule</option>
                    <option value="QUALITY">Quality / Performance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Attachment Reference</label>
                  <input
                    type="text"
                    placeholder="e.g. SK-M-04-Sketch.pdf"
                    value={newAttachmentName}
                    onChange={e => setNewAttachmentName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2 font-mono"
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
                  className="px-5 py-2 rounded-xl bg-cyan-600 text-white font-bold hover:bg-cyan-500 transition-colors shadow-md shadow-cyan-600/30"
                >
                  Submit Official RFI
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Consultant Reply Modal */}
      {isReplyModalOpen && selectedRfi && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-emerald-400" />
                Record Consultant Reply — {selectedRfi.referenceNumber}
              </h3>
              <button
                onClick={() => setIsReplyModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
              <div className="font-bold text-slate-200">{selectedRfi.subject}</div>
              <p className="text-slate-400">{selectedRfi.question}</p>
            </div>

            <form onSubmit={handleSaveReply} className="space-y-4">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  Consultant Formal Response <span className="text-rose-400">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Paste or record the consultant formal approval, instructions, or attached sketch references..."
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Reviewed & Signed By</label>
                <input
                  type="text"
                  placeholder="e.g. Eng. George (Riverpac) / Client MEP Director"
                  value={replyReviewedBy}
                  onChange={e => setReplyReviewedBy(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsReplyModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-500 shadow-md shadow-emerald-600/30"
                >
                  Save & Mark Replied
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RFI Detail Viewer Modal */}
      {selectedRfi && !isReplyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <span className="font-mono text-xs font-bold text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                  {selectedRfi.referenceNumber}
                </span>
                {getDisciplineBadge(selectedRfi.discipline)}
              </div>
              <button
                onClick={() => setSelectedRfi(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h3 className="text-base font-extrabold text-slate-100">{selectedRfi.subject}</h3>
              <div className="flex items-center space-x-4 text-slate-400 mt-1">
                <span>Raised by: <strong className="text-slate-200">{selectedRfi.raisedBy}</strong></span>
                <span>Sent to: <strong className="text-slate-200">{selectedRfi.sentTo}</strong></span>
                <span>Date: <strong className="text-slate-200">{selectedRfi.dateRaised}</strong></span>
              </div>
            </div>

            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 space-y-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Question / Query</span>
              <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">{selectedRfi.question}</p>
            </div>

            {selectedRfi.proposedSolution && (
              <div className="bg-sky-950/20 border border-sky-800/40 p-3 rounded-xl">
                <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider block">Proposed Solution</span>
                <p className="text-sky-200 mt-1">{selectedRfi.proposedSolution}</p>
              </div>
            )}

            {selectedRfi.consultantReply ? (
              <div className="bg-emerald-950/20 border border-emerald-800/40 p-3.5 rounded-xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Consultant Reply & Approval</span>
                  <span className="text-[11px] text-emerald-300 font-mono">{selectedRfi.replyDate}</span>
                </div>
                <p className="text-emerald-100 leading-relaxed whitespace-pre-wrap">{selectedRfi.consultantReply}</p>
                {selectedRfi.reviewedBy && (
                  <div className="text-[11px] text-emerald-400/80 pt-1">
                    Signed by: <strong>{selectedRfi.reviewedBy}</strong>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-800/30 text-amber-300 text-xs flex items-center justify-between">
                <span>Awaiting Consultant Formal Clarification</span>
                <button
                  onClick={() => setIsReplyModalOpen(true)}
                  className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg text-xs"
                >
                  Record Reply
                </button>
              </div>
            )}

            <div className="flex items-center justify-end pt-3 border-t border-slate-800">
              <button
                onClick={() => setSelectedRfi(null)}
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
