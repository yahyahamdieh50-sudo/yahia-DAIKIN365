import React, { useState } from 'react';
import { Project, User, SubcontractorScorecard } from '../types';
import { INITIAL_SUBCONTRACTOR_SCORECARDS } from '../data/registersSeedData';
import {
  Award,
  Search,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  ShieldCheck,
  FileCheck2,
  Clock,
  Zap,
  Building,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

interface SubcontractorScorecardViewProps {
  project?: Project;
  currentUser: User;
}

export const SubcontractorScorecardView: React.FC<SubcontractorScorecardViewProps> = ({
  project,
  currentUser,
}) => {
  const [scorecards, setScorecards] = useState<SubcontractorScorecard[]>(INITIAL_SUBCONTRACTOR_SCORECARDS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedScorecard, setSelectedScorecard] = useState<SubcontractorScorecard | null>(null);

  const filteredScorecards = scorecards.filter(s => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        s.subcontractorName.toLowerCase().includes(q) ||
        s.projectsInvolved.some(p => p.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const getGradeBadge = (grade: string) => {
    switch (grade) {
      case 'A':
        return <span className="px-3 py-1 rounded-xl text-xs font-black bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">Grade A (Preferred)</span>;
      case 'B':
        return <span className="px-3 py-1 rounded-xl text-xs font-black bg-sky-500/10 text-sky-400 border border-sky-500/30">Grade B (Satisfactory)</span>;
      case 'C':
        return <span className="px-3 py-1 rounded-xl text-xs font-black bg-amber-500/10 text-amber-400 border border-amber-500/30">Grade C (Conditional)</span>;
      default:
        return <span className="px-3 py-1 rounded-xl text-xs font-black bg-rose-500/10 text-rose-400 border border-rose-500/30">Grade D (Under Review)</span>;
    }
  };

  const getScoreBar = (score: number) => {
    const color =
      score >= 90 ? 'bg-emerald-500' :
      score >= 80 ? 'bg-sky-500' :
      score >= 70 ? 'bg-amber-500' : 'bg-rose-500';

    return (
      <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${score}%` }} />
      </div>
    );
  };

  return (
    <div className="space-y-6" id="subcontractor-scorecard-container">
      {/* Header Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <Award className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  Subcontractor Performance Scorecard
                  <span className="text-xs font-normal text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">
                    Real Site Metrics & T&C Ratings
                  </span>
                </h2>
                <p className="text-xs text-slate-400">
                  Calculated performance ratings across Schedule, Quality (NCRs/Snags), HSE Hours, Documentation, and T&C execution.
                </p>
              </div>
            </div>
          </div>

          <div className="relative min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search subcontractor..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg pl-8 pr-3 py-1.5 focus:outline-none focus:border-amber-500 placeholder:text-slate-600"
            />
          </div>
        </div>
      </div>

      {/* Scorecards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredScorecards.map(sub => (
          <div
            key={sub.subcontractorName}
            onClick={() => setSelectedScorecard(sub)}
            className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 space-y-4 shadow-lg hover:shadow-xl transition-all cursor-pointer group"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-extrabold text-base text-slate-100 group-hover:text-amber-300 transition-colors">
                  {sub.subcontractorName}
                </h3>
                <div className="flex items-center space-x-1 text-xs text-slate-400 mt-0.5">
                  <Building className="w-3 h-3 text-slate-500" />
                  <span>Projects: {sub.projectsInvolved.join(', ')}</span>
                </div>
              </div>
              {getGradeBadge(sub.grade)}
            </div>

            {/* Overall Rating Hero */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Overall Rating</span>
                <span className="text-2xl font-black font-mono text-amber-400">{sub.overallRating.toFixed(1)}</span>
                <span className="text-xs text-slate-500 font-semibold"> / 100</span>
              </div>
              <div className="text-right text-xs">
                <span className="text-[10px] text-slate-500 uppercase block">Incident-Free</span>
                <span className="font-mono font-bold text-emerald-400">{sub.incidentFreeHours.toLocaleString()} hrs</span>
              </div>
            </div>

            {/* Metric Bars */}
            <div className="space-y-2 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between text-slate-300">
                  <span>Schedule Adherence</span>
                  <span className="font-mono font-semibold">{sub.scheduleScore}%</span>
                </div>
                {getScoreBar(sub.scheduleScore)}
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-slate-300">
                  <span>Quality & Snags</span>
                  <span className="font-mono font-semibold">{sub.qualityScore}% ({sub.snagsCount} snags)</span>
                </div>
                {getScoreBar(sub.qualityScore)}
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-slate-300">
                  <span>Testing & Commissioning (T&C)</span>
                  <span className="font-mono font-semibold">{sub.tcScore}%</span>
                </div>
                {getScoreBar(sub.tcScore)}
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-slate-300">
                  <span>Documentation & Submittals</span>
                  <span className="font-mono font-semibold">{sub.documentationScore}%</span>
                </div>
                {getScoreBar(sub.documentationScore)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
