import React, { useState } from 'react';
import { Project, User } from '../types';
import {
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  Activity,
  Milestone as MilestoneIcon,
  ChevronRight,
  Flame,
} from 'lucide-react';

interface BaselineVsForecastScheduleWidgetProps {
  project: Project;
  currentUser: User;
  onUpdateProject: (updated: Project) => void;
}

export const BaselineVsForecastScheduleWidget: React.FC<BaselineVsForecastScheduleWidgetProps> = ({
  project,
  currentUser,
  onUpdateProject,
}) => {
  const baselineStart = project.baselineStartDate || project.startDate || '2026-01-15';
  const baselineFinish = project.baselineFinishDate || project.targetEndDate || '2026-08-20';
  const forecastStart = project.currentForecastStartDate || project.startDate || '2026-01-15';
  const forecastFinish = project.currentForecastFinishDate || project.targetEndDate || '2026-09-02';

  // Calculate difference
  const baselineDays = Math.max(1, Math.round((new Date(baselineFinish).getTime() - new Date(baselineStart).getTime()) / (1000 * 60 * 60 * 24)));
  const forecastDays = Math.max(1, Math.round((new Date(forecastFinish).getTime() - new Date(forecastStart).getTime()) / (1000 * 60 * 60 * 24)));
  const varianceDays = typeof project.scheduleVarianceDays === 'number' ? project.scheduleVarianceDays : Math.round((new Date(forecastFinish).getTime() - new Date(baselineFinish).getTime()) / (1000 * 60 * 60 * 24));

  const [isEditing, setIsEditing] = useState(false);
  const [editForecastFinish, setEditForecastFinish] = useState(forecastFinish);
  const [editCriticalPath, setEditCriticalPath] = useState(project.criticalPathActivity || 'Chilled Water Flushing & BMS Integration');

  const handleSaveForecast = (e: React.FormEvent) => {
    e.preventDefault();
    const newVariance = Math.round((new Date(editForecastFinish).getTime() - new Date(baselineFinish).getTime()) / (1000 * 60 * 60 * 24));

    onUpdateProject({
      ...project,
      currentForecastFinishDate: editForecastFinish,
      scheduleVarianceDays: newVariance,
      criticalPathActivity: editCriticalPath,
      updatedAt: new Date().toISOString(),
    });

    setIsEditing(false);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-5" id="baseline-schedule-widget">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <span className="p-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
            <Calendar className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
              Baseline vs. Current Forecast Schedule
              <span className="text-xs font-normal text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">
                Time Variance Engine
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Tracking approved baseline contractual timeline against real-time site forecast finish date.
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsEditing(!isEditing)}
          className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700 transition-colors self-start sm:self-auto cursor-pointer"
        >
          {isEditing ? 'Cancel Edit' : 'Adjust Forecast'}
        </button>
      </div>

      {/* Comparison Visual Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Baseline Card */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Approved Baseline</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300">Contractual</span>
          </div>
          <div className="space-y-1 pt-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Baseline Start:</span>
              <span className="font-mono text-slate-300">{baselineStart}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Baseline Finish:</span>
              <span className="font-mono font-bold text-slate-100">{baselineFinish}</span>
            </div>
            <div className="flex justify-between text-xs pt-1 border-t border-slate-800/80">
              <span className="text-slate-500">Duration:</span>
              <span className="font-mono text-slate-400">{baselineDays} Days</span>
            </div>
          </div>
        </div>

        {/* Current Forecast Card */}
        <div className="bg-slate-950/70 border border-sky-900/40 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-sky-400 uppercase tracking-wider">Current Forecast</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-950 text-sky-300 border border-sky-800">Dynamic</span>
          </div>
          <div className="space-y-1 pt-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Forecast Start:</span>
              <span className="font-mono text-slate-300">{forecastStart}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Forecast Finish:</span>
              <span className="font-mono font-bold text-sky-300">{forecastFinish}</span>
            </div>
            <div className="flex justify-between text-xs pt-1 border-t border-slate-800/80">
              <span className="text-slate-500">Duration:</span>
              <span className="font-mono text-slate-400">{forecastDays} Days</span>
            </div>
          </div>
        </div>

        {/* Variance Card */}
        <div className={`border rounded-xl p-4 space-y-2 ${
          varianceDays > 0
            ? 'bg-rose-950/20 border-rose-900/50'
            : varianceDays < 0
            ? 'bg-emerald-950/20 border-emerald-900/50'
            : 'bg-slate-950/70 border-slate-800'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Schedule Variance</span>
            {varianceDays > 0 ? (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950 text-rose-300 border border-rose-800">Delayed</span>
            ) : varianceDays < 0 ? (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">Ahead</span>
            ) : (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-400">On Time</span>
            )}
          </div>
          <div className="pt-1">
            <div className="text-2xl font-black font-mono flex items-baseline gap-1">
              <span className={varianceDays > 0 ? 'text-rose-400' : varianceDays < 0 ? 'text-emerald-400' : 'text-slate-200'}>
                {varianceDays > 0 ? `+${varianceDays}` : varianceDays}
              </span>
              <span className="text-xs font-normal text-slate-400">Days Delta</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {varianceDays > 0
                ? `${varianceDays} calendar days behind contractual baseline finish.`
                : varianceDays < 0
                ? `${Math.abs(varianceDays)} calendar days ahead of schedule.`
                : 'Pacing exactly to baseline contractual dates.'}
            </p>
          </div>
        </div>
      </div>

      {/* Critical Path Callout */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2.5">
          <span className="p-1.5 rounded-lg bg-orange-500/10 text-orange-400 border border-orange-500/20">
            <Flame className="w-4 h-4" />
          </span>
          <div>
            <span className="text-[10px] font-bold text-orange-400 uppercase tracking-wider block">Critical Path Driving Completion</span>
            <span className="font-semibold text-slate-200">{project.criticalPathActivity || 'Chilled Water Flushing & BMS Integration'}</span>
          </div>
        </div>
      </div>

      {/* Edit Forecast Form */}
      {isEditing && (
        <form onSubmit={handleSaveForecast} className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Updated Forecast Finish Date</label>
              <input
                type="date"
                required
                value={editForecastFinish}
                onChange={e => setEditForecastFinish(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-slate-100 rounded-lg px-3 py-1.5 focus:outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Critical Path Activity</label>
              <input
                type="text"
                required
                value={editCriticalPath}
                onChange={e => setEditCriticalPath(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-slate-100 rounded-lg px-3 py-1.5 focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>
          <div className="flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold"
            >
              Save Schedule Forecast
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
