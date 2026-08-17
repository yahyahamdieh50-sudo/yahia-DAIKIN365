import React, { useState } from 'react';
import { Project, User } from '../types';
import {
  CheckSquare,
  Square,
  Clock,
  AlertCircle,
  Calendar,
  Zap,
  CheckCircle2,
  ListTodo,
  ChevronRight,
  UserCheck,
} from 'lucide-react';

interface TaskItem {
  id: string;
  projectId: string;
  projectNumber: string;
  projectName: string;
  title: string;
  category: 'ACTION_REQUIRED' | 'DELAY_MITIGATION' | 'COMMISSIONING' | 'DOCUMENT_APPROVAL';
  dueDate: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  isCompleted: boolean;
}

interface MyActionsTodayWidgetProps {
  projects: Project[];
  currentUser: User;
  onSelectProject: (project: Project) => void;
}

export function MyActionsTodayWidget({
  projects,
  currentUser,
  onSelectProject,
}: MyActionsTodayWidgetProps) {
  // Filter assigned projects
  const assignedProjects = projects.filter(
    (p) =>
      p.inCharge?.toLowerCase().includes(currentUser.name.toLowerCase()) ||
      p.projectManagerName?.toLowerCase().includes(currentUser.name.toLowerCase()) ||
      p.projectEngineerNames?.some((pe) => pe.toLowerCase().includes(currentUser.name.toLowerCase())) ||
      currentUser.assignedProjectIds?.includes(p.id) ||
      p.projectEngineerIds?.includes(currentUser.id) ||
      p.projectManagerId === currentUser.id
  );

  // Generate tasks dynamically from assigned projects
  const initialTasks: TaskItem[] = [];

  assignedProjects.forEach((p) => {
    if (p.nextActionToClose && p.status !== 'COMPLETED') {
      initialTasks.push({
        id: `tsk-act-${p.id}`,
        projectId: p.id,
        projectNumber: p.sorNumber || p.projectNumber,
        projectName: p.projectName,
        title: p.nextActionToClose,
        category: 'ACTION_REQUIRED',
        dueDate: p.plannedCompletionDate || 'Today',
        priority: p.status === 'DELAYED' || p.status === 'ATTENTION_REQUIRED' ? 'HIGH' : 'MEDIUM',
        isCompleted: false,
      });
    }

    p.delays?.filter((d) => d.status === 'OPEN').forEach((d) => {
      initialTasks.push({
        id: `tsk-dl-${d.id}`,
        projectId: p.id,
        projectNumber: p.sorNumber || p.projectNumber,
        projectName: p.projectName,
        title: `Mitigate Delay: ${d.title} (${d.impactDays}d impact)`,
        category: 'DELAY_MITIGATION',
        dueDate: d.dueDate || 'Today',
        priority: 'HIGH',
        isCompleted: false,
      });
    });

    p.commissioning?.filter((c) => c.overallStatus !== 'COMMISSIONED').forEach((c) => {
      initialTasks.push({
        id: `tsk-comm-${c.id}`,
        projectId: p.id,
        projectNumber: p.sorNumber || p.projectNumber,
        projectName: p.projectName,
        title: `Perform Commissioning Check: ${c.systemName}`,
        category: 'COMMISSIONING',
        dueDate: 'Today',
        priority: 'MEDIUM',
        isCompleted: false,
      });
    });
  });

  const [tasks, setTasks] = useState<TaskItem[]>(initialTasks.slice(0, 7));

  const toggleTask = (taskId: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, isCompleted: !t.isCompleted } : t))
    );
  };

  const completedCount = tasks.filter((t) => t.isCompleted).length;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-sky-500/10 border border-sky-500/20 rounded-xl text-sky-400">
            <ListTodo className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center space-x-2">
              <span>My Actions Today</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30 font-mono">
                {completedCount} / {tasks.length} Completed
              </span>
            </h3>
            <p className="text-xs text-slate-400">Daily actionable tasks derived from your assigned Daikin projects</p>
          </div>
        </div>

        <div className="text-xs font-mono font-bold text-sky-400 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800">
          {new Date().toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })}
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="p-6 text-center text-xs text-slate-400 bg-slate-950 rounded-xl border border-slate-800/60">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2 opacity-80" />
          <p className="font-bold text-slate-200">All clear for today!</p>
          <p>No critical open actions pending across your assigned projects.</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {tasks.map((task) => {
            const project = projects.find((p) => p.id === task.projectId);

            return (
              <div
                key={task.id}
                className={`p-3 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                  task.isCompleted
                    ? 'bg-slate-950/40 border-slate-800/40 opacity-60 line-through'
                    : 'bg-slate-950 border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start space-x-3 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    className="mt-0.5 text-slate-400 hover:text-sky-400 transition-colors shrink-0"
                  >
                    {task.isCompleted ? (
                      <CheckSquare className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-500" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-0.5">
                      <span className="text-[10px] font-mono font-bold text-sky-400">{task.projectNumber}</span>
                      <span className="text-[10px] text-slate-500">•</span>
                      <span className="text-[10px] text-slate-400 truncate">{task.projectName}</span>
                    </div>
                    <p className={`text-xs font-semibold ${task.isCompleted ? 'text-slate-500' : 'text-slate-200'}`}>
                      {task.title}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  {task.priority === 'HIGH' && (
                    <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                      HIGH
                    </span>
                  )}
                  {project && (
                    <button
                      type="button"
                      onClick={() => onSelectProject(project)}
                      className="p-1 text-slate-400 hover:text-sky-400 hover:bg-slate-800 rounded transition-colors"
                      title="Open Project Details"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
