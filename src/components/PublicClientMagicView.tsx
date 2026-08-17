import React, { useEffect, useState } from 'react';
import { DaikinLogo } from './DaikinLogo';
import { ShieldCheck, CheckCircle2, Clock, Building, Calendar, AlertTriangle, Key, Mail, Lock, Sparkles, FileText, Camera, Wrench } from 'lucide-react';

interface PublicClientMagicViewProps {
  token: string;
}

export function PublicClientMagicView({ token }: PublicClientMagicViewProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // OTP state
  const [otpCode, setOtpCode] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [simulatedCode, setSimulatedCode] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [isOtpVerified, setIsOtpVerified] = useState(false);

  const fetchPublicView = async () => {
    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = {};
      if (isOtpVerified) {
        headers['x-client-otp-verified'] = 'true';
      }

      const res = await fetch(`/api/public-view/projects/${token}`, { headers });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error || 'Failed to load client report.');
      } else {
        setData(json.publicView);
      }
    } catch (e: any) {
      setError('Network or server connection error.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPublicView();
  }, [token, isOtpVerified]);

  const handleSendOtp = async () => {
    try {
      const res = await fetch(`/api/public-view/projects/${token}/send-otp`, { method: 'POST' });
      const json = await res.json();
      if (res.ok) {
        setIsOtpSent(true);
        if (json.simulatedOtpCode) {
          setSimulatedCode(json.simulatedOtpCode);
        }
      }
    } catch (e) {
      console.error('Send OTP error:', e);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError(null);
    try {
      const res = await fetch(`/api/public-view/projects/${token}/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otpCode }),
      });
      const json = await res.json();
      if (res.ok && json.verified) {
        setIsOtpVerified(true);
      } else {
        setOtpError(json.error || 'Invalid OTP code.');
      }
    } catch (e: any) {
      setOtpError('Verification failed.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 font-sans">
        <DaikinLogo className="h-10 mb-6 animate-pulse" />
        <div className="flex items-center space-x-3 text-sky-400 font-semibold text-sm">
          <Clock className="w-5 h-5 animate-spin" />
          <span>Verifying Secure Access Token...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 font-sans">
        <div className="bg-slate-900 border border-red-500/30 rounded-2xl p-8 max-w-md w-full text-center space-y-4 shadow-2xl">
          <div className="inline-flex p-3 bg-red-500/10 text-red-400 rounded-full border border-red-500/20">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-100">ACCESS DENIED / LINK EXPIRED</h1>
          <p className="text-sm text-slate-300 leading-relaxed">{error}</p>
          <div className="pt-2 text-xs text-slate-500 border-t border-slate-800">
            Daikin Middle East & Africa — Client Portal Security Control
          </div>
        </div>
      </div>
    );
  }

  // Handle Required OTP Verification Step
  if (data?.requiresOtp && !isOtpVerified) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 font-sans">
        <div className="bg-slate-900 border border-sky-500/30 rounded-2xl p-8 max-w-md w-full space-y-6 shadow-2xl">
          <div className="text-center space-y-3">
            <DaikinLogo className="h-9 mx-auto" />
            <h2 className="text-lg font-extrabold text-slate-100">CLIENT IDENTITY VERIFICATION</h2>
            <p className="text-xs text-slate-400">
              This report contains confidential project details. Please verify your authorized client email to unlock.
            </p>
          </div>

          {!isOtpSent ? (
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-center space-y-3">
              <p className="text-xs text-slate-300">
                Send a 6-digit one-time verification code to authorized email:
              </p>
              <button
                onClick={handleSendOtp}
                className="w-full py-3 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg shadow-sky-600/30 flex items-center justify-center space-x-2"
              >
                <Mail className="w-4 h-4" />
                <span>Send One-Time Verification Code</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {simulatedCode && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-center">
                  <p className="text-[11px] text-amber-300 font-medium">
                    Simulated Email Dispatch: Verification Code is <span className="font-bold tracking-widest text-amber-200">{simulatedCode}</span>
                  </p>
                </div>
              )}

              {otpError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300 text-xs text-center">
                  {otpError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Enter 6-Digit One-Time Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="e.g. 849201"
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-center text-lg tracking-widest font-mono text-slate-100 focus:outline-none focus:border-sky-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg shadow-sky-600/30 flex items-center justify-center space-x-2"
              >
                <Lock className="w-4 h-4" />
                <span>Verify & Access Report</span>
              </button>
            </form>
          )}

          <div className="pt-2 text-[10px] text-slate-500 text-center border-t border-slate-800">
            Daikin Middle East & Africa — OWASP Secure Token Verification
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-16">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-950/90 py-4 px-4 sm:px-8 sticky top-0 z-40 backdrop-blur-md">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <DaikinLogo className="h-8" />
            <div className="border-l border-slate-800 pl-3">
              <h1 className="text-xs font-extrabold text-slate-100 leading-none">MIDDLE EAST & AFRICA</h1>
              <p className="text-[10px] text-sky-400 font-semibold mt-0.5">CLIENT SECURE REPORT PORTAL</p>
            </div>
          </div>

          <div className="flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-full text-emerald-400 text-xs font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span className="hidden sm:inline">Encrypted Client View • Scoped Access</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Project Header Banner */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-sky-950/40 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2 mb-1">
                <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                  {data.projectNumber}
                </span>
                <span className="text-xs text-slate-400">Client Direct View</span>
              </div>
              <h1 className="text-2xl font-black text-slate-100 tracking-tight">{data.projectName}</h1>
              <p className="text-xs text-slate-400 mt-1 flex items-center space-x-3">
                <span className="flex items-center space-x-1"><Building className="w-3.5 h-3.5 text-slate-500" /><span>{data.client}</span></span>
                <span>•</span>
                <span>{data.location}</span>
              </p>
            </div>

            <div className="flex items-center space-x-4 bg-slate-950/60 p-4 rounded-xl border border-slate-800">
              <div className="text-center">
                <div className="text-2xl font-black text-sky-400">{data.overallProgress}%</div>
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Overall Progress</div>
              </div>
              <div className="h-8 border-r border-slate-800" />
              <div className="text-center">
                <div className="text-2xl font-black text-slate-200">{data.plannedProgress}%</div>
                <div className="text-[10px] text-slate-400 font-semibold uppercase">Target Progress</div>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-slate-400 font-medium">
              <span>Execution Progress</span>
              <span>{data.overallProgress}% Completed</span>
            </div>
            <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden border border-slate-800 p-0.5">
              <div
                className="bg-gradient-to-r from-sky-500 to-blue-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, data.overallProgress))}%` }}
              />
            </div>
          </div>
        </div>

        {/* Milestones Timeline */}
        {data.milestones && data.milestones.length > 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
            <h2 className="text-sm font-bold text-slate-200 flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-sky-400" />
              <span>Project Key Milestones</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.milestones.map((m: any) => (
                <div key={m.id} className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">{m.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Planned: {m.plannedDate}</div>
                  </div>
                  <span className={`px-2 py-1 rounded text-[10px] font-bold ${
                    m.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                    m.status === 'IN_PROGRESS' ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30' :
                    'bg-slate-800 text-slate-400'
                  }`}>
                    {m.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Equipment & Assets */}
        {data.equipment && data.equipment.length > 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
            <h2 className="text-sm font-bold text-slate-200 flex items-center space-x-2">
              <Wrench className="w-4 h-4 text-sky-400" />
              <span>Daikin HVAC Equipment Status</span>
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 px-3 font-semibold">Equipment Tag</th>
                    <th className="py-2 px-3 font-semibold">Category</th>
                    <th className="py-2 px-3 font-semibold">Model</th>
                    <th className="py-2 px-3 font-semibold">Location</th>
                    <th className="py-2 px-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {data.equipment.map((eq: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-800/30">
                      <td className="py-2.5 px-3 font-bold text-slate-100">{eq.tagNo}</td>
                      <td className="py-2.5 px-3 text-slate-300">{eq.category}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-300">{eq.modelNumber}</td>
                      <td className="py-2.5 px-3 text-slate-400">{eq.locationArea}</td>
                      <td className="py-2.5 px-3 font-semibold text-sky-400">{eq.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Photos Gallery */}
        {data.photos && data.photos.length > 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
            <h2 className="text-sm font-bold text-slate-200 flex items-center space-x-2">
              <Camera className="w-4 h-4 text-sky-400" />
              <span>Verified Site Execution Proof</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {data.photos.map((p: any, idx: number) => (
                <div key={idx} className="bg-slate-950 rounded-xl overflow-hidden border border-slate-800">
                  <img src={p.url} alt={p.title} className="w-full h-36 object-cover" />
                  <div className="p-3">
                    <div className="text-xs font-semibold text-slate-200">{p.title}</div>
                    <div className="text-[10px] text-slate-400 mt-1 flex justify-between">
                      <span>{p.areaLocation}</span>
                      <span>{p.photoDate}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Public Remarks Footer */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 text-center space-y-2">
          <p className="text-xs text-slate-300 italic">"{data.publicRemarks}"</p>
          <p className="text-[10px] text-slate-500">
            Daikin Middle East & Africa • Project Execution Control System
          </p>
        </div>
      </main>
    </div>
  );
}
