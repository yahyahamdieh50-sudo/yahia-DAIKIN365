import React, { useState } from 'react';
import { ShieldAlert, ShieldCheck, KeyRound, Lock, X, AlertCircle, Sparkles, Terminal } from 'lucide-react';
import { User } from '../types';

interface DeveloperModeModalProps {
  currentUser: User;
  isOpen: boolean;
  onClose: () => void;
  onUnlock: (passkey: string) => Promise<{ success: boolean; error?: string }>;
}

export const DeveloperModeModal: React.FC<DeveloperModeModalProps> = ({
  currentUser,
  isOpen,
  onClose,
  onUnlock,
}) => {
  const [passkey, setPasskey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passkey.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const result = await onUnlock(passkey);
      if (result.success) {
        setPasskey('');
        onClose();
      } else {
        setError(result.error || 'Invalid Developer Secret Passkey.');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-amber-500/30 rounded-2xl max-w-md w-full p-6 shadow-2xl shadow-amber-950/50 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-100 uppercase tracking-tight">
                Developer Mode Authorization
              </h3>
              <p className="text-[11px] text-slate-400">
                Secondary Authentication for Yahia Hamdieh
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Security Notice */}
        <div className="p-3 bg-amber-950/40 border border-amber-500/20 rounded-xl text-xs text-slate-300 space-y-1">
          <p className="font-semibold text-amber-300 flex items-center gap-1.5 text-[11px] uppercase">
            <Lock className="w-3.5 h-3.5" />
            <span>Elevated Privileges Required</span>
          </p>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Developer Mode grants global portfolio visibility (all projects) and system configuration access. This session automatically expires after 30 minutes of inactivity.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block mb-1.5">
              Developer Secret Passkey
            </label>
            <div className="relative">
              <input
                type="password"
                value={passkey}
                onChange={(e) => setPasskey(e.target.value)}
                placeholder="Enter Developer Secret Passkey"
                required
                autoFocus
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono tracking-widest"
              />
              <KeyRound className="w-4 h-4 text-slate-500 absolute right-3.5 top-3" />
            </div>
          </div>

          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center space-x-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !passkey.trim()}
              className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 transition-all disabled:opacity-50 flex items-center justify-center space-x-1.5 shadow-lg shadow-amber-500/20 uppercase tracking-wider"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{loading ? 'Verifying...' : 'Unlock Mode'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
