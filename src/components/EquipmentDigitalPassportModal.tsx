import React, { useState } from 'react';
import { Project, HvacEquipment, HvacTechnicalReading, User } from '../types';
import {
  QrCode,
  Wrench,
  Gauge,
  Zap,
  Activity,
  AlertTriangle,
  CheckCircle2,
  X,
  Plus,
  Sparkles,
  ShieldCheck,
  Download,
  Clock,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';

interface EquipmentDigitalPassportModalProps {
  project: Project;
  equipment: HvacEquipment;
  currentUser: User;
  isOpen: boolean;
  onClose: () => void;
  onUpdateProject?: (updatedProject: Project, auditMessage?: string) => void;
}

export const EquipmentDigitalPassportModal: React.FC<EquipmentDigitalPassportModalProps> = ({
  project,
  equipment,
  currentUser,
  isOpen,
  onClose,
  onUpdateProject,
}) => {
  const [activeTab, setActiveTab] = useState<'PASSPORT' | 'READINGS' | 'ADD_READING'>('PASSPORT');

  // Form state for adding new technical reading
  const [voltR, setVoltR] = useState('400');
  const [voltY, setVoltY] = useState('400');
  const [voltB, setVoltB] = useState('402');
  const [currR, setCurrR] = useState('85');
  const [currY, setCurrY] = useState('84');
  const [currB, setCurrB] = useState('86');
  const [chwIn, setChwIn] = useState('12.5');
  const [chwOut, setChwOut] = useState('6.5');
  const [flowRate, setFlowRate] = useState('120');
  const [diffPressure, setDiffPressure] = useState('180');
  const [suctionPress, setSuctionPress] = useState('4.2');
  const [dischargePress, setDischargePress] = useState('18.5');
  const [compressorStatus, setCompressorStatus] = useState<HvacTechnicalReading['compressorRunStatus']>('NORMAL_RUN');
  const [bmsStatus, setBmsStatus] = useState<HvacTechnicalReading['bmsCommunicationStatus']>('CONNECTED');
  const [alarms, setAlarms] = useState('');
  const [remarks, setRemarks] = useState('');

  if (!isOpen) return null;

  const existingReadings: HvacTechnicalReading[] = (project.technicalReadings || []).filter(
    (r) => r.equipmentId === equipment.id || r.equipmentTag === equipment.tagNo
  );

  const calculatedDeltaT = (parseFloat(chwIn) - parseFloat(chwOut)).toFixed(1);

  // dyAI Automated Technical Diagnostics
  const diagnostics: Array<{ title: string; severity: 'NORMAL' | 'WARNING' | 'CRITICAL'; message: string }> = [];
  const deltaTNum = parseFloat(calculatedDeltaT);
  if (!isNaN(deltaTNum)) {
    if (deltaTNum < 4.0) {
      diagnostics.push({
        title: 'Low ΔT Syndrome Detected',
        severity: 'WARNING',
        message: `Temperature difference (ΔT = ${deltaTNum}°C) is lower than Daikin optimal 5.5°C–6.0°C baseline. Check 2-way modulating valve bypass and secondary pump throttling.`,
      });
    } else {
      diagnostics.push({
        title: 'Optimal ΔT Hydronic Balance',
        severity: 'NORMAL',
        message: `ΔT = ${deltaTNum}°C indicates healthy chilled water coil thermal transfer.`,
      });
    }
  }

  const disPressNum = parseFloat(dischargePress);
  if (!isNaN(disPressNum) && disPressNum > 23.0) {
    diagnostics.push({
      title: 'High Condensing / Discharge Pressure',
      severity: 'CRITICAL',
      message: `Discharge pressure (${disPressNum} bar) exceeds normal operating range. Inspect condenser microchannel coils for fouling or fan motor stage operation.`,
    });
  }

  const handleSaveReading = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateProject) return;

    const newReading: HvacTechnicalReading = {
      id: `reading-${Date.now()}`,
      equipmentId: equipment.id,
      equipmentTag: equipment.tagNo,
      recordedAt: new Date().toISOString(),
      recordedBy: currentUser.name,
      voltageR: parseFloat(voltR) || undefined,
      voltageY: parseFloat(voltY) || undefined,
      voltageB: parseFloat(voltB) || undefined,
      currentR: parseFloat(currR) || undefined,
      currentY: parseFloat(currY) || undefined,
      currentB: parseFloat(currB) || undefined,
      chwEnteringTemp: parseFloat(chwIn) || undefined,
      chwLeavingTemp: parseFloat(chwOut) || undefined,
      deltaT: parseFloat(calculatedDeltaT) || undefined,
      waterFlowRate: parseFloat(flowRate) || undefined,
      differentialPressure: parseFloat(diffPressure) || undefined,
      suctionPressure: parseFloat(suctionPress) || undefined,
      dischargePressure: parseFloat(dischargePress) || undefined,
      compressorRunStatus: compressorStatus,
      bmsCommunicationStatus: bmsStatus,
      activeAlarms: alarms ? alarms.split(',').map((a) => a.trim()) : [],
      notes: remarks,
    };

    const updatedReadings = [...(project.technicalReadings || []), newReading];
    const updatedProject: Project = {
      ...project,
      technicalReadings: updatedReadings,
      updatedAt: new Date().toISOString(),
    };

    onUpdateProject(updatedProject, `Recorded HVAC Commissioning Readings for ${equipment.tagNo}`);
    setActiveTab('READINGS');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-5 my-6 text-slate-100">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-sky-500/10 border border-sky-500/30 text-sky-400 rounded-xl">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-mono text-xs px-2 py-0.5 bg-sky-500/20 text-sky-300 rounded font-bold">
                  {equipment.tagNo}
                </span>
                <h2 className="text-base font-bold text-slate-100">
                  {equipment.modelNumber || 'Daikin HVAC Unit'}
                </h2>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Equipment Digital Passport & HVAC Technical Commissioning Telemetry
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center space-x-2 border-b border-slate-800 pb-2 text-xs font-bold">
          <button
            onClick={() => setActiveTab('PASSPORT')}
            className={`px-3.5 py-1.5 rounded-xl border transition-all ${
              activeTab === 'PASSPORT'
                ? 'bg-sky-600 border-sky-500 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            Digital Passport Profile
          </button>
          <button
            onClick={() => setActiveTab('READINGS')}
            className={`px-3.5 py-1.5 rounded-xl border transition-all flex items-center space-x-1.5 ${
              activeTab === 'READINGS'
                ? 'bg-sky-600 border-sky-500 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Gauge className="w-3.5 h-3.5" />
            <span>Commissioning Readings ({existingReadings.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('ADD_READING')}
            className={`px-3.5 py-1.5 rounded-xl border transition-all flex items-center space-x-1.5 ${
              activeTab === 'ADD_READING'
                ? 'bg-emerald-600 border-emerald-500 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Technical Reading</span>
          </button>
        </div>

        {/* TAB 1: Digital Passport */}
        {activeTab === 'PASSPORT' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Asset Specifications
                </span>
                <div className="space-y-1.5">
                  <div className="flex justify-between border-b border-slate-800/80 pb-1">
                    <span className="text-slate-400">Tag Number:</span>
                    <span className="font-mono font-bold text-sky-400">{equipment.tagNo}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800/80 pb-1">
                    <span className="text-slate-400">Category:</span>
                    <span className="font-bold text-slate-200">{equipment.category}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800/80 pb-1">
                    <span className="text-slate-400">Model Number:</span>
                    <span className="font-mono text-slate-200">{equipment.modelNumber}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800/80 pb-1">
                    <span className="text-slate-400">Serial Number:</span>
                    <span className="font-mono text-slate-200">{equipment.serialNumber || 'DAIKIN-SN-99824'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Location / Plant Room:</span>
                    <span className="text-slate-200">{equipment.locationArea || project.location}</span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Lifecycle & Warranty
                </span>
                <div className="space-y-1.5">
                  <div className="flex justify-between border-b border-slate-800/80 pb-1">
                    <span className="text-slate-400">Project:</span>
                    <span className="font-bold text-slate-200 truncate max-w-[160px]">{project.projectName}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800/80 pb-1">
                    <span className="text-slate-400">Responsible Engineer:</span>
                    <span className="font-bold text-sky-300">{project.inCharge || 'Yahia Hamdieh'}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800/80 pb-1">
                    <span className="text-slate-400">Installation Date:</span>
                    <span className="font-mono text-slate-300">{equipment.installationDate || '2026-08-01'}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-800/80 pb-1">
                    <span className="text-slate-400">Commissioning Date:</span>
                    <span className="font-mono text-emerald-400">{equipment.commissioningDate || 'In Progress'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Warranty Status:</span>
                    <span className="text-emerald-400 font-bold">Daikin 2-Year Comprehensive</span>
                  </div>
                </div>
              </div>
            </div>

            {/* QR Passport Badge */}
            <div className="p-4 bg-gradient-to-r from-slate-950 to-sky-950/40 border border-sky-500/30 rounded-xl flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-14 h-14 bg-white p-1 rounded-lg flex items-center justify-center">
                  <QrCode className="w-12 h-12 text-slate-950" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-100">Digital Asset QR Code Activated</h4>
                  <p className="text-[11px] text-slate-400">
                    Scanning on mobile plant room site opens digital passport, readings & warranty records.
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 bg-sky-500/20 text-sky-300 border border-sky-500/30 text-xs font-bold rounded-xl">
                Ready for Site Print
              </span>
            </div>
          </div>
        )}

        {/* TAB 2: Historical Readings */}
        {activeTab === 'READINGS' && (
          <div className="space-y-3">
            {existingReadings.length === 0 ? (
              <div className="p-8 text-center bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                <Gauge className="w-8 h-8 text-slate-500 mx-auto" />
                <p className="text-xs font-bold text-slate-300">No Technical Readings Recorded Yet</p>
                <p className="text-[11px] text-slate-500">
                  Click &quot;Log Technical Reading&quot; to capture voltage, current, temperatures, ΔT, and refrigerant pressures.
                </p>
                <button
                  onClick={() => setActiveTab('ADD_READING')}
                  className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded-xl shadow mt-2"
                >
                  Log First Reading
                </button>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {existingReadings.map((r, idx) => (
                  <div key={r.id || idx} className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="font-bold text-sky-400 flex items-center space-x-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{new Date(r.recordedAt).toLocaleString()} by {r.recordedBy}</span>
                      </span>
                      <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 rounded text-[10px] font-bold">
                        Status: {r.compressorRunStatus || 'NORMAL_RUN'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono text-[11px]">
                      <div className="p-2 bg-slate-900 rounded-lg">
                        <span className="text-slate-500 block text-[10px]">CHW In / Out</span>
                        <strong className="text-slate-100">{r.chwEnteringTemp}°C / {r.chwLeavingTemp}°C</strong>
                      </div>
                      <div className="p-2 bg-slate-900 rounded-lg">
                        <span className="text-slate-500 block text-[10px]">Thermal ΔT</span>
                        <strong className="text-emerald-400 font-bold">{r.deltaT}°C</strong>
                      </div>
                      <div className="p-2 bg-slate-900 rounded-lg">
                        <span className="text-slate-500 block text-[10px]">Suction / Disch.</span>
                        <strong className="text-slate-100">{r.suctionPressure} bar / {r.dischargePressure} bar</strong>
                      </div>
                      <div className="p-2 bg-slate-900 rounded-lg">
                        <span className="text-slate-500 block text-[10px]">Current (R/Y/B)</span>
                        <strong className="text-slate-100">{r.currentR}A / {r.currentY}A / {r.currentB}A</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Add Technical Reading Form */}
        {activeTab === 'ADD_READING' && (
          <form onSubmit={handleSaveReading} className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              {/* Voltage */}
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Voltage R-Y-B (V)</label>
                <div className="grid grid-cols-3 gap-1">
                  <input
                    type="number"
                    value={voltR}
                    onChange={(e) => setVoltR(e.target.value)}
                    placeholder="R"
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 font-mono text-xs focus:border-sky-500 focus:outline-none"
                  />
                  <input
                    type="number"
                    value={voltY}
                    onChange={(e) => setVoltY(e.target.value)}
                    placeholder="Y"
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 font-mono text-xs focus:border-sky-500 focus:outline-none"
                  />
                  <input
                    type="number"
                    value={voltB}
                    onChange={(e) => setVoltB(e.target.value)}
                    placeholder="B"
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 font-mono text-xs focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Current */}
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Current R-Y-B (A)</label>
                <div className="grid grid-cols-3 gap-1">
                  <input
                    type="number"
                    value={currR}
                    onChange={(e) => setCurrR(e.target.value)}
                    placeholder="R"
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 font-mono text-xs focus:border-sky-500 focus:outline-none"
                  />
                  <input
                    type="number"
                    value={currY}
                    onChange={(e) => setCurrY(e.target.value)}
                    placeholder="Y"
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 font-mono text-xs focus:border-sky-500 focus:outline-none"
                  />
                  <input
                    type="number"
                    value={currB}
                    onChange={(e) => setCurrB(e.target.value)}
                    placeholder="B"
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 font-mono text-xs focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* CHW In/Out */}
              <div>
                <label className="text-slate-400 font-semibold block mb-1">
                  CHW In / Out Temp (°C) & [ΔT = {calculatedDeltaT}°C]
                </label>
                <div className="grid grid-cols-2 gap-1">
                  <input
                    type="number"
                    step="0.1"
                    value={chwIn}
                    onChange={(e) => setChwIn(e.target.value)}
                    placeholder="In °C"
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 font-mono text-xs focus:border-sky-500 focus:outline-none"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={chwOut}
                    onChange={(e) => setChwOut(e.target.value)}
                    placeholder="Out °C"
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 font-mono text-xs focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Flow Rate & DP */}
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Flow (L/s) & DP (kPa)</label>
                <div className="grid grid-cols-2 gap-1">
                  <input
                    type="number"
                    value={flowRate}
                    onChange={(e) => setFlowRate(e.target.value)}
                    placeholder="Flow L/s"
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 font-mono text-xs focus:border-sky-500 focus:outline-none"
                  />
                  <input
                    type="number"
                    value={diffPressure}
                    onChange={(e) => setDiffPressure(e.target.value)}
                    placeholder="DP kPa"
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 font-mono text-xs focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Suction & Discharge */}
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Suction / Discharge (bar)</label>
                <div className="grid grid-cols-2 gap-1">
                  <input
                    type="number"
                    step="0.1"
                    value={suctionPress}
                    onChange={(e) => setSuctionPress(e.target.value)}
                    placeholder="Suction"
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 font-mono text-xs focus:border-sky-500 focus:outline-none"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={dischargePress}
                    onChange={(e) => setDischargePress(e.target.value)}
                    placeholder="Discharge"
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 font-mono text-xs focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Status */}
              <div>
                <label className="text-slate-400 font-semibold block mb-1">Compressor & BMS Status</label>
                <div className="grid grid-cols-2 gap-1">
                  <select
                    value={compressorStatus}
                    onChange={(e) => setCompressorStatus(e.target.value as any)}
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 text-xs focus:border-sky-500 focus:outline-none"
                  >
                    <option value="NORMAL_RUN">Normal Run</option>
                    <option value="STANDBY">Standby</option>
                    <option value="TRIP">Trip / Fault</option>
                    <option value="PART_LOAD">Part Load</option>
                  </select>
                  <select
                    value={bmsStatus}
                    onChange={(e) => setBmsStatus(e.target.value as any)}
                    className="bg-slate-950 border border-slate-800 rounded-lg p-2 text-slate-100 text-xs focus:border-sky-500 focus:outline-none"
                  >
                    <option value="CONNECTED">BMS Connected</option>
                    <option value="DISCONNECTED">Disconnected</option>
                    <option value="SIMULATED">Simulated</option>
                  </select>
                </div>
              </div>
            </div>

            {/* AI Diagnostics Box */}
            {diagnostics.length > 0 && (
              <div className="p-3 bg-sky-950/30 border border-sky-500/30 rounded-xl space-y-1.5 text-xs">
                <span className="font-bold text-sky-300 flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                  <span>dyAI Real-Time Technical Diagnostic:</span>
                </span>
                {diagnostics.map((d, i) => (
                  <p key={i} className="text-[11px] text-slate-300 leading-relaxed">
                    • <strong>{d.title}:</strong> {d.message}
                  </p>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('PASSPORT')}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white text-xs font-bold rounded-xl shadow flex items-center space-x-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Save Commissioning Reading</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
