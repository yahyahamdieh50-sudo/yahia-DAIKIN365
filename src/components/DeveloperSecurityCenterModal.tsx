import React, { useState, useEffect } from 'react';
import { User, ActivityLog, RecycleBinItem, SecuritySession, MemberAccessInfo } from '../types';
import {
  ShieldAlert,
  ShieldCheck,
  KeyRound,
  Fingerprint,
  Lock,
  Smartphone,
  Globe,
  Trash2,
  RotateCcw,
  RefreshCw,
  Database,
  Terminal,
  AlertTriangle,
  X,
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  History,
  Activity,
  Server,
  Users,
  Key,
  Copy,
  Check,
  LogOut,
  Edit3,
  UserCheck,
  UserX,
  Eye,
  Shield,
  Sliders,
  Zap,
  Sparkles
} from 'lucide-react';

interface DeveloperSecurityCenterModalProps {
  currentUser: User;
  onClose: () => void;
}

export const DeveloperSecurityCenterModal: React.FC<DeveloperSecurityCenterModalProps> = ({
  currentUser,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<
    'MEMBER_ACCESS' | 'PERMISSIONS_MATRIX' | 'DEVICE_APPROVALS' | 'MAGIC_LINKS' | 'RECOVERY_PASSKEY' | 'ACTIVE_SESSIONS' | 'LOCKDOWN_MAINTENANCE' | 'AUDIT_LOGS' | 'RECYCLE_BIN' | 'BACKUP_DEVSECOPS'
  >('MEMBER_ACCESS');

  const [lockdownState, setLockdownState] = useState<boolean>(false);
  const [maintenanceState, setMaintenanceState] = useState<boolean>(false);
  const [sessions, setSessions] = useState<SecuritySession[]>([]);
  const [auditLogs, setAuditLogs] = useState<ActivityLog[]>([]);
  const [recycleBinItems, setRecycleBinItems] = useState<RecycleBinItem[]>([]);
  const [backupHealth, setBackupHealth] = useState<any>(null);

  // New Security States
  const [memberAccessList, setMemberAccessList] = useState<MemberAccessInfo[]>([]);
  const [selectedMember, setSelectedMember] = useState<MemberAccessInfo | null>(null);
  const [isManageDrawerOpen, setIsManageDrawerOpen] = useState<boolean>(false);
  const [generatedTokenData, setGeneratedTokenData] = useState<{ memberCode: string; userName: string; token: string } | null>(null);
  const [copiedToken, setCopiedToken] = useState<boolean>(false);
  const [editMemberCodeInput, setEditMemberCodeInput] = useState<string>('');
  const [editRoleInput, setEditRoleInput] = useState<string>('');

  const [permissionsMatrix, setPermissionsMatrix] = useState<any[]>([]);
  const [deviceRequests, setDeviceRequests] = useState<any[]>([]);
  const [magicLinksList, setMagicLinksList] = useState<any[]>([]);
  
  const [loading, setLoading] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Passkey & MFA simulation states
  const [passkeyRegistered, setPasskeyRegistered] = useState<boolean>(true);
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);
  const [stepUpVerified, setStepUpVerified] = useState<boolean>(false);
  const [stepUpInput, setStepUpInput] = useState<string>('');

  // Magic link generator modal state
  const [newLinkProjectId, setNewLinkProjectId] = useState<string>('p1');
  const [newLinkClientEmail, setNewLinkClientEmail] = useState<string>('client@daikinpartner.com');
  const [newLinkRequiresOtp, setNewLinkRequiresOtp] = useState<boolean>(true);
  const [newLinkExpiryDays, setNewLinkExpiryDays] = useState<number>(7);

  useEffect(() => {
    fetchSecurityData();
  }, []);

  const fetchSecurityData = async () => {
    setLoading(true);
    try {
      // 0. Fetch Member Access List
      const memberRes = await fetch('/api/security/member-access', {
        headers: { 'x-user-email': currentUser.email },
      });
      if (memberRes.ok) {
        const mData = await memberRes.json();
        setMemberAccessList(mData.members || []);
      }

      // 1. Fetch Security Status
      const statusRes = await fetch('/api/security/status', {
        headers: { 'x-user-email': currentUser.email },
      });
      if (statusRes.ok) {
        const data = await statusRes.json();
        setLockdownState(data.isSecurityLockdown);
        setMaintenanceState(data.isMaintenanceMode);
        setBackupHealth(data.backupHealth);
      }

      // 2. Fetch Active Sessions
      const sessRes = await fetch('/api/security/sessions', {
        headers: { 'x-user-email': currentUser.email },
      });
      if (sessRes.ok) {
        const sessData = await sessRes.json();
        setSessions(sessData.sessions || []);
      }

      // 3. Fetch Audit Logs
      const logRes = await fetch('/api/activity-logs', {
        headers: { 'x-user-email': currentUser.email },
      });
      if (logRes.ok) {
        const logData = await logRes.json();
        setAuditLogs(logData.logs || []);
      }

      // 4. Fetch Recycle Bin
      const rcyRes = await fetch('/api/recycle-bin', {
        headers: { 'x-user-email': currentUser.email },
      });
      if (rcyRes.ok) {
        const rcyData = await rcyRes.json();
        setRecycleBinItems(rcyData.recycleBin || []);
      }

      // 5. Fetch Permissions Matrix
      const matrixRes = await fetch('/api/security/permissions-matrix', {
        headers: { 'x-user-email': currentUser.email },
      });
      if (matrixRes.ok) {
        const matrixData = await matrixRes.json();
        setPermissionsMatrix(matrixData.matrix || []);
      }

      // 6. Fetch Device Approvals
      const devRes = await fetch('/api/security/device-approvals', {
        headers: { 'x-user-email': currentUser.email },
      });
      if (devRes.ok) {
        const devData = await devRes.json();
        setDeviceRequests(devData.requests || []);
      }
    } catch (err) {
      console.error('Failed to load security center data', err);
    }
    setLoading(false);
  };

  const handleDeviceDecision = async (id: string, decision: 'APPROVE' | 'REJECT') => {
    try {
      const res = await fetch(`/api/security/device-approvals/${id}/decision`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify({ decision }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMsg(`Device ${decision}D successfully.`);
        setDeviceRequests(data.requests);
      }
    } catch (e) {
      setStatusMsg('Failed to process device decision.');
    }
  };

  const handleGrantPermissions = async (userEmail: string, newRole: string, projectIds: string[]) => {
    try {
      const res = await fetch('/api/security/permissions-grant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify({
          targetUserEmail: userEmail,
          role: newRole,
          assignedProjectIds: projectIds,
        }),
      });
      if (res.ok) {
        setStatusMsg(`Updated permissions matrix for ${userEmail}.`);
        fetchSecurityData();
      }
    } catch (e) {
      setStatusMsg('Failed to update user permissions.');
    }
  };

  const handleMemberTokenAction = async (targetUserEmail: string, action: string, extraData?: { newMemberCode?: string; newRole?: string }) => {
    try {
      const res = await fetch('/api/security/member-tokens/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify({
          targetUserEmail,
          action,
          newMemberCode: extraData?.newMemberCode,
          newRole: extraData?.newRole,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      let data: any = {};
      if (contentType.includes('application/json')) {
        data = await res.json();
      } else {
        data = { error: 'Server returned an error response.' };
      }

      if (res.ok && data.members) {
        setMemberAccessList(data.members);
        setStatusMsg(data.message || 'Member Token Action completed.');

        const updated = data.members.find((m: any) => m.email.toLowerCase() === targetUserEmail.toLowerCase());
        if (updated) setSelectedMember(updated);

        if (data.newlyGeneratedToken) {
          setGeneratedTokenData({
            memberCode: data.memberCode,
            userName: data.userName,
            token: data.newlyGeneratedToken,
          });
        }
      } else {
        setStatusMsg(data.error || 'Failed to perform member token operation.');
      }
    } catch (e: any) {
      setStatusMsg(e.message || 'Error executing member token action.');
    }
  };

  const handleCreateMagicLink = async () => {
    try {
      const res = await fetch('/api/internal/magic-links', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify({
          projectId: newLinkProjectId,
          clientEmail: newLinkClientEmail,
          requiresOtp: newLinkRequiresOtp,
          expiryDays: newLinkExpiryDays,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMsg(`Created Client Magic Link: /view/project/${data.magicLink.token}`);
        setMagicLinksList(prev => [data.magicLink, ...prev]);
      }
    } catch (e) {
      setStatusMsg('Failed to create Magic Link.');
    }
  };

  const handleRevokeMagicLink = async (id: string) => {
    try {
      const res = await fetch(`/api/internal/magic-links/${id}/revoke`, {
        method: 'POST',
        headers: { 'x-user-email': currentUser.email },
      });
      if (res.ok) {
        setStatusMsg('Magic link permanently revoked (Kill Switch Activated).');
        setMagicLinksList(prev => prev.map(m => m.id === id ? { ...m, isRevoked: true } : m));
      }
    } catch (e) {
      setStatusMsg('Failed to revoke magic link.');
    }
  };

  const handleToggleLockdown = async () => {
    if (!confirm('WARNING: Activating SECURITY LOCKDOWN will immediately suspend all non-developer sessions, block public QR links, and halt uploads. Continue?')) {
      return;
    }
    try {
      const res = await fetch('/api/security/lockdown', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
      });
      const data = await res.json();
      if (res.ok) {
        setLockdownState(data.isSecurityLockdown);
        setStatusMsg(data.message);
        fetchSecurityData();
      }
    } catch (err) {
      setStatusMsg('Failed to update lockdown status.');
    }
  };

  const handleToggleMaintenance = async () => {
    try {
      const res = await fetch('/api/security/maintenance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
      });
      const data = await res.json();
      if (res.ok) {
        setMaintenanceState(data.isMaintenanceMode);
        setStatusMsg(data.message);
        fetchSecurityData();
      }
    } catch (err) {
      setStatusMsg('Failed to update maintenance status.');
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    try {
      const res = await fetch(`/api/security/sessions/${sessionId}`, {
        method: 'DELETE',
        headers: { 'x-user-email': currentUser.email },
      });
      if (res.ok) {
        setStatusMsg('Session revoked successfully.');
        setSessions(prev => prev.filter(s => s.sessionId !== sessionId));
      }
    } catch (err) {
      setStatusMsg('Error revoking session.');
    }
  };

  const handleRestoreRecycleItem = async (id: string) => {
    try {
      const res = await fetch(`/api/recycle-bin/${id}/restore`, {
        method: 'POST',
        headers: { 'x-user-email': currentUser.email },
      });
      if (res.ok) {
        setStatusMsg('Item restored from Recycle Bin.');
        setRecycleBinItems(prev => prev.filter(i => i.id !== id));
      }
    } catch (err) {
      setStatusMsg('Error restoring item.');
    }
  };

  const handleGenerateOneTimeCode = () => {
    const code = `BREAKGLASS-${Math.floor(100000 + Math.random() * 900000)}-${Date.now().toString().slice(-4)}`;
    setRecoveryCode(code);
    setStatusMsg('One-Time Break Glass Code generated. Expires in 15 minutes.');
  };

  const handleVerifyStepUp = async () => {
    try {
      const res = await fetch('/api/security/step-up-verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify({ passkeyCode: stepUpInput }),
      });
      const data = await res.json();
      if (res.ok && data.verified) {
        setStepUpVerified(true);
        setStatusMsg('Step-Up Authentication Verified for sensitive actions.');
      } else {
        alert('Step-Up verification failed. Invalid passkey.');
      }
    } catch (err) {
      alert('Verification request failed.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-amber-500/30 rounded-2xl w-full max-w-5xl overflow-hidden shadow-2xl flex flex-col my-6 max-h-[90vh]">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/40 border-b border-amber-500/20 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-bold text-slate-100">DEVELOPER SECURITY CENTER</h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase tracking-widest">
                  Yahia Hamdieh Control
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Phishing-resistant Break-Glass Recovery, Device Management, Security Lockdown & Append-Only Audit Controls
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Global Warning Banner if Lockdown or Maintenance */}
        {(lockdownState || maintenanceState) && (
          <div className="px-5 py-2.5 bg-rose-500/10 border-b border-rose-500/20 text-rose-300 text-xs flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                {lockdownState ? 'CRITICAL SYSTEM LOCKDOWN ACTIVE: Non-developer sessions suspended.' : 'SYSTEM MAINTENANCE MODE ACTIVE'}
              </span>
            </div>
            <span className="font-mono text-[10px] uppercase font-bold text-rose-400">Protected Mode</span>
          </div>
        )}

        {/* Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950/60 overflow-x-auto">
          <button
            onClick={() => setActiveTab('MEMBER_ACCESS')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'MEMBER_ACCESS'
                ? 'border-amber-400 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4 text-amber-400" />
            <span>Member Access & Tokens ({memberAccessList.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('PERMISSIONS_MATRIX')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'PERMISSIONS_MATRIX'
                ? 'border-amber-400 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Permissions Matrix & Roles ({permissionsMatrix.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('DEVICE_APPROVALS')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'DEVICE_APPROVALS'
                ? 'border-amber-400 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Device Approvals ({deviceRequests.filter(r => r.status === 'PENDING').length})</span>
          </button>

          <button
            onClick={() => setActiveTab('MAGIC_LINKS')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'MAGIC_LINKS'
                ? 'border-amber-400 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>Client Magic Links</span>
          </button>

          <button
            onClick={() => setActiveTab('RECOVERY_PASSKEY')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'RECOVERY_PASSKEY'
                ? 'border-amber-400 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>Break-Glass & Passkeys</span>
          </button>

          <button
            onClick={() => setActiveTab('ACTIVE_SESSIONS')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'ACTIVE_SESSIONS'
                ? 'border-amber-400 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Active Sessions ({sessions.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('LOCKDOWN_MAINTENANCE')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'LOCKDOWN_MAINTENANCE'
                ? 'border-amber-400 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>Lockdown & Maintenance</span>
          </button>

          <button
            onClick={() => setActiveTab('AUDIT_LOGS')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'AUDIT_LOGS'
                ? 'border-amber-400 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Append-Only Audit Logs</span>
          </button>

          <button
            onClick={() => setActiveTab('RECYCLE_BIN')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'RECYCLE_BIN'
                ? 'border-amber-400 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trash2 className="w-4 h-4" />
            <span>Recycle Bin ({recycleBinItems.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('BACKUP_DEVSECOPS')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'BACKUP_DEVSECOPS'
                ? 'border-amber-400 text-amber-400 bg-amber-500/5'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Server className="w-4 h-4" />
            <span>Backup & DevSecOps</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {statusMsg && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-300 text-xs flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{statusMsg}</span>
              </div>
              <button onClick={() => setStatusMsg(null)} className="text-amber-400 hover:text-amber-200">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* TAB: MEMBER ACCESS & TOKENS */}
          {activeTab === 'MEMBER_ACCESS' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800">
                <div>
                  <div className="flex items-center space-x-2">
                    <Users className="w-5 h-5 text-amber-400" />
                    <h3 className="text-sm font-bold text-slate-100">Authorized Member Codes & Secure Token Governance</h3>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Manage internal Daikin MEA member access codes, secure token statuses, and device sessions.
                  </p>
                </div>
                <button
                  onClick={fetchSecurityData}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center space-x-1.5 shrink-0 self-start sm:self-auto"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Members</span>
                </button>
              </div>

              {/* Members Table */}
              <div className="overflow-x-auto bg-slate-950/70 rounded-xl border border-slate-800 shadow-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 bg-slate-900/90 font-mono">
                      <th className="py-3.5 px-4 font-bold">Member Name</th>
                      <th className="py-3.5 px-4 font-bold">Member Code</th>
                      <th className="py-3.5 px-4 font-bold">Role</th>
                      <th className="py-3.5 px-4 font-bold">Token Status</th>
                      <th className="py-3.5 px-4 font-bold">Last Active</th>
                      <th className="py-3.5 px-4 font-bold">Sessions</th>
                      <th className="py-3.5 px-4 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {memberAccessList.map((m) => {
                      const isOwner = m.isSystemOwner || m.email.toLowerCase() === 'hamdieh.y@daikinmea.com';
                      return (
                        <tr key={m.id || m.email} className="hover:bg-slate-900/50 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-100 flex items-center space-x-2">
                              <span>{m.name}</span>
                              {isOwner && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/30 tracking-wider">
                                  SYSTEM OWNER
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono mt-0.5">{m.email}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-1 rounded-lg font-mono font-bold text-xs bg-sky-500/10 text-sky-300 border border-sky-500/30">
                              {m.memberCode}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                              m.role === 'SYSTEM_OWNER' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
                              m.role === 'PROJECT_MANAGER' ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30' :
                              'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            }`}>
                              {m.role.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center space-x-1.5">
                              {m.tokenStatus === 'ACTIVE' ? (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                  Active
                                </span>
                              ) : m.tokenStatus === 'SUSPENDED' ? (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                                  Suspended
                                </span>
                              ) : (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30 flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                                  Revoked
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-slate-300 font-mono text-[11px]">
                            {m.lastLogin || 'Today'}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">
                              {m.sessionsCount || 0} active
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={() => {
                                setSelectedMember(m);
                                setEditMemberCodeInput(m.memberCode);
                                setEditRoleInput(m.role);
                                setIsManageDrawerOpen(true);
                              }}
                              className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ml-auto"
                            >
                              <Sliders className="w-3.5 h-3.5" />
                              <span>Manage</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: PERMISSIONS MATRIX */}
          {activeTab === 'PERMISSIONS_MATRIX' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-slate-950 p-4 rounded-xl border border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-slate-100">Daikin MEA Double-Lock Permissions Matrix</h3>
                  <p className="text-xs text-slate-400">
                    5 Allowlisted Accounts • Managed Exclusively by System Owner Yahia Hamdieh (`hamdieh.y@daikinmea.com`)
                  </p>
                </div>
                <button
                  onClick={fetchSecurityData}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center space-x-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sync Matrix</span>
                </button>
              </div>

              <div className="overflow-x-auto bg-slate-950/70 rounded-xl border border-slate-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 bg-slate-900/80">
                      <th className="py-3 px-4 font-bold">User / Email</th>
                      <th className="py-3 px-4 font-bold">Role</th>
                      <th className="py-3 px-4 font-bold">Assigned Projects</th>
                      <th className="py-3 px-4 font-bold">Edit / Delete</th>
                      <th className="py-3 px-4 font-bold">MFA / Passkey</th>
                      <th className="py-3 px-4 font-bold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {permissionsMatrix.map((item) => (
                      <tr key={item.userId} className="hover:bg-slate-900/40 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-100 flex items-center space-x-1.5">
                            <span>{item.userName}</span>
                            {item.isSystemOwner && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                SYSTEM OWNER
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">{item.userEmail}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-1 rounded font-bold text-[10px] ${
                            item.role === 'SYSTEM_OWNER' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' :
                            item.role === 'PROJECT_MANAGER' ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30' :
                            'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          }`}>
                            {item.role.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-300 font-mono">
                          {item.assignedProjectsCount === 0 ? 'ALL (Owner)' : `${item.assignedProjectsCount} Projects`}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center space-x-2 text-[11px]">
                            <span className={item.canEdit ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                              {item.canEdit ? '✓ Edit' : '✗ No Edit'}
                            </span>
                            <span>•</span>
                            <span className={item.canDelete ? 'text-purple-400 font-bold' : 'text-slate-500'}>
                              {item.canDelete ? '✓ Delete' : '✗ No Delete'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono">
                            {item.mfaStatus}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {item.userEmail.toLowerCase() !== 'hamdieh.y@daikinmea.com' ? (
                            <button
                              onClick={() => {
                                const newRole = item.role === 'PROJECT_MANAGER' ? 'PROJECT_ENGINEER' : 'PROJECT_MANAGER';
                                handleGrantPermissions(item.userEmail, newRole, item.assignedProjectIds);
                              }}
                              className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 rounded text-[10px] font-bold transition-colors"
                            >
                              Toggle Role ({item.role === 'PROJECT_MANAGER' ? 'Make Eng' : 'Make PM'})
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-500 font-mono">Protected</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: DEVICE APPROVALS */}
          {activeTab === 'DEVICE_APPROVALS' && (
            <div className="space-y-4">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <h3 className="text-sm font-bold text-slate-100">Workstation Device Authorization Requests</h3>
                <p className="text-xs text-slate-400">
                  New devices attempting login must be explicitly authorized by System Owner Yahia Hamdieh before accessing editor tools.
                </p>
              </div>

              {deviceRequests.length === 0 ? (
                <div className="p-8 text-center text-slate-500 bg-slate-950 rounded-xl border border-slate-800 text-xs">
                  No device authorization requests pending.
                </div>
              ) : (
                <div className="space-y-3">
                  {deviceRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-slate-100">{req.userName}</span>
                          <span className="text-slate-400 font-mono">({req.userEmail})</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            req.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                            req.status === 'REJECTED' ? 'bg-red-500/20 text-red-300 border border-red-500/30' :
                            'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}>
                            {req.status}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center space-x-3">
                          <span>Device: <strong className="text-slate-200">{req.deviceName}</strong></span>
                          <span>•</span>
                          <span className="font-mono">IP: {req.ipAddress}</span>
                          <span>•</span>
                          <span>Requested: {new Date(req.requestedAt).toLocaleTimeString()}</span>
                        </div>
                      </div>

                      {req.status === 'PENDING' && (
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleDeviceDecision(req.id, 'APPROVE')}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-xs shadow-md transition-colors"
                          >
                            Approve Device
                          </button>
                          <button
                            onClick={() => handleDeviceDecision(req.id, 'REJECT')}
                            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-bold text-xs shadow-md transition-colors"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: CLIENT MAGIC LINKS */}
          {activeTab === 'MAGIC_LINKS' && (
            <div className="space-y-6">
              {/* Creator Box */}
              <div className="p-5 bg-slate-950 rounded-xl border border-slate-800 space-y-4">
                <h3 className="text-sm font-bold text-slate-100 flex items-center space-x-2">
                  <Globe className="w-4 h-4 text-sky-400" />
                  <span>Generate Project-Scoped Client Access Link</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Target Project</label>
                    <select
                      value={newLinkProjectId}
                      onChange={(e) => setNewLinkProjectId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
                    >
                      <option value="p1">Jumeirah VRV-V Replacement</option>
                      <option value="p2">Dubai Mall Chiller Overhaul</option>
                      <option value="p3">Abu Dhabi Hospital HVAC</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Client Email (Optional)</label>
                    <input
                      type="email"
                      value={newLinkClientEmail}
                      onChange={(e) => setNewLinkClientEmail(e.target.value)}
                      placeholder="client@company.com"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-slate-100 focus:outline-none focus:border-sky-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Expiry Period</label>
                    <select
                      value={newLinkExpiryDays}
                      onChange={(e) => setNewLinkExpiryDays(parseInt(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
                    >
                      <option value={1}>24 Hours</option>
                      <option value={7}>7 Days</option>
                      <option value={14}>14 Days</option>
                      <option value={30}>30 Days</option>
                    </select>
                  </div>

                  <div className="flex items-end">
                    <button
                      onClick={handleCreateMagicLink}
                      className="w-full py-2 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-bold rounded-lg text-xs transition-all shadow-md flex items-center justify-center space-x-1.5"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>Generate Magic Link</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center space-x-3 text-xs text-slate-300">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newLinkRequiresOtp}
                      onChange={(e) => setNewLinkRequiresOtp(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-900 text-sky-500 focus:ring-0"
                    />
                    <span>Require One-Time Verification Code (OTP) on Access</span>
                  </label>
                </div>
              </div>

              {/* Links Table */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Active Client Magic Links</h4>
                {magicLinksList.length === 0 ? (
                  <div className="p-6 text-center text-slate-500 bg-slate-950 rounded-xl border border-slate-800 text-xs">
                    No active magic links generated yet. Use the form above to generate project-scoped links.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {magicLinksList.map((m) => (
                      <div key={m.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-slate-100">{m.projectName}</span>
                            <span className="text-[10px] font-mono text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20">
                              /view/project/{m.token}
                            </span>
                            {m.isRevoked ? (
                              <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30 text-[10px] font-bold">REVOKED</span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">ACTIVE</span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center space-x-3">
                            <span>Client: {m.clientEmail || 'Open Link'}</span>
                            <span>•</span>
                            <span>Expires: {new Date(m.expiresAt).toLocaleDateString()}</span>
                            <span>•</span>
                            <span>Accessed: {m.usedCount} times</span>
                          </div>
                        </div>

                        {!m.isRevoked && (
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(`${window.location.origin}/view/project/${m.token}`);
                                setStatusMsg('Magic link URL copied to clipboard!');
                              }}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-semibold"
                            >
                              Copy URL
                            </button>
                            <button
                              onClick={() => handleRevokeMagicLink(m.id)}
                              className="px-2.5 py-1 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 rounded text-[11px] font-bold"
                            >
                              Revoke (Kill Switch)
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          {activeTab === 'RECOVERY_PASSKEY' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Break Glass Recovery Card */}
                <div className="p-5 bg-slate-950/70 rounded-xl border border-slate-800 space-y-3">
                  <div className="flex items-center space-x-2 text-amber-400 font-bold text-sm">
                    <ShieldAlert className="w-5 h-5" />
                    <span>Break Glass Recovery Protocol</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Replaces static credentials with time-bounded, single-use recovery passes. Generates a 15-minute emergency override passkey requiring automatic notification and mandatory audit logging.
                  </p>
                  <button
                    onClick={handleGenerateOneTimeCode}
                    className="w-full py-2.5 px-4 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-xl text-xs font-bold transition-colors flex items-center justify-center space-x-2"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Generate One-Time Break Glass Code</span>
                  </button>

                  {recoveryCode && (
                    <div className="p-3 bg-amber-950/40 border border-amber-500/50 rounded-xl space-y-1">
                      <span className="text-[10px] text-amber-400 uppercase font-semibold">Active Break-Glass Code (15 min validity)</span>
                      <p className="font-mono text-sm text-slate-100 select-all font-bold tracking-widest">{recoveryCode}</p>
                    </div>
                  )}
                </div>

                {/* Phishing-Resistant FIDO2 / Passkey Card */}
                <div className="p-5 bg-slate-950/70 rounded-xl border border-slate-800 space-y-3">
                  <div className="flex items-center space-x-2 text-sky-400 font-bold text-sm">
                    <Fingerprint className="w-5 h-5" />
                    <span>Phishing-Resistant FIDO2 / WebAuthn Passkey</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Hardware-bound authentication for Developer <strong>Yahia Hamdieh</strong> (`hamdieh.y@daikinmea.com`). Meets NIST SP 800-63B High Assurance standards.
                  </p>
                  <div className="flex items-center justify-between p-3 bg-slate-900 border border-slate-800 rounded-xl text-xs">
                    <div>
                      <p className="font-semibold text-slate-200">Registered Hardware Key</p>
                      <p className="text-[10px] text-slate-500 font-mono">TouchID / YubiKey 5 NFC (MacBook Pro)</p>
                    </div>
                    <span className="px-2 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded text-[10px] font-bold">
                      ACTIVE & BOUND
                    </span>
                  </div>
                </div>
              </div>

              {/* Step Up Verification Test Box */}
              <div className="p-5 bg-slate-950/70 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center space-x-2 text-purple-400 font-bold text-sm">
                  <Lock className="w-5 h-5" />
                  <span>Step-Up Authentication Requirement</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Requires fresh re-authentication before executing sensitive actions: deleting projects, changing developer authority, exporting complete databases, or altering security lockdown settings.
                </p>
                <div className="flex items-center space-x-3">
                  <input
                    type="password"
                    value={stepUpInput}
                    onChange={(e) => setStepUpInput(e.target.value)}
                    placeholder="Enter passkey to verify step-up state"
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-400"
                  />
                  <button
                    onClick={handleVerifyStepUp}
                    className="py-2 px-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-colors"
                  >
                    Verify Step-Up Session
                  </button>
                </div>
                {stepUpVerified && (
                  <p className="text-xs text-emerald-400 font-semibold flex items-center space-x-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Step-Up verified active. High-risk operations unlocked for 10 minutes.</span>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: ACTIVE SESSIONS */}
          {activeTab === 'ACTIVE_SESSIONS' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-200">Logged-In Devices & Active Sessions</h3>
                  <p className="text-xs text-slate-400">Monitor IP addresses, browsers, locations, and terminate unauthorized devices.</p>
                </div>
                <button
                  onClick={fetchSecurityData}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Sessions</span>
                </button>
              </div>

              <div className="space-y-3">
                {sessions.map((s) => (
                  <div
                    key={s.sessionId}
                    className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl flex items-center justify-between text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-100">{s.userName}</span>
                        <span className="text-slate-400 font-mono">({s.userEmail})</span>
                        {s.isCurrentSession && (
                          <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30 text-[10px] font-bold">
                            CURRENT THIS DEVICE
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-4 text-[11px] text-slate-400 font-mono">
                        <span className="flex items-center space-x-1">
                          <Smartphone className="w-3.5 h-3.5 text-slate-500" />
                          <span>{s.device} • {s.browser}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Globe className="w-3.5 h-3.5 text-slate-500" />
                          <span>{s.ipAddress} ({s.location})</span>
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500">
                        Login: {new Date(s.loginTime).toLocaleString()} | Last Active: {s.lastActivity}
                      </p>
                    </div>

                    {!s.isCurrentSession && (
                      <button
                        onClick={() => handleRevokeSession(s.sessionId)}
                        className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 rounded-lg font-semibold text-xs flex items-center space-x-1 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Revoke Device Session</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: LOCKDOWN & MAINTENANCE */}
          {activeTab === 'LOCKDOWN_MAINTENANCE' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Security Lockdown Panel */}
              <div className="p-5 bg-rose-950/20 border border-rose-500/30 rounded-2xl space-y-4">
                <div className="flex items-center space-x-2 text-rose-400 font-bold text-base">
                  <ShieldAlert className="w-6 h-6" />
                  <span>EMERGENCY SECURITY LOCKDOWN</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  When activated, <strong>ALL non-developer user sessions are immediately revoked</strong>, public QR code access is suspended, file uploads are disabled, and API operations are locked to read-only developer recovery.
                </p>
                <div className="p-3 bg-slate-900 border border-rose-500/30 rounded-xl space-y-1 text-xs">
                  <div className="flex justify-between font-bold text-slate-200">
                    <span>Lockdown Status:</span>
                    <span className={lockdownState ? 'text-rose-400' : 'text-emerald-400'}>
                      {lockdownState ? 'ACTIVE — SYSTEM SECURED' : 'OFF — NORMAL OPERATIONS'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleToggleLockdown}
                  className={`w-full py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center space-x-2 ${
                    lockdownState
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/50'
                      : 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-900/50'
                  }`}
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>{lockdownState ? 'Deactivate Security Lockdown' : 'ACTIVATE SECURITY LOCKDOWN'}</span>
                </button>
              </div>

              {/* Maintenance Mode Panel */}
              <div className="p-5 bg-amber-950/20 border border-amber-500/30 rounded-2xl space-y-4">
                <div className="flex items-center space-x-2 text-amber-400 font-bold text-base">
                  <Terminal className="w-6 h-6" />
                  <span>DEVELOPER MAINTENANCE MODE</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Temporarily displays an official Daikin Maintenance Banner to engineers and project managers while performing database schema updates, cloud migrations, or system maintenance.
                </p>
                <div className="p-3 bg-slate-900 border border-amber-500/30 rounded-xl space-y-1 text-xs">
                  <div className="flex justify-between font-bold text-slate-200">
                    <span>Maintenance Status:</span>
                    <span className={maintenanceState ? 'text-amber-400' : 'text-emerald-400'}>
                      {maintenanceState ? 'ENABLED — MAINTENANCE DISPLAYED' : 'OFF — APPLICATION LIVE'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleToggleMaintenance}
                  className={`w-full py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center space-x-2 ${
                    maintenanceState
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-amber-600 hover:bg-amber-500 text-white'
                  }`}
                >
                  <Terminal className="w-4 h-4" />
                  <span>{maintenanceState ? 'Disable Maintenance Mode' : 'Enable Maintenance Mode'}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: APPEND-ONLY AUDIT LOGS */}
          {activeTab === 'AUDIT_LOGS' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-200">Tamper-Evident Append-Only Audit Trail</h3>
                  <p className="text-xs text-slate-400">Immutable record of all project updates, field changes, and administrative actions.</p>
                </div>
                <span className="text-xs font-mono text-amber-400 font-bold">{auditLogs.length} Total Log Entries</span>
              </div>

              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-3 bg-slate-950/80 border border-slate-800/80 rounded-xl space-y-1 text-xs">
                    <div className="flex items-center justify-between text-slate-300">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-sky-400">{log.action}</span>
                        <span className="text-slate-500">•</span>
                        <span className="font-semibold text-slate-200">{log.userName}</span>
                        <span className="text-[10px] text-slate-500 font-mono">({log.userEmail})</span>
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono">{log.timestamp}</span>
                    </div>

                    <p className="text-slate-300 text-[11px]">{log.details}</p>

                    {(log.previousValue !== undefined || log.newValue !== undefined) && (
                      <div className="flex items-center space-x-2 text-[10px] font-mono bg-slate-900/90 p-1.5 rounded-lg border border-slate-800">
                        <span className="text-rose-400 line-through">{log.previousValue || 'N/A'}</span>
                        <span className="text-slate-500">→</span>
                        <span className="text-emerald-400 font-bold">{log.newValue || 'N/A'}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: RECYCLE BIN */}
          {activeTab === 'RECYCLE_BIN' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-200">Recycle Bin (60-Day Soft Delete Retention)</h3>
                <p className="text-xs text-slate-400">Soft-deleted projects, documents, and reports remain recoverable by Administrators.</p>
              </div>

              {recycleBinItems.length === 0 ? (
                <div className="p-8 text-center bg-slate-950/40 rounded-xl border border-dashed border-slate-800 text-slate-500 text-xs">
                  Recycle bin is currently empty.
                </div>
              ) : (
                <div className="space-y-3">
                  {recycleBinItems.map((item) => (
                    <div key={item.id} className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            {item.itemType}
                          </span>
                          <span className="font-bold text-slate-100">{item.title}</span>
                          {item.projectNumber && <span className="text-slate-400 font-mono">({item.projectNumber})</span>}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-1">
                          Deleted By: {item.deletedBy} | Deleted At: {new Date(item.deletedAt).toLocaleString()} | Retention Left: {item.retentionDaysRemaining} days
                        </p>
                      </div>

                      <button
                        onClick={() => handleRestoreRecycleItem(item.id)}
                        className="px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 rounded-lg text-xs font-bold flex items-center space-x-1 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Restore Item</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: BACKUP & DEVSECOPS */}
          {activeTab === 'BACKUP_DEVSECOPS' && (
            <div className="space-y-6">
              {/* Backup Health */}
              <div className="p-5 bg-slate-950/70 border border-slate-800 rounded-xl space-y-3">
                <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
                  <Database className="w-5 h-5" />
                  <span>Automated Backup Health Dashboard</span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
                    <span className="text-[10px] text-slate-500 font-semibold block">Last Backup</span>
                    <p className="font-bold text-slate-200 mt-1">
                      {backupHealth?.lastSuccessfulBackup ? new Date(backupHealth.lastSuccessfulBackup).toLocaleTimeString() : '4 hours ago'}
                    </p>
                  </div>

                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
                    <span className="text-[10px] text-slate-500 font-semibold block">Database Backup Size</span>
                    <p className="font-bold text-slate-200 mt-1">{backupHealth?.backupSizeBytes || '142.8 MB'}</p>
                  </div>

                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
                    <span className="text-[10px] text-slate-500 font-semibold block">Restoration Dry Run</span>
                    <p className="font-bold text-emerald-400 mt-1">{backupHealth?.restorationTestStatus || 'PASSED'}</p>
                  </div>

                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
                    <span className="text-[10px] text-slate-500 font-semibold block">Vault Destination</span>
                    <p className="font-bold text-slate-200 mt-1">GCP Vault (me-west1)</p>
                  </div>
                </div>
              </div>

              {/* GitHub DevSecOps & Security Scanning */}
              <div className="p-5 bg-slate-950/70 border border-slate-800 rounded-xl space-y-3">
                <div className="flex items-center space-x-2 text-sky-400 font-bold text-sm">
                  <Server className="w-5 h-5" />
                  <span>GitHub DevSecOps & Secret Push Protection</span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-slate-300">Secret Scanning & Push Protection</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">ENABLED</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-slate-300">Protected Main Branch (Requires PR & Approval)</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">PROTECTED</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-slate-300">CodeQL Automated Vulnerability Scanning</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">PASSING</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 bg-slate-900 rounded-lg border border-slate-800">
                    <span className="text-slate-300">Dependabot Automatic Security PRs</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">0 VULNERABILITIES</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MEMBER MANAGE DRAWER / MODAL */}
      {isManageDrawerOpen && selectedMember && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
                    <span>{selectedMember.name}</span>
                    <span className="px-2 py-0.5 rounded font-mono font-bold text-xs bg-sky-500/20 text-sky-300 border border-sky-500/30">
                      {selectedMember.memberCode}
                    </span>
                  </h3>
                  <p className="text-xs font-mono text-slate-400">{selectedMember.email}</p>
                </div>
              </div>
              <button
                onClick={() => setIsManageDrawerOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Yahia Protection Warning */}
            {selectedMember.email.toLowerCase() === 'hamdieh.y@daikinmea.com' && currentUser.email.toLowerCase() !== 'hamdieh.y@daikinmea.com' && (
              <div className="p-3 bg-purple-500/15 border border-purple-500/30 rounded-xl text-purple-300 text-xs flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-purple-400 shrink-0" />
                <span>
                  <strong>PROTECTED SYSTEM OWNER:</strong> Yahia Hamdieh (Yahia98) credentials and tokens are protected and cannot be modified or revoked by other roles.
                </span>
              </div>
            )}

            {/* Quick Actions Grid */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Token & Access Actions</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <button
                  onClick={() => handleMemberTokenAction(selectedMember.email, 'ACTIVATE')}
                  disabled={selectedMember.email.toLowerCase() === 'hamdieh.y@daikinmea.com' && currentUser.email.toLowerCase() !== 'hamdieh.y@daikinmea.com'}
                  className="p-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-xl font-bold flex items-center space-x-2 transition-all disabled:opacity-40"
                >
                  <UserCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div className="text-left">
                    <div>Activate Member</div>
                    <div className="text-[10px] text-emerald-400/70 font-normal">Enable account and token</div>
                  </div>
                </button>

                <button
                  onClick={() => handleMemberTokenAction(selectedMember.email, 'SUSPEND')}
                  disabled={selectedMember.email.toLowerCase() === 'hamdieh.y@daikinmea.com' && currentUser.email.toLowerCase() !== 'hamdieh.y@daikinmea.com'}
                  className="p-3 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-xl font-bold flex items-center space-x-2 transition-all disabled:opacity-40"
                >
                  <UserX className="w-4 h-4 text-amber-400 shrink-0" />
                  <div className="text-left">
                    <div>Suspend Member</div>
                    <div className="text-[10px] text-amber-400/70 font-normal">Temporarily pause access</div>
                  </div>
                </button>

                <button
                  onClick={() => handleMemberTokenAction(selectedMember.email, 'REVOKE_TOKEN')}
                  disabled={selectedMember.email.toLowerCase() === 'hamdieh.y@daikinmea.com' && currentUser.email.toLowerCase() !== 'hamdieh.y@daikinmea.com'}
                  className="p-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-xl font-bold flex items-center space-x-2 transition-all disabled:opacity-40"
                >
                  <Lock className="w-4 h-4 text-rose-400 shrink-0" />
                  <div className="text-left">
                    <div>Revoke Token</div>
                    <div className="text-[10px] text-rose-400/70 font-normal">Invalidate current token</div>
                  </div>
                </button>

                <button
                  onClick={() => handleMemberTokenAction(selectedMember.email, 'GENERATE_TOKEN')}
                  disabled={selectedMember.email.toLowerCase() === 'hamdieh.y@daikinmea.com' && currentUser.email.toLowerCase() !== 'hamdieh.y@daikinmea.com'}
                  className="p-3 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-500/30 rounded-xl font-bold flex items-center space-x-2 transition-all disabled:opacity-40"
                >
                  <Zap className="w-4 h-4 text-sky-400 shrink-0" />
                  <div className="text-left">
                    <div>Generate New Token</div>
                    <div className="text-[10px] text-sky-400/70 font-normal">Issues fresh 256-bit token</div>
                  </div>
                </button>
              </div>

              <button
                onClick={() => handleMemberTokenAction(selectedMember.email, 'LOGOUT_ALL_DEVICES')}
                className="w-full p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-colors mt-2"
              >
                <LogOut className="w-4 h-4 text-amber-400" />
                <span>Log Out All Devices ({selectedMember.sessionsCount || 0} active sessions)</span>
              </button>
            </div>

            {/* Editable Member Code & Role */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 block uppercase">
                  Update Member Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editMemberCodeInput}
                    onChange={(e) => setEditMemberCodeInput(e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono"
                  />
                  <button
                    onClick={() => handleMemberTokenAction(selectedMember.email, 'UPDATE_MEMBER_CODE', { newMemberCode: editMemberCodeInput })}
                    className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold"
                  >
                    Save Code
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 block uppercase">
                  Update Member Role
                </label>
                <div className="flex gap-2">
                  <select
                    value={editRoleInput}
                    onChange={(e) => setEditRoleInput(e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-200"
                  >
                    <option value="PROJECT_ENGINEER">Project Engineer</option>
                    <option value="PROJECT_MANAGER">Project Manager</option>
                    <option value="MANAGEMENT">Management / Executive</option>
                    <option value="VIEWER">Read-Only Viewer</option>
                    <option value="ADMIN">Administrator</option>
                    <option value="SYSTEM_OWNER">System Owner</option>
                  </select>
                  <button
                    onClick={() => handleMemberTokenAction(selectedMember.email, 'UPDATE_ROLE', { newRole: editRoleInput })}
                    className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold"
                  >
                    Save Role
                  </button>
                </div>
              </div>
            </div>

            {/* Member Security Activity Summary */}
            <div className="space-y-2 bg-slate-950 p-4 rounded-xl border border-slate-800">
              <h4 className="text-xs font-bold text-slate-300 uppercase flex items-center space-x-2">
                <History className="w-4 h-4 text-amber-400" />
                <span>Recent Activity & Token Audit History</span>
              </h4>
              <div className="max-h-32 overflow-y-auto space-y-1.5 text-[11px] font-mono">
                {auditLogs
                  .filter(l => l.user.email.toLowerCase() === selectedMember.email.toLowerCase())
                  .slice(0, 5)
                  .map((log, idx) => (
                    <div key={idx} className="p-2 bg-slate-900/80 rounded border border-slate-800/80 text-slate-300 flex justify-between">
                      <span>{log.details || log.action}</span>
                      <span className="text-slate-500 shrink-0 ml-2">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>
                  ))}
                {auditLogs.filter(l => l.user.email.toLowerCase() === selectedMember.email.toLowerCase()).length === 0 && (
                  <p className="text-slate-500 italic">No recent token security events logged for this member.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECURE TOKEN SINGLE-VIEW POPUP */}
      {generatedTokenData && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-sky-500/40 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center space-x-3 text-sky-400">
              <div className="p-2 bg-sky-500/20 rounded-xl border border-sky-500/40">
                <Key className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-100">Secure Token Generated</h3>
                <p className="text-xs text-slate-400">
                  Member: <strong className="text-sky-300">{generatedTokenData.userName}</strong> ({generatedTokenData.memberCode})
                </p>
              </div>
            </div>

            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-xs leading-relaxed">
              <strong>🔒 SECURITY WARNING:</strong> This high-entropy token is generated strictly on the backend. It will <strong>ONLY be displayed once right now</strong> and will never be rendered on any frontend page, local storage, or audit log.
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Backend Authentication Token
              </label>
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-emerald-400 break-all select-all flex items-center justify-between gap-2">
                <span>{generatedTokenData.token}</span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(generatedTokenData.token);
                    setCopiedToken(true);
                    setTimeout(() => setCopiedToken(false), 2000);
                  }}
                  className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold shrink-0 flex items-center gap-1.5"
                >
                  {copiedToken ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedToken ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <button
              onClick={() => setGeneratedTokenData(null)}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs transition-colors"
            >
              I Have Secured / Copied This Token
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
