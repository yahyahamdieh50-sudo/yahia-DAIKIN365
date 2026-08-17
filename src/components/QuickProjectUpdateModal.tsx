import React, { useState } from 'react';
import { Project, ProjectStatus, User } from '../types';
import {
  Zap,
  X,
  CheckCircle2,
  Clock,
  AlertTriangle,
  AlertCircle,
  Sparkles,
  Calendar,
  UserCheck,
  MessageSquare,
  Lock,
  Users,
} from 'lucide-react';

interface QuickProjectUpdateModalProps {
  isOpen: boolean;
  project: Project | null;
  currentUser?: User | null;
  onClose: () => void;
  onSave: (updatedProject: Project) => void;
}

const PRESET_REMARKS = [
  'Awaiting client approval',
  'Material under procurement',
  'Work permit pending',
  'Shutdown approval pending',
  'Installation ongoing on site',
  'Testing & commissioning pending',
  'Water quality not acceptable',
  'Awaiting consultant inspection',
  'Snag rectification ongoing',
  'Handover documentation pending',
];

export function QuickProjectUpdateModal({
  isOpen,
  project,
  currentUser,
  onClose,
  onSave,
}: QuickProjectUpdateModalProps) {
  const [progress, setProgress] = useState(project?.overallProgress || 0);
  const [status, setStatus] = useState<ProjectStatus>(project?.status || 'ON_TRACK');
  const [nextAction, setNextAction] = useState(project?.nextActionToClose || '');
  const [blockerCategory, setBlockerCategory] = useState(project?.blockerCategory || 'None');
  const [remarks, setRemarks] = useState(project?.whyPendingDetails || '');
  const [expectedDate, setExpectedDate] = useState(project?.plannedCompletionDate || '');
  const [visibility, setVisibility] = useState<'TEAM' | 'ONLY_ME'>('ONLY_ME');

  const handleApplyPresetRemark = (chip: string) => {
    if (nextAction.includes(chip) || remarks.includes(chip)) return;
    setNextAction((prev) => (prev ? `${prev} | ${chip}` : chip));
  };

  const handleApplyStatusPreset = (newStatus: ProjectStatus) => {
    setStatus(newStatus);
    if (newStatus === 'COMPLETED') setProgress(100);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const submittedByName = currentUser?.name || 'Daikin Engineer';
    const submittedByEmail = currentUser?.email || 'engineer@daikinmea.com';

    const updated: Project = {
      ...project,
      overallProgress: progress,
      status,
      nextActionToClose: nextAction,
      blockerCategory,
      whyPendingDetails: remarks,
      plannedCompletionDate: expectedDate,
      updatedAt: new Date().toISOString(),
      updates: [
        {
          id: `up-quick-${Date.now()}`,
          date: new Date().toISOString().slice(0, 10),
          overallPercentage: progress,
          completedActivities: [nextAction || 'Quick status update'],
          currentActivities: [remarks || 'Site execution'],
          upcomingActivities: ['Testing & Commissioning'],
          generalRemarks: remarks,
          submittedBy: submittedByName,
          createdByEmail: submittedByEmail,
          visibility,
          isPersonalNote: visibility === 'ONLY_ME',
          status: 'APPROVED',
          isQrVisible: visibility === 'TEAM',
        },
        ...project.updates,
      ],
    };

    onSave(updated);
    onClose();
  };

  if (!isOpen || !project) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
              <Zap className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 flex items-center space-x-2">
                <span>Quick Project Progress Update</span>
              </h2>
              <p className="text-xs text-sky-400 font-semibold font-mono">
                {project.projectName} ({project.sorNumber || project.projectNumber})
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

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Quick One-Click Status Preset Buttons */}
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-2">1-Click Status Quick Presets</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => handleApplyStatusPreset('ON_TRACK')}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center space-x-1.5 ${
                  status === 'ON_TRACK'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-lg shadow-emerald-500/10'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>On Track</span>
              </button>

              <button
                type="button"
                onClick={() => handleApplyStatusPreset('ATTENTION_REQUIRED')}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center space-x-1.5 ${
                  status === 'ATTENTION_REQUIRED'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-lg shadow-amber-500/10'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                <span>Attention</span>
              </button>

              <button
                type="button"
                onClick={() => handleApplyStatusPreset('DELAYED')}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center space-x-1.5 ${
                  status === 'DELAYED'
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/50 shadow-lg shadow-rose-500/10'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-rose-400" />
                <span>Delayed</span>
              </button>

              <button
                type="button"
                onClick={() => handleApplyStatusPreset('COMPLETED')}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center space-x-1.5 ${
                  status === 'COMPLETED'
                    ? 'bg-sky-500/20 text-sky-300 border-sky-500/50 shadow-lg shadow-sky-500/10'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                <span>Completed</span>
              </button>
            </div>
          </div>

          {/* Progress Slider */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-bold text-slate-300">Overall Physical Progress %</label>
              <span className="text-sm font-bold font-mono text-sky-400">{progress}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={progress}
              onChange={(e) => setProgress(parseInt(e.target.value, 10))}
              className="w-full h-2 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-sky-500"
            />
          </div>

          {/* Next Action & Blocker */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Blocker Category</label>
              <select
                value={blockerCategory}
                onChange={(e) => setBlockerCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
              >
                <option value="None">None / Clear Path</option>
                <option value="CLIENT">CLIENT</option>
                <option value="CONSULTANT">CONSULTANT</option>
                <option value="DAIKIN">DAIKIN</option>
                <option value="SUBCONTRACTOR">SUBCONTRACTOR</option>
                <option value="MATERIAL">MATERIAL</option>
                <option value="SHUTDOWN">SHUTDOWN PERMIT</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Expected Completion</label>
              <input
                type="date"
                value={expectedDate}
                onChange={(e) => setExpectedDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500 font-mono"
              />
            </div>
          </div>

          {/* Smart Remark Chips */}
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1.5">Smart Remark Chips (Click to append)</label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_REMARKS.map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleApplyPresetRemark(chip)}
                  className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-medium text-slate-300 hover:border-sky-500 hover:text-sky-300 transition-colors"
                >
                  + {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Text Remarks */}
          <div>
            <label className="text-xs font-bold text-slate-300 block mb-1">Next Action / Site Remarks</label>
            <textarea
              value={nextAction}
              onChange={(e) => setNextAction(e.target.value)}
              rows={3}
              placeholder="e.g. Chiller commissioning scheduled following water quality test approval..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
            />
          </div>

          {/* Visibility / Privacy Option */}
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
            <label className="text-xs font-bold text-slate-300 block">
              Note / Update Visibility:
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setVisibility('ONLY_ME')}
                className={`px-3 py-2 rounded-xl font-bold border transition-all flex items-center justify-center space-x-2 ${
                  visibility === 'ONLY_ME'
                    ? 'bg-purple-500/20 text-purple-300 border-purple-500/50 shadow-md shadow-purple-500/10'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
                }`}
              >
                <Lock className="w-3.5 h-3.5 text-purple-400" />
                <span>Only Me (Personal Note)</span>
              </button>

              <button
                type="button"
                onClick={() => setVisibility('TEAM')}
                className={`px-3 py-2 rounded-xl font-bold border transition-all flex items-center justify-center space-x-2 ${
                  visibility === 'TEAM'
                    ? 'bg-sky-500/20 text-sky-300 border-sky-500/50 shadow-md shadow-sky-500/10'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-sky-400" />
                <span>Project Team (Shared)</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 italic">
              {visibility === 'ONLY_ME'
                ? '🔒 Personal notes are private and visible ONLY on your account.'
                : '👥 Shared project updates will be visible to all assigned project team members.'}
            </p>
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end space-x-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-sky-600/20 transition-all flex items-center space-x-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save Update Instantly</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
