import React, { useState } from 'react';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  Clock,
  Database,
  CheckCircle2,
  AlertTriangle,
  X,
  Trash2,
  HardDrive,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import { QueuedEquipmentUpdate } from '../utils/offlineSyncManager';

interface NetworkStatusBadgeProps {
  isOnline: boolean;
  queuedCount: number;
  queuedUpdates: QueuedEquipmentUpdate[];
  isSyncing: boolean;
  lastSyncTime: Date | null;
  syncStatusMsg: string | null;
  onTriggerSync: () => void;
  onClearQueue: () => void;
  onRemoveItem: (id: string) => void;
}

export function NetworkStatusBadge({
  isOnline,
  queuedCount,
  queuedUpdates,
  isSyncing,
  lastSyncTime,
  syncStatusMsg,
  onTriggerSync,
  onClearQueue,
  onRemoveItem,
}: NetworkStatusBadgeProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative inline-block text-left">
      {/* Network Status Pill Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all shadow-sm ${
          !isOnline
            ? 'bg-amber-500/10 border-amber-500/40 text-amber-300 hover:bg-amber-500/20'
            : queuedCount > 0
            ? 'bg-sky-500/10 border-sky-500/40 text-sky-300 hover:bg-sky-500/20'
            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
        }`}
      >
        <span className="relative flex h-2 w-2">
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
              !isOnline ? 'bg-amber-400' : 'bg-emerald-400'
            }`}
          />
          <span
            className={`relative inline-flex rounded-full h-2 w-2 ${
              !isOnline ? 'bg-amber-500' : 'bg-emerald-500'
            }`}
          />
        </span>

        {isOnline ? (
          <Wifi className="w-3.5 h-3.5 text-emerald-400" />
        ) : (
          <WifiOff className="w-3.5 h-3.5 text-amber-400" />
        )}

        <span className="hidden sm:inline">
          {isOnline ? 'Online' : 'Offline Mode'}
        </span>

        {queuedCount > 0 && (
          <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-amber-500 text-slate-950">
            {queuedCount} queued
          </span>
        )}
      </button>

      {/* Popover Drawer */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden text-xs">
          {/* Drawer Header */}
          <div className="p-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <HardDrive className="w-4 h-4 text-sky-400" />
              <h3 className="font-bold text-slate-100">Network & Local Storage Sync</h3>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-slate-200 p-1 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Connection Overview */}
          <div className="p-4 space-y-3 bg-slate-950">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
              <div className="flex items-center space-x-2.5">
                {isOnline ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-400 animate-pulse" />
                )}
                <div>
                  <div className="font-bold text-slate-200">
                    {isOnline ? 'Enterprise Connectivity Active' : 'Offline Mode Active'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {isOnline
                      ? 'Connected to Daikin Enterprise Server'
                      : 'Changes queued safely in LocalStorage'}
                  </div>
                </div>
              </div>

              {isOnline && queuedCount > 0 && (
                <button
                  onClick={onTriggerSync}
                  disabled={isSyncing}
                  className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-lg text-[11px] shadow flex items-center space-x-1 transition-colors"
                >
                  <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>Sync Now</span>
                </button>
              )}
            </div>

            {syncStatusMsg && (
              <div className="p-2.5 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-300 text-[11px] font-semibold">
                {syncStatusMsg}
              </div>
            )}

            {lastSyncTime && (
              <div className="text-[10px] text-slate-500 flex items-center space-x-1">
                <Clock className="w-3 h-3 text-slate-400" />
                <span>Last successful sync: {lastSyncTime.toLocaleTimeString()}</span>
              </div>
            )}
          </div>

          {/* Queued Items List */}
          <div className="p-4 space-y-3 border-t border-slate-800/80 bg-slate-950">
            <div className="flex items-center justify-between">
              <div className="font-bold text-slate-300 flex items-center space-x-1.5">
                <Database className="w-3.5 h-3.5 text-amber-400" />
                <span>Queued Equipment Updates ({queuedCount})</span>
              </div>

              {queuedCount > 0 && (
                <button
                  onClick={onClearQueue}
                  className="text-[10px] font-semibold text-rose-400 hover:text-rose-300 flex items-center space-x-1"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear Queue</span>
                </button>
              )}
            </div>

            {queuedCount === 0 ? (
              <div className="p-6 text-center text-slate-500 bg-slate-900/40 rounded-xl border border-slate-800/50 text-[11px]">
                No pending equipment updates queued in local storage. All changes are synchronized in real-time.
              </div>
            ) : (
              <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                {queuedUpdates.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 bg-slate-900/80 border border-slate-800 rounded-xl flex items-center justify-between text-[11px]"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-200">{item.projectName}</span>
                        <span className="px-1.5 py-0.2 rounded font-mono text-[9px] bg-sky-500/20 text-sky-300 border border-sky-500/30">
                          {item.actionType.replace('UPDATE_', '').replace('_', ' ')}
                        </span>
                      </div>
                      <div className="text-slate-400 text-[10px]">
                        {item.description}
                      </div>
                      <div className="text-[9px] text-slate-500 font-mono">
                        {new Date(item.timestamp).toLocaleTimeString()} • {item.status}
                      </div>
                    </div>

                    <button
                      onClick={() => onRemoveItem(item.id)}
                      title="Remove update from queue"
                      className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer Note */}
          <div className="p-3 bg-slate-900 border-t border-slate-800 text-[10px] text-slate-400 text-center flex items-center justify-center space-x-1">
            <Layers className="w-3 h-3 text-sky-400" />
            <span>Automatic LocalStorage Sync • Zero-Data-Loss Fallback</span>
          </div>
        </div>
      )}
    </div>
  );
}
