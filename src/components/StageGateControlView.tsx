import React, { useState } from 'react';
import { Project, StageGate, StageGatePrerequisite, User } from '../types';
import { generateDefaultStageGates } from '../utils/projectHealthEngine';
import {
  CheckCircle2,
  Lock,
  AlertTriangle,
  Clock,
  ShieldCheck,
  ChevronRight,
  Sparkles,
  FileCheck,
  Wrench,
  KeyRound,
  FileText,
  Check,
  AlertOctagon,
} from 'lucide-react';

interface StageGateControlViewProps {
  project: Project;
  currentUser: User;
  onUpdateProject?: (updatedProject: Project, auditMessage?: string) => void;
}

export const StageGateControlView: React.FC<StageGateControlViewProps> = ({
  project,
  currentUser,
  onUpdateProject,
}) => {
  const stageGates: StageGate[] = project.stageGates && project.stageGates.length > 0
    ? project.stageGates
    : generateDefaultStageGates(project);

  const [selectedGateId, setSelectedGateId] = useState<string>(stageGates[0]?.id || 'gate-1');
  const [signOffModalGate, setSignOffModalGate] = useState<StageGate | null>(null);
  const [signOffRemarks, setSignOffRemarks] = useState('');
  const [isSigning, setIsSigning] = useState(false);

  const currentGate = stageGates.find((g) => g.id === selectedGateId) || stageGates[0];

  const handleTogglePrerequisite = (gateId: string, prereqId: string) => {
    if (!onUpdateProject) return;

    const updatedGates = stageGates.map((gate) => {
      if (gate.id !== gateId) return gate;
      const updatedPrereqs = gate.prerequisites.map((p) => {
        if (p.id !== prereqId) return p;
        const newSatisfied = !p.satisfied;
        return {
          ...p,
          satisfied: newSatisfied,
          verifiedBy: newSatisfied ? currentUser.name : undefined,
          verifiedAt: newSatisfied ? new Date().toISOString() : undefined,
        };
      });

      // Recalculate gate status
      const allMandatoryPassed = updatedPrereqs.filter((p) => p.mandatory).every((p) => p.satisfied);
      let newStatus: StageGate['status'] = gate.status;
      if (allMandatoryPassed) {
        newStatus = 'PASSED';
      } else {
        newStatus = 'IN_PROGRESS';
      }

      return {
        ...gate,
        prerequisites: updatedPrereqs,
        status: newStatus,
        passedDate: allMandatoryPassed ? new Date().toISOString().split('T')[0] : undefined,
        passedBy: allMandatoryPassed ? currentUser.name : undefined,
      };
    });

    const updatedProject: Project = {
      ...project,
      stageGates: updatedGates,
      updatedAt: new Date().toISOString(),
    };

    onUpdateProject(updatedProject, `Updated Stage Gate [${currentGate.name}] prerequisites`);
  };

  const handleExecuteSignOff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!signOffModalGate || !onUpdateProject) return;

    setIsSigning(true);
    const tokenHash = `DAIKIN-SIG-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const updatedGates = stageGates.map((gate) => {
      if (gate.id !== signOffModalGate.id) return gate;
      return {
        ...gate,
        status: 'PASSED' as const,
        passedDate: new Date().toISOString().split('T')[0],
        passedBy: currentUser.name,
        remarks: signOffRemarks || undefined,
        signOff: {
          id: `sig-${Date.now()}`,
          signType: currentUser.role === 'PROJECT_MANAGER' ? ('APPROVED_BY' as const) : ('CHECKED_BY' as const),
          signerName: currentUser.name,
          signerEmail: currentUser.email,
          signerRole: currentUser.title || currentUser.role,
          signedAt: new Date().toISOString(),
          tokenCertificate: tokenHash,
          comments: signOffRemarks,
        },
      };
    });

    const updatedProject: Project = {
      ...project,
      stageGates: updatedGates,
      updatedAt: new Date().toISOString(),
    };

    onUpdateProject(updatedProject, `Digitally Signed Off Stage Gate: ${signOffModalGate.name}`);
    setIsSigning(false);
    setSignOffModalGate(null);
    setSignOffRemarks('');
  };

  const getGateStatusColor = (status: StageGate['status']) => {
    switch (status) {
      case 'PASSED':
        return 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400';
      case 'IN_PROGRESS':
        return 'bg-sky-500/10 border-sky-500/40 text-sky-400';
      case 'BLOCKED':
        return 'bg-rose-500/10 border-rose-500/40 text-rose-400';
      case 'LOCKED':
      default:
        return 'bg-slate-900 border-slate-800 text-slate-500';
    }
  };

  const getGateStatusBadge = (status: StageGate['status']) => {
    switch (status) {
      case 'PASSED':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            <Check className="w-3 h-3" />
            <span>Passed</span>
          </span>
        );
      case 'IN_PROGRESS':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
            <Clock className="w-3 h-3" />
            <span>In Progress</span>
          </span>
        );
      case 'BLOCKED':
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
            <AlertOctagon className="w-3 h-3" />
            <span>Blocked</span>
          </span>
        );
      case 'LOCKED':
      default:
        return (
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
            <Lock className="w-3 h-3" />
            <span>Locked</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Workflow Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-base font-bold text-slate-100 flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-sky-400" />
            <span>Stage Gate Control & Quality Workflow</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Strict Engineering Gate Enforcement: Engineering → Approvals → Procurement → Delivery → Installation → T&C → Snagging → Handover
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs font-mono text-slate-400">
            Gates Passed:{' '}
            <strong className="text-emerald-400 font-bold">
              {stageGates.filter((g) => g.status === 'PASSED').length} / {stageGates.length}
            </strong>
          </span>
        </div>
      </div>

      {/* Visual Pipeline Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {stageGates.map((gate, idx) => {
          const isSelected = gate.id === selectedGateId;
          return (
            <button
              key={gate.id}
              onClick={() => setSelectedGateId(gate.id)}
              className={`p-3 rounded-xl border text-left transition-all relative overflow-hidden flex flex-col justify-between ${
                isSelected
                  ? 'border-sky-500 bg-sky-950/40 shadow-lg shadow-sky-950/50'
                  : getGateStatusColor(gate.status)
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono font-bold text-slate-400">
                  Gate {idx + 1}
                </span>
                {gate.status === 'PASSED' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : gate.status === 'BLOCKED' ? (
                  <AlertOctagon className="w-3.5 h-3.5 text-rose-400" />
                ) : gate.status === 'IN_PROGRESS' ? (
                  <Clock className="w-3.5 h-3.5 text-sky-400" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                )}
              </div>
              <div>
                <p className="font-bold text-xs text-slate-100 truncate">{gate.name}</p>
                <div className="mt-1.5">{getGateStatusBadge(gate.status)}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Gate Details & Prerequisite Verification */}
      {currentGate && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 bg-sky-500/10 border border-sky-500/30 text-sky-400 text-[10px] font-mono font-bold rounded">
                  Gate {currentGate.order}: {currentGate.name}
                </span>
                <h4 className="text-sm font-bold text-slate-100">Mandatory Prerequisites Checklist</h4>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                All mandatory criteria must be verified and satisfied before advancing to downstream stages.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              {currentGate.signOff ? (
                <div className="p-2 bg-emerald-950/60 border border-emerald-500/40 rounded-xl text-xs text-emerald-300 flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <div>
                    <span className="font-bold block">Digitally Signed by {currentGate.signOff.signerName}</span>
                    <span className="text-[10px] font-mono text-emerald-400/80">
                      Token: {currentGate.signOff.tokenCertificate}
                    </span>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSignOffModalGate(currentGate)}
                  className="px-3.5 py-2 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white text-xs font-bold rounded-xl shadow transition-all flex items-center space-x-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Digital Sign-Off Gate</span>
                </button>
              )}
            </div>
          </div>

          {/* Prerequisite List */}
          <div className="space-y-2.5">
            {currentGate.prerequisites.map((prereq) => (
              <div
                key={prereq.id}
                className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 text-xs transition-colors ${
                  prereq.satisfied
                    ? 'bg-emerald-950/20 border-emerald-500/30 text-slate-200'
                    : prereq.mandatory
                    ? 'bg-slate-950 border-rose-500/30 text-slate-300'
                    : 'bg-slate-950 border-slate-800 text-slate-300'
                }`}
              >
                <div className="flex items-start space-x-3">
                  <input
                    type="checkbox"
                    checked={prereq.satisfied}
                    onChange={() => handleTogglePrerequisite(currentGate.id, prereq.id)}
                    className="mt-0.5 w-4 h-4 text-sky-600 rounded bg-slate-900 border-slate-700 focus:ring-sky-500"
                  />
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className={`font-bold ${prereq.satisfied ? 'text-emerald-300' : 'text-slate-100'}`}>
                        {prereq.name}
                      </span>
                      {prereq.mandatory && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-rose-500/10 text-rose-400 border border-rose-500/30">
                          Mandatory
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{prereq.description}</p>
                    {prereq.verifiedBy && (
                      <p className="text-[10px] text-slate-500 font-mono mt-1">
                        Verified by {prereq.verifiedBy} on{' '}
                        {new Date(prereq.verifiedAt || '').toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleTogglePrerequisite(currentGate.id, prereq.id)}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[10px] transition-colors shrink-0 ${
                    prereq.satisfied
                      ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {prereq.satisfied ? 'Satisfied ✓' : 'Mark Complete'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Digital Sign-off Modal */}
      {signOffModalGate && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-sky-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-sky-400" />
                <h3 className="text-sm font-bold text-slate-100 uppercase">
                  Digital Sign-Off: {signOffModalGate.name}
                </h3>
              </div>
              <button
                onClick={() => setSignOffModalGate(null)}
                className="text-slate-400 hover:text-slate-200 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-sky-950/40 border border-sky-500/30 rounded-xl text-xs space-y-1 text-slate-300">
              <p className="font-bold text-sky-300">Signer Identity:</p>
              <p>Name: {currentUser.name}</p>
              <p>Role: {currentUser.title || currentUser.role}</p>
              <p>Email: {currentUser.email}</p>
              <p className="text-[10px] text-slate-400 font-mono">
                Timestamp: {new Date().toISOString()}
              </p>
            </div>

            <form onSubmit={handleExecuteSignOff} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Review & Approval Remarks
                </label>
                <textarea
                  rows={3}
                  value={signOffRemarks}
                  onChange={(e) => setSignOffRemarks(e.target.value)}
                  placeholder="e.g. All mandatory criteria inspected and verified compliant with Daikin QA/QC standards."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSignOffModalGate(null)}
                  className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSigning}
                  className="flex-1 py-2 bg-[#0073e6] hover:bg-[#005bb5] text-white text-xs font-bold rounded-xl transition-all shadow flex items-center justify-center space-x-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{isSigning ? 'Signing...' : 'Sign & Approve Gate'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
