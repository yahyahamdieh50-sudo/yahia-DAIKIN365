import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { Users, UserPlus, Shield, X, AlertCircle, CheckCircle, Sparkles, CheckCircle2 } from 'lucide-react';

interface UserManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: User[];
  currentUser: User;
  onAddUser: (userPayload: any) => Promise<{ success: boolean; error?: string }>;
  onUpdateUser: (userId: string, updatePayload: any) => Promise<{ success: boolean; error?: string }>;
}

export function UserManagementModal({
  isOpen,
  onClose,
  users,
  currentUser,
  onAddUser,
  onUpdateUser,
}: UserManagementModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('PROJECT_ENGINEER');
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Service & Execution, Daikin MEA');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Instant Message Approval Box
  const [pastedMsg, setPastedMsg] = useState('');
  const [isApproving, setIsApproving] = useState(false);
  const [msgResult, setMsgResult] = useState<string | null>(null);

  const handleApprovePastedMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pastedMsg.trim()) return;

    setIsApproving(true);
    setMsgResult(null);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/auth/approve-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: pastedMsg }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setMsgResult(data.message);
        setPastedMsg('');
        setTimeout(() => window.location.reload(), 1000);
      } else {
        setErrorMsg(data.error || 'Failed to approve user from message.');
      }
    } catch (err: any) {
      setErrorMsg('Network error approving team access message.');
    } finally {
      setIsApproving(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const res = await onAddUser({
      name,
      email,
      role,
      title,
      department,
    });

    if (res.success) {
      setSuccessMsg(`User ${name} added to authorized whitelist successfully.`);
      setName('');
      setEmail('');
      setTitle('');
    } else {
      setErrorMsg(res.error || 'Failed to add user.');
    }
  };

  const handleToggleActive = async (targetUser: User) => {
    await onUpdateUser(targetUser.id, { isActive: !targetUser.isActive });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-2 text-purple-400 font-bold">
            <Users className="w-5 h-5" />
            <span className="text-sm uppercase tracking-wider text-slate-100">
              Authorized Daikin Access Governance (Admin Yahia)
            </span>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ⚡ INSTANT MESSAGE APPROVER BOX */}
        <form onSubmit={handleApprovePastedMessage} className="bg-sky-950/40 p-4 rounded-xl border border-[#0073e6]/50 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-sky-300 uppercase flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-sky-400" />
              ⚡ Instant Access Approver — Paste Team Member Message
            </h3>
            <span className="text-[10px] text-sky-400 bg-sky-900/60 px-2 py-0.5 rounded font-mono">
              Auto-Parse & Whitelist
            </span>
          </div>
          <p className="text-[11px] text-slate-300">
            If a team member sent you a text/email asking for access, paste the message or email here and click Approve.
          </p>
          <div className="flex gap-2">
            <textarea
              rows={2}
              value={pastedMsg}
              onChange={(e) => setPastedMsg(e.target.value)}
              placeholder="Paste team message (e.g. 'Please grant access for ahmad.k@daikinmea.com Ahmad Khalil PM')"
              className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-100 text-xs font-mono"
            />
            <button
              type="submit"
              disabled={isApproving || !pastedMsg.trim()}
              className="px-4 py-2 bg-[#0073e6] hover:bg-[#005bb5] text-white font-bold rounded-xl text-xs transition-colors shrink-0 flex items-center gap-1.5 disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isApproving ? 'Approving...' : '⚡ Approve Access'}</span>
            </button>
          </div>
          {msgResult && <p className="text-xs text-emerald-400 font-semibold">{msgResult}</p>}
        </form>

        {/* Form to Add User Manually */}
        <form onSubmit={handleCreateUser} className="bg-slate-950/80 p-4 rounded-xl border border-slate-800 space-y-3">
          <h3 className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5">
            <UserPlus className="w-4 h-4 text-purple-400" />
            Authorize New Internal Daikin Staff
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
              required
            />
            <input
              type="email"
              placeholder="Daikin Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
              required
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as any)}
              className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
            >
              <option value="PROJECT_ENGINEER">Project Engineer</option>
              <option value="PROJECT_MANAGER">Project Manager</option>
              <option value="MANAGEMENT">Management / Executive</option>
              <option value="VIEWER">Read-Only Viewer</option>
              <option value="ADMIN">Super Administrator / Developer</option>
            </select>
            <input
              type="text"
              placeholder="Job Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
            />
          </div>

          {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
          {successMsg && <p className="text-xs text-emerald-400">{successMsg}</p>}

          <button
            type="submit"
            className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold transition-colors"
          >
            Add To Whitelist
          </button>
        </form>

        {/* Existing Whitelist Users */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Active Whitelisted Users ({users.length})
          </h3>

          <div className="space-y-2">
            {users.map((u) => {
              const isDev = u.email.toLowerCase() === 'hamdieh.y@daikinmea.com';
              return (
                <div key={u.id} className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-slate-100">{u.name}</p>
                      {u.memberCode && (
                        <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-sky-500/20 text-sky-300 border border-sky-500/30">
                          {u.memberCode}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400 font-mono">({u.role})</span>
                      {isDev && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          PROTECTED DEVELOPER
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                        u.tokenStatus === 'SUSPENDED' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                        u.tokenStatus === 'REVOKED' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                        'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}>
                        Token Status: {u.tokenStatus || 'Active'}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-slate-400">{u.email}</p>
                    <p className="text-[10px] text-slate-500">{u.title}</p>
                  </div>

                  {isDev ? (
                    <span className="px-3 py-1 rounded-lg text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      Super Admin / Non-Demotable
                    </span>
                  ) : (
                    <button
                      onClick={() => handleToggleActive(u)}
                      className={`px-3 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                        u.isActive
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                      }`}
                    >
                      {u.isActive ? 'Active Whitelisted' : 'Disabled'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
