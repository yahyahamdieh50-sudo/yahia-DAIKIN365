import React from 'react';
import { Project, ProjectHealthDetails, HealthBlocker } from '../types';
import { calculateProjectHealth } from '../utils/projectHealthEngine';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  X,
  TrendingDown,
  TrendingUp,
  FileCheck,
  AlertOctagon,
  Wrench,
  Sparkles,
  ArrowRight,
  Clock,
  Activity,
  Layers,
  FileText,
  Zap,
} from 'lucide-react';

interface ProjectHealthModalProps {
  project: Project;
  isOpen: boolean;
  onClose: () => void;
  onSelectAction?: (actionText: string) => void;
}

export const ProjectHealthModal: React.FC<ProjectHealthModalProps> = ({
  project,
  isOpen,
  onClose,
  onSelectAction,
}) => {
  if (!isOpen) return null;

  const health: ProjectHealthDetails = calculateProjectHealth(project);

  const getStatusBadge = () => {
    switch (health.status) {
      case 'GREEN':
        return (
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full text-xs font-bold uppercase tracking-wider">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Healthy (Green)</span>
          </span>
        );
      case 'AMBER':
        return (
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-full text-xs font-bold uppercase tracking-wider">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Attention Required (Amber)</span>
          </span>
        );
      case 'RED':
        return (
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-full text-xs font-bold uppercase tracking-wider animate-pulse">
            <AlertOctagon className="w-3.5 h-3.5" />
            <span>Critical Risk (Red)</span>
          </span>
        );
    }
  };

  const getCategoryIcon = (cat: HealthBlocker['category']) => {
    switch (cat) {
      case 'COMMISSIONING':
        return <Wrench className="w-4 h-4 text-sky-400" />;
      case 'APPROVAL':
        return <FileCheck className="w-4 h-4 text-purple-400" />;
      case 'SCHEDULE':
        return <Clock className="w-4 h-4 text-amber-400" />;
      case 'DOCUMENT':
        return <FileText className="w-4 h-4 text-blue-400" />;
      case 'SNAG':
        return <AlertTriangle className="w-4 h-4 text-rose-400" />;
      default:
        return <Activity className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 my-6 text-slate-100">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 bg-sky-500/10 border border-sky-500/30 text-sky-400 font-mono text-[11px] font-bold rounded">
                {project.projectNumber}
              </span>
              <h2 className="text-lg font-bold text-slate-100">{project.projectName}</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Automated Project Health Diagnostic Engine & Blocker Analysis
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Score & Status Summary Banner */}
        <div
          className={`p-4 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${
            health.status === 'GREEN'
              ? 'bg-emerald-950/30 border-emerald-500/30'
              : health.status === 'AMBER'
              ? 'bg-amber-950/30 border-amber-500/30'
              : 'bg-rose-950/30 border-rose-500/30'
          }`}
        >
          <div className="flex items-center space-x-4">
            <div
              className={`w-16 h-16 rounded-2xl flex flex-col items-center justify-center font-mono font-extrabold border shadow-lg ${
                health.status === 'GREEN'
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                  : health.status === 'AMBER'
                  ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                  : 'bg-rose-500/20 border-rose-500 text-rose-300'
              }`}
            >
              <span className="text-2xl leading-none">{health.score}</span>
              <span className="text-[9px] uppercase tracking-wider text-slate-400">/ 100</span>
            </div>
            <div>
              <div className="mb-1">{getStatusBadge()}</div>
              <p className="text-xs text-slate-200 font-medium max-w-md leading-relaxed">
                {health.summary}
              </p>
            </div>
          </div>
        </div>

        {/* Key Health Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
              Progress Variance
            </span>
            <div className="flex items-center space-x-1.5">
              {health.progressVariance >= 0 ? (
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              ) : (
                <TrendingDown className="w-4 h-4 text-rose-400" />
              )}
              <span
                className={`font-mono font-bold text-sm ${
                  health.progressVariance >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {health.progressVariance >= 0 ? `+${health.progressVariance}%` : `${health.progressVariance}%`}
              </span>
            </div>
            <span className="text-[10px] text-slate-500 block mt-0.5">
              Actual: {project.overallProgress}%
            </span>
          </div>

          <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
              Pending WIR / MIR
            </span>
            <span className="font-mono font-bold text-sm text-sky-400">
              {health.pendingWIRCount} Submittals
            </span>
            <span className="text-[10px] text-slate-500 block mt-0.5">
              Awaiting consultant
            </span>
          </div>

          <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
              Open High Snags
            </span>
            <span
              className={`font-mono font-bold text-sm ${
                health.criticalSnagsCount > 0 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {health.criticalSnagsCount} Snag(s)
            </span>
            <span className="text-[10px] text-slate-500 block mt-0.5">
              High / Critical priority
            </span>
          </div>

          <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl">
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
              Handover Readiness
            </span>
            <span className="font-mono font-bold text-sm text-purple-400">
              {health.handoverReadinessPercent}%
            </span>
            <span className="text-[10px] text-slate-500 block mt-0.5">
              O&M / As-Built / TOC
            </span>
          </div>
        </div>

        {/* Why is this project Amber or Red? - Blocker Breakdown */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
              <AlertOctagon className="w-4 h-4 text-amber-400" />
              <span>Root Cause Diagnostic & Active Blockers ({health.blockers.length})</span>
            </h3>
            <span className="text-[11px] text-slate-500 font-mono">
              Auto-calculated from live project records
            </span>
          </div>

          {health.blockers.length === 0 ? (
            <div className="p-4 bg-emerald-950/20 border border-emerald-500/20 rounded-xl text-center space-y-1">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
              <p className="text-xs font-bold text-emerald-300">No Critical Blockers Found</p>
              <p className="text-[11px] text-slate-400">
                All commissioning prerequisites, document submittals, and milestone schedules are within normal operating thresholds.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {health.blockers.map((blocker) => (
                <div
                  key={blocker.id}
                  className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                    blocker.severity === 'CRITICAL'
                      ? 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                      : blocker.severity === 'HIGH'
                      ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                      : 'bg-slate-950 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-2 font-bold">
                      {getCategoryIcon(blocker.category)}
                      <span className="text-slate-100">{blocker.title}</span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                        blocker.severity === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {blocker.severity}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">{blocker.detail}</p>
                  <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                    <div className="flex items-center space-x-1 text-sky-400 font-medium">
                      <Sparkles className="w-3 h-3" />
                      <span>Recommended Action: {blocker.remedialAction}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Positive Factors */}
        {health.positiveFactors.length > 0 && (
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1.5 text-xs">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Positive Project Factors</span>
            </span>
            <ul className="list-disc list-inside text-[11px] text-slate-300 space-y-0.5">
              {health.positiveFactors.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition-colors"
          >
            Close Diagnosis
          </button>
        </div>
      </div>
    </div>
  );
};
