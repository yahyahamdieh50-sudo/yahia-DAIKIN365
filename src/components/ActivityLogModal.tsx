import React, { useState, useMemo } from 'react';
import { ActivityLog } from '../types';
import {
  History,
  X,
  Cpu,
  Search,
  ArrowRight,
  UserCheck,
  Tag,
  Clock,
  Filter,
  Wrench,
  ShieldCheck,
  CheckCircle2,
  ListFilter,
} from 'lucide-react';

interface ActivityLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  logs: ActivityLog[];
}

export function ActivityLogModal({ isOpen, onClose, logs }: ActivityLogModalProps) {
  const [activeTab, setActiveTab] = useState<'ALL' | 'EQUIPMENT' | 'PROJECT' | 'SECURITY'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [techOnlyFilter, setTechOnlyFilter] = useState(false);

  // Helper to identify if a log is equipment-related
  const isEquipmentLog = (log: ActivityLog) => {
    if (log.category === 'EQUIPMENT' || log.equipmentTag) return true;
    const actionUpper = log.action.toUpperCase();
    const detailsUpper = log.details.toUpperCase();
    return (
      actionUpper.includes('EQUIPMENT') ||
      actionUpper.includes('CHILLER') ||
      actionUpper.includes('AHU') ||
      actionUpper.includes('FAHU') ||
      detailsUpper.includes('FIELD TECH') ||
      detailsUpper.includes('SERIAL') ||
      detailsUpper.includes('COMMISSIONED')
    );
  };

  // Helper to check if log is from field technician / engineer
  const isFieldTechLog = (log: ActivityLog) => {
    const roleUpper = (log.userRole || '').toUpperCase();
    const detailsUpper = log.details.toUpperCase();
    return (
      roleUpper.includes('ENGINEER') ||
      roleUpper.includes('TECHNICIAN') ||
      detailsUpper.includes('FIELD TECH') ||
      detailsUpper.includes('FIELD TECHNICIAN')
    );
  };

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      // Filter by category tab
      if (activeTab === 'EQUIPMENT' && !isEquipmentLog(log)) return false;
      if (activeTab === 'PROJECT' && (log.category === 'EQUIPMENT' || log.category === 'SECURITY')) return false;
      if (activeTab === 'SECURITY' && log.category !== 'SECURITY' && !log.action.includes('SECURITY') && !log.action.includes('AUTH')) return false;

      // Field Tech filter toggle
      if (techOnlyFilter && !isFieldTechLog(log)) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTag = log.equipmentTag?.toLowerCase().includes(q);
        const matchesField = log.fieldName?.toLowerCase().includes(q);
        const matchesUser = log.userName.toLowerCase().includes(q) || log.userEmail.toLowerCase().includes(q);
        const matchesAction = log.action.toLowerCase().includes(q);
        const matchesDetails = log.details.toLowerCase().includes(q);
        const matchesProject = log.projectName?.toLowerCase().includes(q);
        const matchesPrev = log.previousValue?.toLowerCase().includes(q);
        const matchesNew = log.newValue?.toLowerCase().includes(q);

        return (
          matchesTag ||
          matchesField ||
          matchesUser ||
          matchesAction ||
          matchesDetails ||
          matchesProject ||
          matchesPrev ||
          matchesNew
        );
      }

      return true;
    });
  }, [logs, activeTab, searchQuery, techOnlyFilter]);

  // Statistics counters
  const equipmentLogsCount = useMemo(() => logs.filter(isEquipmentLog).length, [logs]);
  const fieldTechLogsCount = useMemo(() => logs.filter(isFieldTechLog).length, [logs]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-4xl w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="p-2 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-400">
              <History className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <span className="text-base font-bold text-slate-100">
                  System Immutable Activity Audit History
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> OWASP Audit Compliant
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Tracks all field technician modifications, serial registrations, status changes, and user authorization timestamps.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Audit Statistics & Quick Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-2.5 bg-slate-950/60 border border-slate-800 rounded-xl flex items-center space-x-3 rtl:space-x-reverse">
            <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
              <ListFilter className="w-4 h-4" />
            </div>
            <div>
              <div className="text-slate-400 text-[10px] font-medium">Total Activity Logs</div>
              <div className="text-slate-100 font-bold text-sm">{logs.length} Records</div>
            </div>
          </div>

          <div className="p-2.5 bg-sky-950/30 border border-sky-800/50 rounded-xl flex items-center space-x-3 rtl:space-x-reverse">
            <div className="p-2 bg-sky-500/10 text-sky-400 rounded-lg">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sky-300 text-[10px] font-medium">Equipment Updates</div>
              <div className="text-sky-100 font-bold text-sm">{equipmentLogsCount} Audits</div>
            </div>
          </div>

          <div className="p-2.5 bg-emerald-950/30 border border-emerald-800/50 rounded-xl flex items-center space-x-3 rtl:space-x-reverse">
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <div className="text-emerald-300 text-[10px] font-medium">Field Technician Logins</div>
              <div className="text-emerald-100 font-bold text-sm">{fieldTechLogsCount} Actions</div>
            </div>
          </div>

          <div className="p-2.5 bg-amber-950/30 border border-amber-800/50 rounded-xl flex items-center space-x-3 rtl:space-x-reverse">
            <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <div className="text-amber-300 text-[10px] font-medium">Audit Integrity</div>
              <div className="text-amber-100 font-bold text-sm">Real-time Encrypted</div>
            </div>
          </div>
        </div>

        {/* Filter Bar & Tabs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
          {/* Category Tabs */}
          <div className="flex items-center space-x-1 rtl:space-x-reverse bg-slate-950 p-1 border border-slate-800 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setActiveTab('ALL')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'ALL'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              All Logs ({logs.length})
            </button>
            <button
              onClick={() => setActiveTab('EQUIPMENT')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center space-x-1.5 rtl:space-x-reverse ${
                activeTab === 'EQUIPMENT'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 text-sky-300" />
              <span>Equipment & Field Tech ({equipmentLogsCount})</span>
            </button>
            <button
              onClick={() => setActiveTab('PROJECT')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'PROJECT'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              Project Logs
            </button>
            <button
              onClick={() => setActiveTab('SECURITY')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'SECURITY'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              Security
            </button>
          </div>

          {/* Search Box */}
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 rtl:right-3 rtl:left-auto" />
            <input
              type="text"
              placeholder="Search tag (e.g. CH-01), tech name, serial..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs pl-8 pr-3 py-1.5 rounded-xl focus:outline-none focus:border-sky-500 placeholder-slate-500"
            />
          </div>

          {/* Toggle Field Tech Only */}
          <button
            onClick={() => setTechOnlyFilter(!techOnlyFilter)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center space-x-1.5 rtl:space-x-reverse transition ${
              techOnlyFilter
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Field Techs Only</span>
          </button>
        </div>

        {/* Log Entries Container */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1 pt-1 min-h-[300px]">
          {filteredLogs.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs space-y-2">
              <Filter className="w-8 h-8 mx-auto text-slate-600 stroke-[1.5]" />
              <p className="font-semibold text-slate-400">No activity log entries match your filter criteria.</p>
              <p className="text-[11px]">Try clearing search keywords or switching category tabs.</p>
            </div>
          ) : (
            filteredLogs.map((log) => {
              const isEq = isEquipmentLog(log);
              const formattedAction = log.action.replace(/_/g, ' ');

              return (
                <div
                  key={log.id}
                  className={`p-4 rounded-xl border transition space-y-2 text-xs ${
                    isEq
                      ? 'bg-slate-950/90 border-sky-900/60 hover:border-sky-500/60 shadow-lg shadow-sky-950/20'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {/* Top Header: Timestamp & Technician Identity */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-slate-400 border-b border-slate-800/80 pb-2">
                    <div className="flex items-center space-x-2 rtl:space-x-reverse font-mono text-[11px]">
                      <Clock className="w-3.5 h-3.5 text-sky-400" />
                      <span className="text-sky-400 font-bold">{log.timestamp}</span>
                    </div>

                    <div className="flex items-center space-x-2 rtl:space-x-reverse text-[11px]">
                      <div className="flex items-center space-x-1 rtl:space-x-reverse text-slate-200">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="font-bold">{log.userName}</span>
                        <span className="text-slate-400">({log.userEmail})</span>
                      </div>
                      {log.userRole && (
                        <span className="px-1.5 py-0.5 text-[9px] font-mono rounded bg-slate-800 text-slate-300 border border-slate-700 uppercase font-semibold">
                          {log.userRole.replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Middle Title & Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                      <span
                        className={`font-bold text-sm tracking-tight ${
                          isEq ? 'text-sky-300' : 'text-slate-100'
                        }`}
                      >
                        {formattedAction}
                      </span>

                      {/* Equipment Tag Badge */}
                      {log.equipmentTag && (
                        <span className="px-2 py-0.5 rounded-lg text-xs font-bold font-mono bg-sky-500/20 text-sky-300 border border-sky-500/40 flex items-center gap-1">
                          <Tag className="w-3 h-3" />
                          {log.equipmentTag}
                        </span>
                      )}

                      {/* Field Name Badge */}
                      {log.fieldName && (
                        <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                          Field: {log.fieldName}
                        </span>
                      )}
                    </div>

                    {log.projectName && (
                      <span className="text-slate-400 text-xs font-semibold bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
                        {log.projectName}
                      </span>
                    )}
                  </div>

                  {/* Description Details */}
                  <p className="text-slate-300 text-xs leading-relaxed">{log.details}</p>

                  {/* Equipment-Level Modification: Previous vs New Value Audit Box */}
                  {(log.previousValue || log.newValue) && (
                    <div className="mt-2 pt-2 border-t border-slate-800/80 bg-slate-900/80 p-2.5 rounded-lg space-y-1">
                      <div className="text-[10px] uppercase font-mono font-bold text-slate-400 flex items-center justify-between">
                        <span>Field Value Audit Trail Comparison</span>
                        {log.equipmentTag && (
                          <span className="text-sky-400">Unit: {log.equipmentTag}</span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono pt-1">
                        {/* Previous Value */}
                        <div className="p-2 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300 space-y-0.5">
                          <span className="text-[10px] uppercase font-bold text-rose-400 block">
                            Previous Value:
                          </span>
                          <span className="font-semibold break-all">
                            {log.previousValue || 'N/A (Not Set)'}
                          </span>
                        </div>

                        {/* New Value */}
                        <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 space-y-0.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] uppercase font-bold text-emerald-400 block">
                              New Updated Value:
                            </span>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          </div>
                          <span className="font-bold break-all">{log.newValue || 'Cleared'}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
