import React, { useState } from 'react';
import { Project, User, SnagItem, PermitRecord, ManpowerAttendance, VariationRecord, EngineeringCalculation, EquipmentComparison } from '../types';
import { DaikinLogo } from './DaikinLogo';
import {
  FileCheck2,
  CheckCircle2,
  AlertOctagon,
  XCircle,
  FileSpreadsheet,
  QrCode,
  Camera,
  Users,
  ShieldCheck,
  DollarSign,
  Layers,
  Calculator,
  Sliders,
  X,
  Upload,
  Plus,
  ArrowRight,
  Sparkles
} from 'lucide-react';

interface HandoverAndOperationsModalProps {
  project: Project;
  currentUser: User;
  onClose: () => void;
  onUpdateProject: (updated: Project) => void;
}

export const HandoverAndOperationsModal: React.FC<HandoverAndOperationsModalProps> = ({
  project,
  currentUser,
  onClose,
  onUpdateProject,
}) => {
  const [activeTab, setActiveTab] = useState<
    | 'COMMISSIONING_GATE'
    | 'ASSET_QR'
    | 'BEFORE_AFTER_PHOTOS'
    | 'SNAG_ANALYTICS'
    | 'MANPOWER_PERMITS'
    | 'VARIATIONS_FINANCIAL'
    | 'DOC_CLASSIFICATION'
    | 'ENGINEERING_CALCS'
  >('COMMISSIONING_GATE');

  // Local state for interactive additions
  const [snags, setSnags] = useState<SnagItem[]>(project.snags || [
    {
      id: 'sng-1',
      title: 'Chilled water pipe insulation wrap incomplete near pump flange',
      locationArea: 'Roof Mechanical Room',
      subcontractor: 'Cooling Dynamics Contracting',
      severity: 'HIGH',
      status: 'OPEN',
      identifiedDate: '2026-08-01',
      beforePhotoUrl: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80',
      remarks: 'Requires Armaflex insulation sealant replacement.',
    },
    {
      id: 'sng-2',
      title: 'FAHU-02 damper control wiring label missing',
      locationArea: 'Level 3 Plant Room',
      subcontractor: 'BMS Controls ME Ltd',
      severity: 'MEDIUM',
      status: 'CLOSED',
      identifiedDate: '2026-07-28',
      closedDate: '2026-08-05',
      beforePhotoUrl: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=600&q=80',
      afterPhotoUrl: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80',
      remarks: 'Wire tag replaced and tested OK.',
    }
  ]);

  const [permits, setPermits] = useState<PermitRecord[]>(project.permits || [
    {
      id: 'pmt-1',
      permitType: 'PTW',
      referenceNo: 'PTW-2026-0882',
      validFrom: '2026-08-08',
      validTo: '2026-08-15',
      approvedBy: 'Yahia Hamdieh',
      status: 'APPROVED',
      locationArea: 'Primary Chiller Yard',
    },
    {
      id: 'pmt-2',
      permitType: 'SHUTDOWN',
      referenceNo: 'SHT-2026-0112',
      validFrom: '2026-08-10',
      validTo: '2026-08-11',
      approvedBy: 'Khalid Al-Mansoori',
      status: 'APPROVED',
      locationArea: 'Substation B - Main Feeder Isolation',
    }
  ]);

  const [manpower, setManpower] = useState<ManpowerAttendance[]>(project.manpower || [
    {
      id: 'mp-1',
      date: new Date().toISOString().slice(0, 10),
      subcontractor: 'Cooling Dynamics Contracting',
      supervisorName: 'Tariq Mahmoud',
      technicianCount: 14,
      totalManHours: 112,
      workArea: 'Roof Chiller Piping & Armaflex Insulation',
    },
    {
      id: 'mp-2',
      date: new Date().toISOString().slice(0, 10),
      subcontractor: 'Daikin Certified Controls',
      supervisorName: 'Ahmad Farooq',
      technicianCount: 6,
      totalManHours: 48,
      workArea: 'CPM Panel Sensor Calibration & Gateway Verification',
    }
  ]);

  const [variations, setVariations] = useState<VariationRecord[]>(project.variations || [
    {
      id: 'var-1',
      title: 'Additional Chilled Water Flow Metering for BMS Integration',
      scopeDescription: 'Supply and installation of two electromagnetic flowmeters for secondary loop.',
      reasonCategory: 'CLIENT_REQUEST',
      estimatedCostAed: 45000,
      approvedAmountAed: 42000,
      status: 'APPROVED',
      dateRaised: '2026-07-20',
      approvedDate: '2026-07-28',
    }
  ]);

  const [calculations] = useState<EngineeringCalculation[]>(project.calculations || [
    {
      id: 'calc-1',
      calcType: 'HEAT_LOAD',
      title: 'ASHRAE RTS Heat Load Assessment — Main Concourse',
      summaryResult: 'Peak Cooling Load: 850 TR (3,000 kW)',
      conductedBy: 'Yahia Hamdieh (Senior Project Engineer)',
      date: '2026-05-12',
      approvedByConsultant: 'Mott MacDonald ME',
    },
    {
      id: 'calc-2',
      calcType: 'PUMP_HEAD',
      title: 'Primary Chilled Water Pump Head Calculation',
      summaryResult: 'Design Head: 28.5 mWC @ 180 l/s',
      conductedBy: 'Yahia Hamdieh',
      date: '2026-05-18',
      approvedByConsultant: 'Mott MacDonald ME',
    }
  ]);

  const [equipmentComparisons] = useState<EquipmentComparison[]>(project.equipmentComparisons || [
    {
      id: 'eqc-1',
      category: 'Water-Cooled Centrifugal Chiller',
      existingUnit: { model: 'Legacy Carrier 19XR', capacityKw: 2400, powerKw: 480, refrigerant: 'R-134a' },
      proposedDaikinUnit: { model: 'Daikin EWWD2400-J', capacityKw: 2450, powerKw: 380, refrigerant: 'R-1234ze (Eco-Friendly)', efficiencyCop: 6.45 },
      energySavingsPercent: 20.8,
      engineeringConclusion: 'Daikin Inverter Magnetic Bearing Chiller delivers 20.8% energy savings with near-silent operation.',
    }
  ]);

  // Handover Readiness Calculation
  const approvedDocsCount = project.documents.filter(d => d.status === 'APPROVED').length;
  const totalDocsCount = Math.max(1, project.documents.length);
  const docScore = (approvedDocsCount / totalDocsCount) * 25;

  const commissionedEquipmentCount = project.equipment.filter(e => e.status === 'COMMISSIONED' || e.status === 'IN_WARRANTY').length;
  const totalEquipmentCount = Math.max(1, project.equipment.length);
  const equipmentScore = (commissionedEquipmentCount / totalEquipmentCount) * 35;

  const closedSnagsCount = snags.filter(s => s.status === 'CLOSED').length;
  const totalSnagsCount = Math.max(1, snags.length);
  const snagScore = (closedSnagsCount / totalSnagsCount) * 20;

  const progressScore = (project.overallProgress / 100) * 20;

  const handoverReadinessPercentage = Math.round(docScore + equipmentScore + snagScore + progressScore);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-5xl overflow-hidden shadow-2xl flex flex-col my-6 max-h-[92vh]">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-sky-950/40 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <DaikinLogo className="h-7" />
            <div className="border-l border-slate-800 pl-3">
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                  {project.projectNumber}
                </span>
                <h2 className="text-base font-bold text-slate-100">{project.projectName} — Operations & Handover Portal</h2>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Commissioning Gates, Equipment Assets, Photo Proof, Snags, Manpower, Financials & Engineering
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Handover Readiness Badge */}
            <div className="px-3.5 py-1.5 bg-slate-950 border border-sky-500/30 rounded-xl text-right">
              <span className="text-[10px] text-slate-400 font-semibold block uppercase">Handover Readiness</span>
              <span className="text-sm font-bold text-sky-400">{handoverReadinessPercentage}% Complete</span>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-xl transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 bg-slate-950/60 overflow-x-auto">
          <button
            onClick={() => setActiveTab('COMMISSIONING_GATE')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'COMMISSIONING_GATE' ? 'border-sky-400 text-sky-400 bg-sky-500/5' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileCheck2 className="w-4 h-4" />
            <span>Commissioning & Water Quality Gate</span>
          </button>

          <button
            onClick={() => setActiveTab('ASSET_QR')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'ASSET_QR' ? 'border-sky-400 text-sky-400 bg-sky-500/5' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>Digital Asset Register & Equipment QRs</span>
          </button>

          <button
            onClick={() => setActiveTab('BEFORE_AFTER_PHOTOS')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'BEFORE_AFTER_PHOTOS' ? 'border-sky-400 text-sky-400 bg-sky-500/5' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>Photo Proof & Before/After</span>
          </button>

          <button
            onClick={() => setActiveTab('SNAG_ANALYTICS')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'SNAG_ANALYTICS' ? 'border-sky-400 text-sky-400 bg-sky-500/5' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <AlertOctagon className="w-4 h-4" />
            <span>Snag Workflow & Analytics ({snags.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('MANPOWER_PERMITS')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'MANPOWER_PERMITS' ? 'border-sky-400 text-sky-400 bg-sky-500/5' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Manpower & Permits Tracker</span>
          </button>

          <button
            onClick={() => setActiveTab('VARIATIONS_FINANCIAL')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'VARIATIONS_FINANCIAL' ? 'border-sky-400 text-sky-400 bg-sky-500/5' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>Variations & Financial Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab('DOC_CLASSIFICATION')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'DOC_CLASSIFICATION' ? 'border-sky-400 text-sky-400 bg-sky-500/5' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Document Classifications</span>
          </button>

          <button
            onClick={() => setActiveTab('ENGINEERING_CALCS')}
            className={`px-4 py-3 text-xs font-semibold flex items-center space-x-2 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'ENGINEERING_CALCS' ? 'border-sky-400 text-sky-400 bg-sky-500/5' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>Engineering & Equipment Comparison</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* TAB 1: COMMISSIONING & WATER QUALITY GATE */}
          {activeTab === 'COMMISSIONING_GATE' && (
            <div className="space-y-6">
              <div className="p-4 bg-sky-500/10 border border-sky-500/20 rounded-xl text-xs text-sky-300 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sky-200 text-sm">Chiller Start-Up Commissioning Gate Rules</h3>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    No chiller or major FAHU equipment can be energized until Electrical Power, Water Quality Lab Test, and BMS Control wiring are 100% verified and approved.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {project.commissioning.map((c) => (
                  <div key={c.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-100 text-sm">{c.systemName}</span>
                      <span
                        className={`px-2.5 py-1 rounded text-[10px] font-bold border ${
                          c.overallStatus === 'COMMISSIONED'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                            : c.overallStatus === 'READY_FOR_COMMISSIONING'
                            ? 'bg-sky-500/20 text-sky-300 border-sky-500/30'
                            : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {c.overallStatus.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
                        <span className="text-[10px] text-slate-500 uppercase font-semibold">Water Quality Test</span>
                        <p className={`font-bold mt-1 ${c.waterQualityCheck === 'PASSED' ? 'text-emerald-400' : 'text-amber-400'}`}>
                          {c.waterQualityCheck}
                        </p>
                      </div>

                      <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
                        <span className="text-[10px] text-slate-500 uppercase font-semibold">Electrical Power</span>
                        <p className={`font-bold mt-1 ${c.electricalPowerReady === 'READY' ? 'text-emerald-400' : 'text-amber-400'}`}>
                          {c.electricalPowerReady}
                        </p>
                      </div>

                      <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
                        <span className="text-[10px] text-slate-500 uppercase font-semibold">BMS Gateway Readiness</span>
                        <p className={`font-bold mt-1 ${c.bmsControlsReady === 'READY' ? 'text-emerald-400' : 'text-amber-400'}`}>
                          {c.bmsControlsReady}
                        </p>
                      </div>

                      <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
                        <span className="text-[10px] text-slate-500 uppercase font-semibold">TAB Balancing</span>
                        <p className={`font-bold mt-1 ${c.tabBalancingReady === 'PASSED' ? 'text-emerald-400' : 'text-amber-400'}`}>
                          {c.tabBalancingReady}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: ASSET REGISTER & EQUIPMENT QRS */}
          {activeTab === 'ASSET_QR' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-200">Digital Asset Register & Individual Unit QR Codes</h3>
                  <p className="text-xs text-slate-400">Scan equipment tags on-site to inspect serial numbers, installation dates, and warranty certificates.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {project.equipment.map((eq) => (
                  <div key={eq.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs flex justify-between items-start">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                          {eq.tagNo}
                        </span>
                        <span className="font-bold text-slate-100">{eq.category}</span>
                      </div>
                      <p className="text-slate-300 font-mono mt-1">{eq.modelNumber}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Location: {eq.locationArea}</p>
                      <div className="flex items-center space-x-2 mt-2">
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-slate-800 text-slate-300">
                          Status: {eq.status}
                        </span>
                      </div>
                    </div>

                    <div className="p-2 bg-white rounded-lg text-slate-900 flex flex-col items-center">
                      <QrCode className="w-12 h-12 text-slate-900" />
                      <span className="text-[8px] font-mono font-bold mt-1">{eq.tagNo}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: PHOTO PROOF & BEFORE/AFTER */}
          {activeTab === 'BEFORE_AFTER_PHOTOS' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-200">Before & After Side-By-Side Comparison</h3>
              <p className="text-xs text-slate-400">Compare original site conditions against completed Daikin HVAC installation.</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-amber-400 uppercase tracking-wider block">Before Intervention</span>
                  <div className="aspect-video bg-slate-950 rounded-xl border border-slate-800 overflow-hidden relative">
                    <img
                      src="https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80"
                      alt="Before"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 left-2 px-2 py-1 bg-slate-900/90 text-white text-[10px] rounded font-mono">
                      Site Demolition Phase • Uninsulated Pipes
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider block">After Daikin Execution</span>
                  <div className="aspect-video bg-slate-950 rounded-xl border border-slate-800 overflow-hidden relative">
                    <img
                      src="https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=800&q=80"
                      alt="After"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 left-2 px-2 py-1 bg-slate-900/90 text-white text-[10px] rounded font-mono">
                      Completed Armaflex Wrap & Daikin CPM Panel
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SNAG WORKFLOW & RECURRING ANALYTICS */}
          {activeTab === 'SNAG_ANALYTICS' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-200">Site Snag List & Subcontractor Quality Analytics</h3>
                  <p className="text-xs text-slate-400">Track open items from identification through rectification and final inspection.</p>
                </div>
              </div>

              <div className="space-y-3">
                {snags.map((s) => (
                  <div key={s.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-100">{s.title}</span>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                          s.severity === 'HIGH' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'bg-amber-500/20 text-amber-300'
                        }`}>
                          {s.severity} SEVERITY
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        s.status === 'CLOSED' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-sky-500/20 text-sky-300'
                      }`}>
                        {s.status}
                      </span>
                    </div>

                    <div className="flex items-center space-x-4 text-[11px] text-slate-400">
                      <span>Area: {s.locationArea}</span>
                      <span>Subcontractor: {s.subcontractor}</span>
                      <span>Identified: {s.identifiedDate}</span>
                    </div>

                    {s.remarks && <p className="text-slate-300 italic text-[11px]">{s.remarks}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: MANPOWER & PERMITS */}
          {activeTab === 'MANPOWER_PERMITS' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Permits */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-200">Site Permits to Work (PTW)</h3>
                <div className="space-y-2">
                  {permits.map((p) => (
                    <div key={p.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1 text-xs">
                      <div className="flex justify-between font-bold text-slate-100">
                        <span>{p.permitType} — {p.referenceNo}</span>
                        <span className="text-emerald-400">{p.status}</span>
                      </div>
                      <p className="text-[11px] text-slate-400">Area: {p.locationArea}</p>
                      <p className="text-[10px] text-slate-500 font-mono">Valid: {p.validFrom} to {p.validTo} | Approved By: {p.approvedBy}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Daily Manpower */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-200">Daily Subcontractor Manpower Attendance</h3>
                <div className="space-y-2">
                  {manpower.map((m) => (
                    <div key={m.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1 text-xs">
                      <div className="flex justify-between font-bold text-slate-100">
                        <span>{m.subcontractor}</span>
                        <span className="text-sky-400">{m.technicianCount} Technicians ({m.totalManHours} hrs)</span>
                      </div>
                      <p className="text-[11px] text-slate-400">Supervisor: {m.supervisorName} | Area: {m.workArea}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: VARIATIONS & FINANCIALS */}
          {activeTab === 'VARIATIONS_FINANCIAL' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">Original Contract Value</span>
                  <p className="text-sm font-bold text-slate-100 mt-1">AED {(project.commercialValueAed || 1250000).toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">Approved Variations</span>
                  <p className="text-sm font-bold text-emerald-400 mt-1">AED 42,000</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">Total Adjusted Contract</span>
                  <p className="text-sm font-bold text-sky-400 mt-1">AED {((project.commercialValueAed || 1250000) + 42000).toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">Remaining Unbilled</span>
                  <p className="text-sm font-bold text-amber-400 mt-1">AED {(project.remainingValueAed || 450000).toLocaleString()}</p>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-200">Variation Orders Register</h4>
                {variations.map((v) => (
                  <div key={v.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs space-y-1">
                    <div className="flex justify-between font-bold text-slate-100">
                      <span>{v.title}</span>
                      <span className="text-emerald-400">AED {v.approvedAmountAed?.toLocaleString()} ({v.status})</span>
                    </div>
                    <p className="text-[11px] text-slate-400">{v.scopeDescription}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 7: DOCUMENT CLASSIFICATIONS */}
          {activeTab === 'DOC_CLASSIFICATION' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-200">Document Security Classification & Revision Register</h3>
              <div className="space-y-2">
                {project.documents.map((d) => (
                  <div key={d.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs flex items-center justify-between">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-100">{d.title}</span>
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-slate-800 text-slate-300 font-mono">
                          {d.revision}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          {d.classification || 'INTERNAL'}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1">
                        Category: {d.category} | Uploaded By: {d.uploadedBy} | Status: {d.status}
                      </p>
                    </div>

                    <span className={`px-2.5 py-1 rounded text-[10px] font-bold ${
                      d.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                    }`}>
                      {d.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 8: ENGINEERING & EQUIPMENT COMPARISON */}
          {activeTab === 'ENGINEERING_CALCS' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-200">Approved Engineering Calculations Library</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {calculations.map((calc) => (
                    <div key={calc.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs space-y-1">
                      <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        {calc.calcType}
                      </span>
                      <h4 className="font-bold text-slate-100 mt-1">{calc.title}</h4>
                      <p className="text-emerald-400 font-mono font-bold mt-1">{calc.summaryResult}</p>
                      <p className="text-[10px] text-slate-500 mt-2">Conducted By: {calc.conductedBy} | Consultant Approved: {calc.approvedByConsultant}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-200">Equipment Comparison & Energy Savings Analysis</h3>
                {equipmentComparisons.map((eqc) => (
                  <div key={eqc.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs space-y-3">
                    <div className="flex justify-between items-center font-bold text-slate-100">
                      <span>{eqc.category}</span>
                      <span className="text-emerald-400 text-sm">{eqc.energySavingsPercent}% Energy Reduction</span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 bg-slate-900 p-3 rounded-xl">
                      <div>
                        <span className="text-[10px] text-slate-500 uppercase font-semibold block">Existing Legacy Unit</span>
                        <p className="font-bold text-slate-300 mt-0.5">{eqc.existingUnit.model}</p>
                        <p className="text-[10px] text-slate-400 font-mono">Power: {eqc.existingUnit.powerKw} kW | Ref: {eqc.existingUnit.refrigerant}</p>
                      </div>

                      <div>
                        <span className="text-[10px] text-sky-400 uppercase font-semibold block">Proposed Daikin Inverter Unit</span>
                        <p className="font-bold text-sky-300 mt-0.5">{eqc.proposedDaikinUnit.model}</p>
                        <p className="text-[10px] text-slate-400 font-mono">Power: {eqc.proposedDaikinUnit.powerKw} kW | COP: {eqc.proposedDaikinUnit.efficiencyCop}</p>
                      </div>
                    </div>

                    <p className="text-slate-300 italic text-[11px]">{eqc.engineeringConclusion}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
