import React, { useState } from 'react';
import { User, SystemNotification } from '../types';
import { DaikinLogo } from './DaikinLogo';
import { NetworkStatusBadge } from './NetworkStatusBadge';
import { QueuedEquipmentUpdate } from '../utils/offlineSyncManager';
import {
  Shield,
  Users,
  History,
  LogOut,
  Bell,
  Sparkles,
  Search,
  PlusCircle,
  Building2,
  Lock,
  ChevronDown,
  CheckCircle,
  QrCode
} from 'lucide-react';

interface NavbarProps {
  currentUser: User;
  onLogout: () => void;
  onOpenUserManagement: () => void;
  onOpenActivityLogs: () => void;
  onOpenNewProjectModal: () => void;
  onOpenSecurityCenter?: () => void;
  onOpenAiAssistant?: () => void;
  notifications: SystemNotification[];
  onMarkNotificationRead: (id: string) => void;
  // Network & Sync props
  isOnline: boolean;
  queuedCount: number;
  queuedUpdates: QueuedEquipmentUpdate[];
  isSyncing: boolean;
  lastSyncTime: Date | null;
  syncStatusMsg: string | null;
  onTriggerSync: () => void;
  onClearQueue: () => void;
  onRemoveQueueItem: (id: string) => void;
}

export function Navbar({
  currentUser,
  onLogout,
  onOpenUserManagement,
  onOpenActivityLogs,
  onOpenNewProjectModal,
  onOpenSecurityCenter,
  onOpenAiAssistant,
  notifications,
  onMarkNotificationRead,
  isOnline,
  queuedCount,
  queuedUpdates,
  isSyncing,
  lastSyncTime,
  syncStatusMsg,
  onTriggerSync,
  onClearQueue,
  onRemoveQueueItem,
}: NavbarProps) {
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <header className="border-b border-slate-800 bg-slate-950/90 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <div className="flex items-center space-x-3">
          <DaikinLogo className="h-8" layout="horizontal" />
          <div className="border-l border-slate-800 pl-3">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-extrabold text-slate-100 tracking-tight leading-none">
                MIDDLE EAST & AFRICA
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-sky-500/20 text-sky-400 border border-sky-500/30">
                PROJECT EXECUTION
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">Control, Quality & Compliance Portal</p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-3">
          {/* Network Status & Offline Local Storage Sync Indicator */}
          <NetworkStatusBadge
            isOnline={isOnline}
            queuedCount={queuedCount}
            queuedUpdates={queuedUpdates}
            isSyncing={isSyncing}
            lastSyncTime={lastSyncTime}
            syncStatusMsg={syncStatusMsg}
            onTriggerSync={onTriggerSync}
            onClearQueue={onClearQueue}
            onRemoveItem={onRemoveQueueItem}
          />

          {/* Create Project Button (Admin or PM) */}
          {(currentUser.role === 'ADMIN' || currentUser.role === 'PROJECT_MANAGER') && (
            <button
              onClick={onOpenNewProjectModal}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 transition-colors shadow-sm"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Project</span>
            </button>
          )}

          {/* AI Project Assistant Trigger */}
          {onOpenAiAssistant && (
            <button
              onClick={onOpenAiAssistant}
              title="Daikin AI Execution Assistant (Gemini 3.6 Flash)"
              className="p-2 rounded-xl text-sky-400 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 transition-colors flex items-center gap-1.5 text-xs font-bold"
            >
              <Sparkles className="w-4 h-4 text-sky-400 animate-pulse" />
              <span className="hidden sm:inline">AI Assistant</span>
            </button>
          )}

          {/* Developer Security Center Trigger (Admin / Developer Yahia) */}
          {currentUser.role === 'ADMIN' && onOpenSecurityCenter && (
            <button
              onClick={onOpenSecurityCenter}
              title="Developer Security Center (Break Glass, Sessions, Lockdown)"
              className="p-2 rounded-xl text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition-colors flex items-center gap-1.5 text-xs font-bold"
            >
              <Shield className="w-4 h-4 text-amber-400" />
              <span className="hidden md:inline">Security Center</span>
            </button>
          )}

          {/* Activity Log Trigger */}
          <button
            onClick={onOpenActivityLogs}
            title="System Audit History"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-slate-800/80 transition-colors flex items-center gap-1.5 text-xs font-medium"
          >
            <History className="w-4 h-4 text-amber-400" />
            <span className="hidden md:inline">Audit Logs</span>
          </button>

          {/* User Management Trigger (Admin Yahia) */}
          {currentUser.role === 'ADMIN' && (
            <button
              onClick={onOpenUserManagement}
              title="Manage Authorized Users & Permissions"
              className="p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-slate-800/80 transition-colors flex items-center gap-1.5 text-xs font-medium"
            >
              <Users className="w-4 h-4 text-purple-400" />
              <span className="hidden md:inline">Users & Access</span>
            </button>
          )}

          {/* Notifications Trigger */}
          <div className="relative">
            <button
              onClick={() => setShowNotifs(!showNotifs)}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-slate-800/80 transition-colors relative"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown */}
            {showNotifs && (
              <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl z-50 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800 font-semibold text-slate-300">
                  <span>System Notifications</span>
                  <span className="text-[10px] text-slate-500">{notifications.length} alerts</span>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {notifications.length > 0 ? (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => onMarkNotificationRead(n.id)}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                          n.isRead
                            ? 'bg-slate-950/40 border-slate-800/60 text-slate-400'
                            : 'bg-sky-500/10 border-sky-500/30 text-slate-200'
                        }`}
                      >
                        <p className="font-bold text-slate-100">{n.title}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{n.message}</p>
                        <p className="text-[9px] text-slate-500 mt-1">{n.projectName}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-500 text-center py-4">No active system notifications.</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Active User Profile */}
          <div className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center space-x-2 p-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors"
            >
              <div className="w-7 h-7 rounded-lg bg-sky-600/30 border border-sky-500/40 text-sky-300 font-bold flex items-center justify-center text-xs">
                {currentUser.name.charAt(0)}
              </div>
              <div className="text-left hidden lg:block">
                <p className="text-xs font-bold text-slate-100 leading-none">{currentUser.name}</p>
                <p className="text-[10px] text-sky-400 font-mono mt-0.5">{currentUser.role.replace('_', ' ')}</p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Profile Dropdown */}
            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl z-50 p-4 space-y-3 text-xs">
                <div className="border-b border-slate-800 pb-3 space-y-1">
                  <p className="font-bold text-slate-100 text-sm">{currentUser.name}</p>
                  <p className="text-slate-400 font-mono text-[11px]">{currentUser.email}</p>
                  <p className="text-slate-500 text-[10px]">{currentUser.title}</p>
                </div>

                <div className="space-y-1 text-slate-300">
                  <div className="flex items-center justify-between py-1">
                    <span className="text-slate-500">Department:</span>
                    <span className="font-medium">{currentUser.department}</span>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <span className="text-slate-500">System Level:</span>
                    <span className="font-semibold text-sky-400">{currentUser.role}</span>
                  </div>
                </div>

                <div className="border-t border-slate-800 pt-2">
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      onLogout();
                    }}
                    className="w-full flex items-center space-x-2 py-2 px-3 rounded-xl text-rose-400 hover:bg-rose-500/10 transition-colors text-xs font-semibold"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
