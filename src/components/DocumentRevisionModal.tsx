import React, { useState } from 'react';
import { Project, ProjectDocument, DocumentRevision, User } from '../types';
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  X,
  Plus,
  ArrowRight,
  ShieldCheck,
  Download,
  AlertOctagon,
  Layers,
  History,
  FileSpreadsheet,
} from 'lucide-react';

interface DocumentRevisionModalProps {
  project: Project;
  document: ProjectDocument;
  currentUser: User;
  isOpen: boolean;
  onClose: () => void;
  onUpdateProject?: (updatedProject: Project, auditMessage?: string) => void;
}

export const DocumentRevisionModal: React.FC<DocumentRevisionModalProps> = ({
  project,
  document: doc,
  currentUser,
  isOpen,
  onClose,
  onUpdateProject,
}) => {
  const [showAddRevision, setShowAddRevision] = useState(false);
  const [newRevNumber, setNewRevNumber] = useState('');
  const [newComments, setNewComments] = useState('');
  const [newStatus, setNewStatus] = useState<DocumentRevision['status']>('SUBMITTED');

  if (!isOpen) return null;

  // Initialize history if missing
  const revisions: DocumentRevision[] = doc.revisionsHistory && doc.revisionsHistory.length > 0
    ? doc.revisionsHistory
    : [
        {
          id: 'rev-00',
          revNumber: doc.revision || 'Rev.00',
          submissionDate: doc.submissionDate || '2026-08-01',
          status: (doc.status === 'APPROVED' ? 'APPROVED' : doc.status === 'REJECTED' ? 'REJECTED' : 'SUBMITTED') as any,
          reviewerComments: doc.internalNotes || 'Initial submission to consultant',
          reviewedBy: 'Consultant Lead',
          reviewDate: doc.approvalDate || '2026-08-05',
          isCurrent: true,
        },
      ];

  const handleAddRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateProject || !newRevNumber.trim()) return;

    // Mark previous current revisions as superseded
    const updatedHistory: DocumentRevision[] = revisions.map((r) => ({
      ...r,
      isCurrent: false,
      status: r.status === 'APPROVED' ? 'SUPERSEDED' : r.status,
    }));

    const newRevObj: DocumentRevision = {
      id: `rev-${Date.now()}`,
      revNumber: newRevNumber.trim().toUpperCase().startsWith('REV') ? newRevNumber.trim().toUpperCase() : `Rev.${newRevNumber.trim()}`,
      submissionDate: new Date().toISOString().split('T')[0],
      status: newStatus,
      reviewerComments: newComments || 'Uploaded new engineering revision',
      reviewedBy: currentUser.name,
      reviewDate: newStatus === 'APPROVED' ? new Date().toISOString().split('T')[0] : undefined,
      isCurrent: true,
    };

    updatedHistory.unshift(newRevObj);

    const updatedDocuments = (project.documents || []).map((d) => {
      if (d.id !== doc.id) return d;
      return {
        ...d,
        revision: newRevObj.revNumber,
        status: (newRevObj.status === 'SUPERSEDED' ? 'SUBMITTED' : newRevObj.status) as any,
        lastUpdatedBy: currentUser.name,
        revisionsHistory: updatedHistory,
      };
    });

    const updatedProject: Project = {
      ...project,
      documents: updatedDocuments,
      updatedAt: new Date().toISOString(),
    };

    onUpdateProject(updatedProject, `Issued ${newRevObj.revNumber} for document: ${doc.title}`);
    setShowAddRevision(false);
    setNewRevNumber('');
    setNewComments('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 my-6 text-slate-100">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-2 bg-purple-500/10 border border-purple-500/30 text-purple-400 rounded-xl">
                <History className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-100">
                  Document Revision Control & Superseded Tracking
                </h2>
                <p className="text-xs text-slate-400">
                  {doc.category} • {doc.title}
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

        {/* Current Revision Banner */}
        <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Active Official Revision
            </span>
            <div className="flex items-center space-x-2 mt-1">
              <span className="text-lg font-bold font-mono text-emerald-400">
                {doc.revision || 'Rev.00'}
              </span>
              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded text-[10px] font-bold">
                Current Approved Master
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              const currentNum = parseInt((doc.revision || '0').replace(/\D/g, '')) || 0;
              const nextRev = `Rev.0${currentNum + 1}`;
              setNewRevNumber(nextRev);
              setShowAddRevision(true);
            }}
            className="px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl shadow transition-all flex items-center space-x-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Next Revision</span>
          </button>
        </div>

        {/* Add Revision Form */}
        {showAddRevision && (
          <form onSubmit={handleAddRevision} className="p-4 bg-purple-950/20 border border-purple-500/30 rounded-xl space-y-3">
            <div className="flex items-center justify-between border-b border-purple-500/20 pb-2">
              <h4 className="text-xs font-bold text-purple-300">Submit New Revision (e.g. Rev.01, Rev.02)</h4>
              <button
                type="button"
                onClick={() => setShowAddRevision(false)}
                className="text-slate-400 hover:text-slate-200 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Revision Number</label>
                <input
                  type="text"
                  value={newRevNumber}
                  onChange={(e) => setNewRevNumber(e.target.value)}
                  placeholder="Rev.01"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 font-mono text-xs focus:border-purple-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">Status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 text-xs focus:border-purple-500 focus:outline-none"
                >
                  <option value="SUBMITTED">Submitted for Consultant Approval</option>
                  <option value="APPROVED">Approved (Code A)</option>
                  <option value="REJECTED">Rejected / Resubmission Required (Code C)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-slate-400 font-semibold text-xs block mb-1">Revision Remarks & Changes</label>
              <textarea
                rows={2}
                value={newComments}
                onChange={(e) => setNewComments(e.target.value)}
                placeholder="e.g. Revised piping routing and pump head loss calculation per consultant comments."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 text-xs focus:border-purple-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-1">
              <button
                type="button"
                onClick={() => setShowAddRevision(false)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-lg shadow"
              >
                Publish Revision & Supersede Old Versions
              </button>
            </div>
          </form>
        )}

        {/* Revisions History Timeline */}
        <div className="space-y-2.5 max-h-80 overflow-y-auto">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Revision History & Audit Trail
          </h4>

          {revisions.map((rev) => (
            <div
              key={rev.id}
              className={`p-3.5 rounded-xl border text-xs space-y-1.5 transition-colors ${
                rev.isCurrent
                  ? 'bg-emerald-950/20 border-emerald-500/40 text-slate-100'
                  : 'bg-slate-950 border-slate-800 text-slate-400 opacity-80'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="font-mono font-bold text-sm text-slate-100">{rev.revNumber}</span>
                  {rev.isCurrent ? (
                    <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded text-[10px] font-bold">
                      CURRENT
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 bg-slate-800 text-amber-400 border border-amber-500/30 rounded text-[10px] font-bold tracking-wider">
                      SUPERSEDED ⚠️
                    </span>
                  )}
                </div>

                <span className="text-[11px] font-mono text-slate-500">
                  Submitted: {rev.submissionDate}
                </span>
              </div>

              <p className="text-xs text-slate-300">{rev.reviewerComments}</p>

              {rev.reviewedBy && (
                <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-800/80 flex items-center justify-between">
                  <span>Reviewed by {rev.reviewedBy}</span>
                  {rev.reviewDate && <span>Date: {rev.reviewDate}</span>}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end pt-2 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
