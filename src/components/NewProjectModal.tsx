import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { PlusCircle, X, Hash } from 'lucide-react';

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: User[];
  initialSorNumber?: string;
  onCreateProject: (projectPayload: any) => Promise<{ success: boolean; error?: string }>;
}

export function NewProjectModal({
  isOpen,
  onClose,
  users,
  initialSorNumber,
  onCreateProject,
}: NewProjectModalProps) {
  const [sorNumber, setSorNumber] = useState(initialSorNumber || '');
  const [projectNumber, setProjectNumber] = useState(
    initialSorNumber || `DKN-DXB-2026-${Math.floor(100 + Math.random() * 900)}`
  );
  const [projectName, setProjectName] = useState(
    initialSorNumber ? `Project ${initialSorNumber}` : ''
  );
  const [client, setClient] = useState('');
  const [consultant, setConsultant] = useState('');
  const [mainContractor, setMainContractor] = useState('');
  const [fmCompany, setFmCompany] = useState('');
  const [location, setLocation] = useState('Dubai, UAE');
  const [projectManagerId, setProjectManagerId] = useState('');
  const [selectedEngineers, setSelectedEngineers] = useState<string[]>([]);
  const [plannedStartDate, setPlannedStartDate] = useState('2026-09-01');
  const [plannedCompletionDate, setPlannedCompletionDate] = useState('2027-03-30');
  const [publicRemarks, setPublicRemarks] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sync state when initialSorNumber or modal opens
  useEffect(() => {
    if (isOpen) {
      if (initialSorNumber) {
        setSorNumber(initialSorNumber);
        setProjectNumber(initialSorNumber);
        setProjectName(`Project ${initialSorNumber}`);
      } else {
        setSorNumber('');
        setProjectNumber(`DKN-DXB-2026-${Math.floor(100 + Math.random() * 900)}`);
        setProjectName('');
      }
      setErrorMsg(null);
    }
  }, [isOpen, initialSorNumber]);

  const projectManagers = users.filter((u) => u.role === 'PROJECT_MANAGER' || u.role === 'ADMIN');
  const projectEngineers = users.filter((u) => u.role === 'PROJECT_ENGINEER' || u.role === 'ADMIN');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const pmObj = users.find((u) => u.id === projectManagerId);
    const peObjs = users.filter((u) => selectedEngineers.includes(u.id));

    const res = await onCreateProject({
      projectNumber: projectNumber.trim(),
      sorNumber: sorNumber.trim() || projectNumber.trim(),
      projectName: projectName.trim(),
      client: client.trim() || 'Client Representative',
      consultant: consultant.trim() || 'Consultant Engineer',
      mainContractor: mainContractor.trim() || 'Main Contractor',
      fmCompany: fmCompany.trim() || 'FM Provider',
      location: location.trim() || 'Dubai, UAE',
      projectManagerId: pmObj?.id || projectManagers[0]?.id || users[0]?.id,
      projectManagerName: pmObj?.name || projectManagers[0]?.name || users[0]?.name || 'Nasr Ammari',
      projectEngineerIds: peObjs.length > 0 ? peObjs.map((e) => e.id) : [users[0]?.id],
      projectEngineerNames: peObjs.length > 0 ? peObjs.map((e) => e.name) : [users[0]?.name || 'Yahia Hamdieh'],
      plannedStartDate,
      plannedCompletionDate,
      publicRemarks,
      overallProgress: 0,
      status: 'ON_TRACK',
    });

    if (res.success) {
      onClose();
    } else {
      setErrorMsg(res.error || 'Failed to create project.');
    }
  };

  const toggleEngineer = (id: string) => {
    if (selectedEngineers.includes(id)) {
      setSelectedEngineers(selectedEngineers.filter((e) => e !== id));
    } else {
      setSelectedEngineers([...selectedEngineers, id]);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2 text-sky-400 font-bold">
            <PlusCircle className="w-5 h-5" />
            <span className="text-sm uppercase tracking-wider text-slate-100">
              Initiate New Daikin Project
            </span>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {/* SOR Number & Project Number */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-300 font-bold block mb-1 flex items-center space-x-1">
                <Hash className="w-3.5 h-3.5 text-sky-400" />
                <span>SOR / SO Number</span>
              </label>
              <input
                type="text"
                placeholder="e.g. 5S49454"
                value={sorNumber}
                onChange={(e) => {
                  setSorNumber(e.target.value);
                  if (!projectNumber || projectNumber.startsWith('DKN-DXB')) {
                    setProjectNumber(e.target.value);
                  }
                  if (!projectName) {
                    setProjectName(`Project ${e.target.value}`);
                  }
                }}
                className="w-full bg-slate-950 border border-sky-500/40 rounded-xl px-3 py-2 text-slate-100 font-mono font-bold focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1 font-semibold">Project / Ref Number</label>
              <input
                type="text"
                value={projectNumber}
                onChange={(e) => setProjectNumber(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 font-mono"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-slate-400 block mb-1 font-semibold">Project Name</label>
            <input
              type="text"
              placeholder="e.g. Marina Mall HVAC Retrofit"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-400 block mb-1">Client Name</label>
              <input
                type="text"
                placeholder="Client / Developer"
                value={client}
                onChange={(e) => setClient(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100"
                required
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Consultant</label>
              <input
                type="text"
                placeholder="Consulting Engineer Firm"
                value={consultant}
                onChange={(e) => setConsultant(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-400 block mb-1">Main Contractor</label>
              <input
                type="text"
                placeholder="Main Contractor"
                value={mainContractor}
                onChange={(e) => setMainContractor(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Location / Site</label>
              <input
                type="text"
                placeholder="e.g. Business Bay, Dubai"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Assign Project Manager</label>
            <select
              value={projectManagerId}
              onChange={(e) => setProjectManagerId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100"
              required
            >
              <option value="">Select Project Manager...</option>
              {projectManagers.map((pm) => (
                <option key={pm.id} value={pm.id}>
                  {pm.name} ({pm.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Assign Project Engineers</label>
            <div className="grid grid-cols-2 gap-2 p-2 bg-slate-950 rounded-xl border border-slate-800">
              {projectEngineers.map((pe) => (
                <label key={pe.id} className="flex items-center space-x-2 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedEngineers.includes(pe.id)}
                    onChange={() => toggleEngineer(pe.id)}
                    className="rounded accent-sky-500"
                  />
                  <span>{pe.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-400 block mb-1">Planned Start Date</label>
              <input
                type="date"
                value={plannedStartDate}
                onChange={(e) => setPlannedStartDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Planned Completion Date</label>
              <input
                type="date"
                value={plannedCompletionDate}
                onChange={(e) => setPlannedCompletionDate(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-100"
              />
            </div>
          </div>

          {errorMsg && <p className="text-rose-400 text-xs font-semibold">{errorMsg}</p>}

          <button
            type="submit"
            className="w-full py-2.5 bg-[#0073e6] hover:bg-sky-500 text-white rounded-xl text-xs font-bold transition-colors mt-2 shadow-lg shadow-sky-600/30"
          >
            Create & Initialize Project
          </button>
        </form>
      </div>
    </div>
  );
}
