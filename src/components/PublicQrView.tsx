import React, { useEffect, useState } from 'react';
import { DaikinLogo } from './DaikinLogo';
import { ShieldCheck, CheckCircle2, Clock, Building, Calendar, AlertTriangle, QrCode } from 'lucide-react';

interface PublicQrViewProps {
  qrCodeId: string;
}

export function PublicQrView({ qrCodeId }: PublicQrViewProps) {
  const [publicData, setPublicData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function fetchPublicData() {
      try {
        const res = await fetch(`/api/public/qr/${qrCodeId}`);
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || 'Failed to load public QR view.');
        }

        setPublicData(data.publicView);
      } catch (err: any) {
        setErrorMsg(err.message || 'QR code is invalid or disabled.');
      } finally {
        setLoading(false);
      }
    }

    fetchPublicData();
  }, [qrCodeId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-400 mb-3" />
        <p className="text-xs text-slate-400">Loading Daikin Public Project View...</p>
      </div>
    );
  }

  if (errorMsg || !publicData) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-4">
        <div className="bg-slate-950 border border-rose-500/30 rounded-2xl p-6 max-w-md w-full text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 bg-rose-500/10 text-rose-400 rounded-2xl flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-extrabold text-slate-100">QR Access Restricted</h2>
          <p className="text-xs text-rose-400 leading-relaxed">{errorMsg}</p>
          <div className="border-t border-slate-800 pt-3 text-[10px] text-slate-500">
            Daikin Middle East & Africa • Project Execution Governance
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans antialiased flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-950/90 py-4 px-4 sm:px-8 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <DaikinLogo className="h-8" />
            <div className="border-l border-slate-800 pl-3">
              <h1 className="text-xs font-extrabold text-slate-100 leading-none">MIDDLE EAST & AFRICA</h1>
              <p className="text-[10px] text-sky-400 font-semibold mt-0.5">PUBLIC SITE VERIFICATION REPORT</p>
            </div>
          </div>

          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>AUTHENTICATED DAIKIN PUBLIC REPORT</span>
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-8 space-y-6">
        {/* Project Header Banner */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
            <div>
              <span className="text-xs font-mono font-bold text-sky-400 bg-sky-500/10 px-2.5 py-1 rounded border border-sky-500/20">
                {publicData.projectNumber}
              </span>
              <h2 className="text-2xl font-extrabold text-slate-100 tracking-tight mt-2">
                {publicData.projectName}
              </h2>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-sky-500/10 text-sky-400 border border-sky-500/30 self-start sm:self-center">
              {publicData.status.replace(/_/g, ' ')}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <p className="text-slate-500 text-[10px] uppercase">Client</p>
              <p className="font-bold text-slate-200">{publicData.client}</p>
            </div>
            <div>
              <p className="text-slate-500 text-[10px] uppercase">Consultant</p>
              <p className="font-bold text-slate-200">{publicData.consultant}</p>
            </div>
            <div>
              <p className="text-slate-500 text-[10px] uppercase">Location</p>
              <p className="font-bold text-slate-200">{publicData.location}</p>
            </div>
            <div>
              <p className="text-slate-500 text-[10px] uppercase">Planned Finish</p>
              <p className="font-bold text-slate-200">{publicData.plannedCompletionDate}</p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1.5 pt-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400 font-medium">Overall Construction & Commissioning Progress</span>
              <span className="font-extrabold text-sky-400">{publicData.overallProgress}%</span>
            </div>
            <div className="w-full bg-slate-900 h-3 rounded-full overflow-hidden p-0.5 border border-slate-800">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 rounded-full"
                style={{ width: `${Math.min(100, publicData.overallProgress)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Public Remarks */}
        {publicData.publicRemarks && (
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-2">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Project Statement & Remarks
            </h3>
            <p className="text-xs text-slate-200 leading-relaxed font-mono bg-slate-900 p-3 rounded-xl border border-slate-800">
              {publicData.publicRemarks}
            </p>
          </div>
        )}

        {/* Public Milestones */}
        {publicData.milestones && publicData.milestones.length > 0 && (
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Approved Key Milestones
            </h3>
            <div className="space-y-2 text-xs">
              {publicData.milestones.map((m: any) => (
                <div key={m.id} className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between">
                  <span className="font-bold text-slate-200">{m.title}</span>
                  <span className="text-slate-400 text-[11px] font-mono">{m.plannedDate} [{m.status}]</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Public Progress Photos */}
        {publicData.photos && publicData.photos.length > 0 && (
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Approved Site Gallery
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {publicData.photos.map((pic: any, idx: number) => (
                <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2">
                  <img src={pic.url} alt={pic.title} className="w-full h-40 object-cover rounded-lg" />
                  <p className="font-bold text-xs text-slate-100">{pic.title}</p>
                  <p className="text-[10px] text-slate-400">{pic.areaLocation} • {pic.photoDate}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-4 text-center text-xs text-slate-500 bg-slate-950">
        <p>© Daikin Middle East & Africa FZE • Public View-Only Progress Portal</p>
      </footer>
    </div>
  );
}
