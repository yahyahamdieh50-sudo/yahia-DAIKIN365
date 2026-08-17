import React, { useState } from 'react';
import { Project, User, MeetingMomRecord, MomActionItem } from '../types';
import {
  Users,
  Plus,
  Search,
  CheckCircle2,
  Calendar,
  Clock,
  Sparkles,
  FileText,
  Building,
  Check,
  X,
  Printer,
  Mail,
  ListTodo,
} from 'lucide-react';

interface MeetingsMomControlViewProps {
  project: Project;
  currentUser: User;
  onUpdateProject: (updated: Project) => void;
}

export const MeetingsMomControlView: React.FC<MeetingsMomControlViewProps> = ({
  project,
  currentUser,
  onUpdateProject,
}) => {
  const meetings: MeetingMomRecord[] = project.meetings || [];

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMeeting, setSelectedMeeting] = useState<MeetingMomRecord | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAiDrafting, setIsAiDrafting] = useState(false);

  // Form State
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newLocation, setNewLocation] = useState('Client Site Office & Teams Hybrid');
  const [newClient, setNewClient] = useState(project.client || 'Client Team');
  const [newConsultant, setNewConsultant] = useState(project.consultant || 'MEP Consultant');
  const [newContractor, setNewContractor] = useState('Daikin MEA / Riverpac');
  const [newDiscussion, setNewDiscussion] = useState('');
  const [newDecisions, setNewDecisions] = useState<string>('');
  const [newActionItemsText, setNewActionItemsText] = useState<string>('');

  const filteredMeetings = meetings.filter(m => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        m.meetingNumber.toLowerCase().includes(q) ||
        m.meetingTitle.toLowerCase().includes(q) ||
        m.discussionSummary.toLowerCase().includes(q) ||
        (m.client && m.client.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  const handleGenerateAiMomDraft = () => {
    setIsAiDrafting(true);
    // synthesize from active project state (RAID, RFIs, Delays, Variations)
    setTimeout(() => {
      const activeRisks = (project.raidItems || []).filter(r => r.status === 'OPEN' || r.status === 'IN_PROGRESS');
      const pendingRfis = (project.rfis || []).filter(r => r.status === 'SUBMITTED' || r.status === 'UNDER_REVIEW');
      const openVariations = (project.variations || []).filter(v => v.status === 'SUBMITTED' || v.status === 'UNDER_EVALUATION');

      const draftedTitle = `Weekly Site Coordination & Progress Meeting #${(meetings.length + 1).toString().padStart(2, '0')}`;
      const summary = `1. Project Status Overview: Overall execution progress at ${project.overallProgress}%. Reviewed baseline timeline (Target completion: ${project.currentForecastFinishDate || project.targetEndDate}).\n` +
        `2. Technical & Site Blockers: Evaluated ${activeRisks.length} active RAID items including loop isolation approvals and chemical water flushing requirements.\n` +
        `3. Technical Queries (RFIs): Reviewed ${pendingRfis.length} pending clarifications with MEP consultant.\n` +
        `4. Commercial Variations: Discussed ${openVariations.length} pending scope change orders.`;

      const decisionsList = `• Ratified night work isolation windows for chilled water headers.\n` +
        `• Agreed on standalone DDC commissioning sequence to prevent retail schedule delays.\n` +
        `• Riverpac committed to submit water flushing certificate before coil hookup.`;

      const actionsList = `1. Riverpac to submit chemical flushing lab test results (< 400 ppm TDS) by next Tuesday.\n` +
        `2. Daikin to issue formal commercial variation submittal for Civil Defence damper interlocks.\n` +
        `3. Client FM to verify emergency valve access clearance in Basement 2.`;

      setNewTitle(draftedTitle);
      setNewDiscussion(summary);
      setNewDecisions(decisionsList);
      setNewActionItemsText(actionsList);
      setIsAiDrafting(false);
    }, 600);
  };

  const handleCreateMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDiscussion.trim()) return;

    const parsedDecisions = newDecisions
      .split('\n')
      .map(d => d.replace(/^[•\-\*\d\.]+\s*/, '').trim())
      .filter(Boolean);

    const parsedActions: MomActionItem[] = newActionItemsText
      .split('\n')
      .map((line, idx) => {
        const text = line.replace(/^[•\-\*\d\.]+\s*/, '').trim();
        if (!text) return null;
        return {
          id: `act-${Date.now()}-${idx}`,
          itemNo: `MOM-${meetings.length + 1}.${idx + 1}`,
          description: text,
          responsible: text.includes('Riverpac') ? 'Riverpac Lead' : text.includes('Daikin') ? 'Yahia Hamdieh' : 'Client FM',
          dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          status: 'OPEN',
        };
      })
      .filter((a): a is MomActionItem => a !== null);

    const newMeeting: MeetingMomRecord = {
      id: `mom-${Date.now()}`,
      meetingNumber: `MOM-${project.projectNumber.toUpperCase().replace(/[^A-Z0-9]/g, '')}-${(meetings.length + 1).toString().padStart(2, '0')}`,
      meetingTitle: newTitle.trim(),
      meetingDate: newDate,
      location: newLocation.trim(),
      client: newClient.trim(),
      consultant: newConsultant.trim(),
      contractor: newContractor.trim(),
      attendees: [
        { name: currentUser.name, organization: 'Daikin MEA', role: 'Project Engineer & Site In-Charge' },
        { name: 'Nasr Ammari', organization: 'Daikin MEA', role: 'Project Manager' },
        { name: 'Eng. Tariq Al-Hashemi', organization: project.client || 'Client', role: 'Client Project Director' },
        { name: 'Eng. George Mansoor', organization: project.subcontractor || 'Riverpac', role: 'Subcontractor PM' },
      ],
      discussionSummary: newDiscussion.trim(),
      decisions: parsedDecisions,
      actionItems: parsedActions,
      draftedBy: currentUser.name,
      status: 'CONFIRMED',
    };

    onUpdateProject({
      ...project,
      meetings: [newMeeting, ...meetings],
      updatedAt: new Date().toISOString(),
    });

    setIsAddModalOpen(false);
  };

  const handlePrintMom = (meeting: MeetingMomRecord) => {
    window.print();
  };

  return (
    <div className="space-y-6" id="meetings-mom-container">
      {/* Header */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <Users className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  Meetings & Minutes of Meeting (MOM)
                  <span className="text-xs font-normal text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">
                    Official Site Coordination Minutes
                  </span>
                </h2>
                <p className="text-xs text-slate-400">
                  Track weekly coordination meetings, attendee registers, binding decisions, and tracked action items with dyAI drafting.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Meeting MOM</span>
          </button>
        </div>
      </div>

      {/* Meetings List */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {filteredMeetings.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="w-10 h-10 text-indigo-400/60 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-300">No Meeting Minutes Logged</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Draft official Daikin site minutes with structured attendees, discussion topics, and action registers.
            </p>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="mt-4 inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-indigo-400 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record First MOM</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {filteredMeetings.map(m => (
              <div
                key={m.id}
                className="p-5 hover:bg-slate-800/30 transition-colors space-y-3 cursor-pointer"
                onClick={() => setSelectedMeeting(m)}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                      {m.meetingNumber}
                    </span>
                    <h3 className="text-sm font-bold text-slate-100">{m.meetingTitle}</h3>
                  </div>
                  <div className="flex items-center space-x-3 text-xs text-slate-400">
                    <span className="font-mono text-slate-300">{m.meetingDate}</span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-950 text-emerald-300 border border-emerald-800">
                      {m.status}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                  {m.discussionSummary}
                </p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-2 border-t border-slate-800/40">
                  <div>Attendees: <strong className="text-slate-300">{m.attendees?.length || 0} Members</strong></div>
                  <div>Decisions: <strong className="text-purple-400">{m.decisions?.length || 0} Agreed</strong></div>
                  <div>Action Items: <strong className="text-sky-400">{m.actionItems?.length || 0} Tracked</strong></div>
                  <div className="ml-auto text-indigo-400 font-semibold hover:underline">View Official Minutes &rarr;</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create MOM Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Users className="w-5 h-5 text-indigo-400" />
                  Record Meeting Minutes (MOM)
                </h3>
                <p className="text-xs text-slate-400">
                  Generate official coordination meeting minutes with structured action matrices.
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* dyAI Auto-Draft Banner */}
            <div className="bg-indigo-950/30 border border-indigo-800/40 rounded-xl p-3 flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center space-x-2 text-xs">
                <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
                <span className="text-indigo-200 font-semibold">
                  Auto-draft minutes from active project RAID, RFIs & variations?
                </span>
              </div>
              <button
                type="button"
                onClick={handleGenerateAiMomDraft}
                disabled={isAiDrafting}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow transition-all cursor-pointer"
              >
                {isAiDrafting ? 'Drafting...' : 'dyAI Auto-Draft'}
              </button>
            </div>

            <form onSubmit={handleCreateMeeting} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    Meeting Title <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Weekly Site Coordination Meeting #04"
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Meeting Date</label>
                  <input
                    type="date"
                    required
                    value={newDate}
                    onChange={e => setNewDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Discussion Topics & Summary</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Record summary of topics reviewed, progress percentages, technical constraints..."
                  value={newDiscussion}
                  onChange={e => setNewDiscussion(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500 leading-relaxed font-sans"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Agreed Decisions (One per line)</label>
                <textarea
                  rows={3}
                  placeholder="• Approved night work isolation schedule&#10;• Ratified standalone AHU commissioning sequence"
                  value={newDecisions}
                  onChange={e => setNewDecisions(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500 font-sans"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Action Items & Deliverables (One per line)</label>
                <textarea
                  rows={3}
                  placeholder="1. Riverpac to submit water flushing certificate by Tuesday&#10;2. Daikin to submit variation claim for smoke dampers"
                  value={newActionItemsText}
                  onChange={e => setNewActionItemsText(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500 font-sans"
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
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-500 shadow-md shadow-indigo-600/30"
                >
                  Publish Official MOM
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MOM Viewer Modal */}
      {selectedMeeting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <span className="font-mono text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                  {selectedMeeting.meetingNumber}
                </span>
                <span className="font-bold text-slate-200">{selectedMeeting.meetingDate}</span>
              </div>
              <button
                onClick={() => setSelectedMeeting(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h3 className="text-base font-extrabold text-slate-100">{selectedMeeting.meetingTitle}</h3>
              <div className="text-slate-400 mt-1">Location: {selectedMeeting.location}</div>
            </div>

            {/* Attendees */}
            {selectedMeeting.attendees && selectedMeeting.attendees.length > 0 && (
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Attendee Register</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedMeeting.attendees.map((att, i) => (
                    <div key={i} className="text-slate-300 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                      <span>{att.name} <span className="text-slate-500">({att.organization})</span></span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Summary */}
            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1">
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wide block">Meeting Summary & Notes</span>
              <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">{selectedMeeting.discussionSummary}</p>
            </div>

            {/* Decisions */}
            {selectedMeeting.decisions && selectedMeeting.decisions.length > 0 && (
              <div className="bg-purple-950/20 border border-purple-800/40 p-3.5 rounded-xl space-y-1.5">
                <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wide block">Agreed Binding Decisions</span>
                <ul className="space-y-1 list-disc list-inside text-purple-100">
                  {selectedMeeting.decisions.map((dec, i) => (
                    <li key={i}>{dec}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Action Items */}
            {selectedMeeting.actionItems && selectedMeeting.actionItems.length > 0 && (
              <div className="bg-sky-950/20 border border-sky-800/40 p-3.5 rounded-xl space-y-2">
                <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wide block">Tracked Action Deliverables</span>
                <div className="space-y-1.5">
                  {selectedMeeting.actionItems.map((act, i) => (
                    <div key={i} className="flex items-center justify-between text-slate-200 bg-slate-950/80 p-2 rounded-lg border border-slate-800 text-xs">
                      <div>
                        <strong className="font-mono text-sky-400 mr-2">{act.itemNo}</strong>
                        <span>{act.description}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 whitespace-nowrap ml-3">
                        Lead: <strong className="text-slate-200">{act.responsible}</strong> ({act.dueDate})
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <button
                onClick={() => handlePrintMom(selectedMeeting)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Print / Export MOM
              </button>
              <button
                onClick={() => setSelectedMeeting(null)}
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
