import React, { useState } from 'react';
import {
  Project,
  User,
  ProjectStatus,
  PhaseProgress,
  HvacEquipment,
  EquipmentStatus,
  CommissioningTask,
  DelayRecord,
  ClientAction,
  ProjectDocument,
  ProgressPhoto,
  ProgressUpdate,
  Milestone,
  DocumentCategory,
  EquipmentCategory
} from '../types';
import { QRCodeSVG, QRCodeCanvas } from 'qrcode.react';
import { jsPDF } from 'jspdf';
import { generateProjectPdfReport } from '../utils/pdfGenerator';
import { generateProjectExcelReport } from '../utils/excelGenerator';
import { generateEquipmentQrPdf, generateBulkCommissioningChecklistPdf } from '../utils/qrPdfGenerator';
import { HandoverAndOperationsModal } from './HandoverAndOperationsModal';
import { StageGateControlView } from './StageGateControlView';
import { ProjectHealthModal } from './ProjectHealthModal';
import { EquipmentDigitalPassportModal } from './EquipmentDigitalPassportModal';
import { DocumentRevisionModal } from './DocumentRevisionModal';
import { SubmissionDocumentControlView } from './SubmissionDocumentControlView';
import { calculateProjectHealth } from '../utils/projectHealthEngine';
import { RaidRegisterControlView } from './RaidRegisterControlView';
import { RfiTechnicalQueryControlView } from './RfiTechnicalQueryControlView';
import { VariationChangeControlView } from './VariationChangeControlView';
import { ShutdownPtwControlView } from './ShutdownPtwControlView';
import { ProjectDecisionLogView } from './ProjectDecisionLogView';
import { MeetingsMomControlView } from './MeetingsMomControlView';
import { SubcontractorScorecardView } from './SubcontractorScorecardView';
import { BaselineVsForecastScheduleWidget } from './BaselineVsForecastScheduleWidget';
import {
  ArrowLeft,
  Sparkles,
  ShieldAlert,
  QrCode,
  FileDown,
  FileSpreadsheet,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Building,
  Calendar,
  Layers,
  Cpu,
  Flame,
  Gavel,
  Users,
  Award,
  HelpCircle,
  TrendingUp,
  Activity,
  FileText,
  Camera,
  GitPullRequest,
  Lock,
  Eye,
  EyeOff,
  RefreshCw,
  Plus,
  Trash2,
  Edit,
  Send,
  Check,
  X,
  ExternalLink,
  Info,
  Printer,
  Search,
  Filter,
  CheckSquare,
  Square
} from 'lucide-react';

interface ProjectDetailViewProps {
  project: Project;
  currentUser: User;
  onBack: () => void;
  onUpdateProject: (updated: Project) => void;
  onQrControl: (projectId: string, action: string, expiryDate?: string) => void;
  onSubmitUpdate: (projectId: string, action: string, payload?: any, pmComments?: string, isQrVisible?: boolean) => void;
  onDeleteProject?: (projectId: string) => Promise<{ success: boolean; error?: string } | void> | void;
}

export function ProjectDetailView({
  project,
  currentUser,
  onBack,
  onUpdateProject,
  onQrControl,
  onSubmitUpdate,
  onDeleteProject,
}: ProjectDetailViewProps) {
  const [activeTab, setActiveTab] = useState<
    | 'overview'
    | 'raid'
    | 'rfis'
    | 'variations'
    | 'shutdown_ptw'
    | 'decisions'
    | 'meetings'
    | 'subcontractors'
    | 'submissions'
    | 'stage_gates'
    | 'progress'
    | 'equipment'
    | 'commissioning'
    | 'delays'
    | 'documents'
    | 'photos'
    | 'approvals'
    | 'qr'
  >('overview');

  const [showHealthModal, setShowHealthModal] = useState<boolean>(false);
  const [selectedPassportEquipment, setSelectedPassportEquipment] = useState<HvacEquipment | null>(null);
  const [selectedRevisionDoc, setSelectedRevisionDoc] = useState<ProjectDocument | null>(null);
  const [aiInsights, setAiInsights] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [isOperationsModalOpen, setIsOperationsModalOpen] = useState<boolean>(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Forms state
  const [editingPhases, setEditingPhases] = useState<PhaseProgress>({ ...project.phaseProgress });
  const [newDelayTitle, setNewDelayTitle] = useState('');
  const [newDelayCategory, setNewDelayCategory] = useState<DelayRecord['category']>('CLIENT');
  const [newDelayImpact, setNewDelayImpact] = useState<number>(5);
  const [newDelayDesc, setNewDelayDesc] = useState('');
  const [newDelayOwner, setNewDelayOwner] = useState('');

  // New Equipment Form
  const [newEqTag, setNewEqTag] = useState('');
  const [newEqCategory, setNewEqCategory] = useState<EquipmentCategory>('CHILLER');
  const [newEqModel, setNewEqModel] = useState('');
  const [newEqLocation, setNewEqLocation] = useState('');

  // Equipment Selection & Bulk QR Export State
  const [selectedEqIds, setSelectedEqIds] = useState<string[]>([]);
  const [equipmentSearch, setEquipmentSearch] = useState<string>('');
  const [equipmentCategoryFilter, setEquipmentCategoryFilter] = useState<string>('ALL');

  // New Document Form
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocCategory, setNewDocCategory] = useState<DocumentCategory>('Material Submittal');
  const [newDocRev, setNewDocRev] = useState('A');
  const [newDocQrVisible, setNewDocQrVisible] = useState(false);

  // New Photo Form
  const [newPhotoTitle, setNewPhotoTitle] = useState('');
  const [newPhotoArea, setNewPhotoArea] = useState('');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newPhotoStage, setNewPhotoStage] = useState<'BEFORE' | 'DURING' | 'AFTER'>('DURING');
  const [newPhotoQrVisible, setNewPhotoQrVisible] = useState(false);

  // New Weekly Progress Form
  const [updateOverallPct, setUpdateOverallPct] = useState(project.overallProgress);
  const [completedActivitiesText, setCompletedActivitiesText] = useState('');
  const [currentActivitiesText, setCurrentActivitiesText] = useState('');
  const [upcomingActivitiesText, setUpcomingActivitiesText] = useState('');
  const [generalRemarksText, setGeneralRemarksText] = useState('');
  const [updateDelayCategory, setUpdateDelayCategory] = useState<DelayRecord['category'] | 'NONE'>('NONE');
  const [updateDelayDetails, setUpdateDelayDetails] = useState('');
  const [updateDelayValidationErr, setUpdateDelayValidationErr] = useState<string | null>(null);

  const [phaseDelayCategory, setPhaseDelayCategory] = useState<DelayRecord['category'] | 'NONE'>('NONE');
  const [phaseDelayDetails, setPhaseDelayDetails] = useState('');
  const [phaseDelayValidationErr, setPhaseDelayValidationErr] = useState<string | null>(null);

  // AI Insights Handler
  const handleFetchAiInsights = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/project-insights', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify({ projectId: project.id }),
      });
      const data = await res.json();
      if (res.ok) {
        setAiInsights(data.insights);
      } else {
        setAiInsights(`AI Analysis Error: ${data.error}`);
      }
    } catch (e: any) {
      setAiInsights(`Failed to generate AI insights: ${e.message}`);
    } finally {
      setAiLoading(false);
    }
  };

  // Save Phase Progress Changes
  const handleSavePhaseProgress = () => {
    setPhaseDelayValidationErr(null);
    const phaseSum = (Object.values(editingPhases) as number[]).reduce((acc: number, curr: number) => acc + curr, 0);
    const newCalculatedProgress = Math.round(phaseSum / 11);

    if (newCalculatedProgress < project.plannedProgress && phaseDelayCategory === 'NONE') {
      setPhaseDelayValidationErr(
        `MANDATORY DELAY REASON CATEGORIZATION REQUIRED: Calculated overall progress (${newCalculatedProgress}%) is behind planned schedule target (${project.plannedProgress}%). You MUST select a Delay Category (Client, Consultant, Daikin, Subcontractor, etc.) and provide details before saving.`
      );
      return;
    }

    if (phaseDelayCategory !== 'NONE' && !phaseDelayDetails.trim()) {
      setPhaseDelayValidationErr(
        'MANDATORY DELAY DETAILS REQUIRED: Please provide a root cause description for the selected delay category.'
      );
      return;
    }

    let updatedDelays = [...project.delays];
    if (phaseDelayCategory !== 'NONE') {
      const newDelayRecord: DelayRecord = {
        id: `del-${Date.now()}`,
        title: `Phase Progress Adjustment (${phaseDelayCategory}): ${phaseDelayDetails.slice(0, 35)}`,
        category: phaseDelayCategory,
        impactDays: 5,
        description: phaseDelayDetails || 'Delay reason logged during phase progress adjustment.',
        mitigationAction: 'Pending PM & Site Engineer recovery plan',
        responsibleOwner: phaseDelayCategory === 'CLIENT' ? project.client : phaseDelayCategory === 'CONSULTANT' ? project.consultant : 'Daikin Execution Team',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        status: 'OPEN',
        identifiedDate: new Date().toISOString().slice(0, 10),
      };
      updatedDelays.unshift(newDelayRecord);
    }

    const updated = {
      ...project,
      phaseProgress: editingPhases,
      delays: updatedDelays,
    };
    onUpdateProject(updated);
    setPhaseDelayCategory('NONE');
    setPhaseDelayDetails('');
  };

  // Toggle Visibility Helper
  const toggleDocVisibility = (docId: string) => {
    const updatedDocs = project.documents.map((d) =>
      d.id === docId ? { ...d, isQrVisible: !d.isQrVisible } : d
    );
    onUpdateProject({ ...project, documents: updatedDocs });
  };

  const togglePhotoVisibility = (photoId: string) => {
    const updatedPhotos = project.photos.map((p) =>
      p.id === photoId ? { ...p, isQrVisible: !p.isQrVisible } : p
    );
    onUpdateProject({ ...project, photos: updatedPhotos });
  };

  const toggleEquipmentVisibility = (eqId: string) => {
    const updatedEq = project.equipment.map((eq) =>
      eq.id === eqId ? { ...eq, isQrVisible: !eq.isQrVisible } : eq
    );
    onUpdateProject({ ...project, equipment: updatedEq });
  };

  const handleEquipmentStatusChange = (eqId: string, newStatus: EquipmentStatus) => {
    const updatedEq = project.equipment.map((eq) =>
      eq.id === eqId ? { ...eq, status: newStatus } : eq
    );
    onUpdateProject({ ...project, equipment: updatedEq });
  };

  // Add Equipment
  const handleAddEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEqTag || !newEqModel) return;

    const newEq: HvacEquipment = {
      id: `eq-${Date.now()}`,
      tagNo: newEqTag.trim(),
      category: newEqCategory,
      modelNumber: newEqModel.trim(),
      locationArea: newEqLocation.trim() || 'Plant Area',
      status: 'ORDERED',
      isQrVisible: false,
    };

    onUpdateProject({ ...project, equipment: [...project.equipment, newEq] });
    setNewEqTag('');
    setNewEqModel('');
    setNewEqLocation('');
  };

  // Equipment Selection & Bulk QR Export Functions
  const filteredEquipment = project.equipment.filter((eq) => {
    const matchesSearch =
      eq.tagNo.toLowerCase().includes(equipmentSearch.toLowerCase()) ||
      eq.modelNumber.toLowerCase().includes(equipmentSearch.toLowerCase()) ||
      eq.locationArea.toLowerCase().includes(equipmentSearch.toLowerCase());
    const matchesCategory =
      equipmentCategoryFilter === 'ALL' || eq.category === equipmentCategoryFilter;
    return matchesSearch && matchesCategory;
  });

  const toggleSelectAllEquipment = () => {
    if (selectedEqIds.length === filteredEquipment.length && filteredEquipment.length > 0) {
      setSelectedEqIds([]);
    } else {
      setSelectedEqIds(filteredEquipment.map((eq) => eq.id));
    }
  };

  const toggleSelectEquipment = (id: string) => {
    if (selectedEqIds.includes(id)) {
      setSelectedEqIds(selectedEqIds.filter((item) => item !== id));
    } else {
      setSelectedEqIds([...selectedEqIds, id]);
    }
  };

  const selectQrVisibleEquipment = () => {
    const qrVisibleIds = filteredEquipment.filter((eq) => eq.isQrVisible).map((eq) => eq.id);
    setSelectedEqIds(qrVisibleIds);
  };

  const handleExportSelectedQrPdf = () => {
    const itemsToExport = project.equipment.filter((eq) => selectedEqIds.includes(eq.id));
    if (itemsToExport.length === 0) {
      alert('Please select at least one HVAC equipment item to export QR codes.');
      return;
    }

    const qrDataUrls: Record<string, string> = {};
    itemsToExport.forEach((eq) => {
      const canvas = document.getElementById(`qr-canvas-${eq.id}`) as HTMLCanvasElement;
      if (canvas) {
        try {
          qrDataUrls[eq.id] = canvas.toDataURL('image/png');
        } catch (err) {
          console.error(`Failed to export canvas for equipment ${eq.id}`, err);
        }
      }
    });

    generateEquipmentQrPdf(project, itemsToExport, qrDataUrls);
  };

  const handleExportSingleEquipmentQrPdf = (eq: HvacEquipment) => {
    const qrDataUrls: Record<string, string> = {};
    const canvas = document.getElementById(`qr-canvas-${eq.id}`) as HTMLCanvasElement;
    if (canvas) {
      try {
        qrDataUrls[eq.id] = canvas.toDataURL('image/png');
      } catch (err) {
        console.error(`Failed to export canvas for equipment ${eq.id}`, err);
      }
    }
    generateEquipmentQrPdf(project, [eq], qrDataUrls);
  };

  const handleExportSelectedCommissioningPdf = () => {
    const itemsToExport = project.equipment.filter((eq) => selectedEqIds.includes(eq.id));
    if (itemsToExport.length === 0) {
      alert('Please select at least one HVAC equipment item to export commissioning checklists.');
      return;
    }

    const qrDataUrls: Record<string, string> = {};
    itemsToExport.forEach((eq) => {
      const canvas = document.getElementById(`qr-canvas-${eq.id}`) as HTMLCanvasElement;
      if (canvas) {
        try {
          qrDataUrls[eq.id] = canvas.toDataURL('image/png');
        } catch (err) {
          console.error(`Failed to export canvas for equipment ${eq.id}`, err);
        }
      }
    });

    generateBulkCommissioningChecklistPdf(project, itemsToExport, qrDataUrls);
  };

  const handleExportSingleCommissioningPdf = (eq: HvacEquipment) => {
    const qrDataUrls: Record<string, string> = {};
    const canvas = document.getElementById(`qr-canvas-${eq.id}`) as HTMLCanvasElement;
    if (canvas) {
      try {
        qrDataUrls[eq.id] = canvas.toDataURL('image/png');
      } catch (err) {
        console.error(`Failed to export canvas for equipment ${eq.id}`, err);
      }
    }
    generateBulkCommissioningChecklistPdf(project, [eq], qrDataUrls);
  };

  // Add Document
  const handleAddDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocTitle) return;

    const newDoc: ProjectDocument = {
      id: `doc-${Date.now()}`,
      title: newDocTitle.trim(),
      category: newDocCategory,
      revision: newDocRev,
      status: 'SUBMITTED',
      submissionDate: new Date().toISOString().slice(0, 10),
      uploadedBy: currentUser.name,
      lastUpdatedBy: currentUser.name,
      isQrVisible: newDocQrVisible,
    };

    onUpdateProject({ ...project, documents: [...project.documents, newDoc] });
    setNewDocTitle('');
  };

  // Delete Document (Admin Only)
  const handleDeleteDocument = (docId: string) => {
    if (currentUser.role !== 'ADMIN') return;
    const updatedDocs = project.documents.filter((d) => d.id !== docId);
    onUpdateProject({ ...project, documents: updatedDocs });
  };

  // Add Photo
  const handleAddPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhotoTitle) return;

    const newPic: ProgressPhoto = {
      id: `pic-${Date.now()}`,
      url: newPhotoUrl.trim() || 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=800&q=80',
      title: newPhotoTitle.trim(),
      areaLocation: newPhotoArea.trim() || 'Site',
      photoDate: new Date().toISOString().slice(0, 10),
      uploadedBy: currentUser.name,
      stage: newPhotoStage,
      isQrVisible: newPhotoQrVisible,
    };

    onUpdateProject({ ...project, photos: [...project.photos, newPic] });
    setNewPhotoTitle('');
    setNewPhotoUrl('');
    setNewPhotoArea('');
  };

  // Submit Progress Update for Review
  const handleSubmitProgressUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    setUpdateDelayValidationErr(null);

    const overallNum = Number(updateOverallPct);
    const isBehindPlanned = overallNum < project.plannedProgress;
    const isProgressAdjusted = overallNum !== project.overallProgress;

    if ((isBehindPlanned || isProgressAdjusted) && updateDelayCategory === 'NONE') {
      setUpdateDelayValidationErr(
        'MANDATORY DELAY REASON CATEGORIZATION REQUIRED: You are adjusting activity progress percentage or recording a schedule variance. You MUST select a mandatory Delay Reason Category (Client, Consultant, Daikin, Subcontractor, Material, Access, Shutdown, or Technical).'
      );
      return;
    }

    if (updateDelayCategory !== 'NONE' && !updateDelayDetails.trim()) {
      setUpdateDelayValidationErr(
        'MANDATORY DELAY DETAILS REQUIRED: Please specify the root cause description for the selected delay category.'
      );
      return;
    }

    const payload = {
      overallPercentage: overallNum,
      completedActivities: completedActivitiesText.split('\n').filter((l) => l.trim()),
      currentActivities: currentActivitiesText.split('\n').filter((l) => l.trim()),
      upcomingActivities: upcomingActivitiesText.split('\n').filter((l) => l.trim()),
      generalRemarks: generalRemarksText,
      delayReasonCategory: updateDelayCategory,
      delayReasonDetails: updateDelayDetails,
    };

    onSubmitUpdate(project.id, 'CREATE_SUBMIT', payload);
    setCompletedActivitiesText('');
    setCurrentActivitiesText('');
    setUpcomingActivitiesText('');
    setGeneralRemarksText('');
    setUpdateDelayCategory('NONE');
    setUpdateDelayDetails('');
  };

  // Generate Professional PDF Progress Report
  const handleExportPDF = () => {
    generateProjectPdfReport(project);
  };

  return (
    <div className="space-y-6">
      {/* Top Navigation Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-950/80 border border-slate-800 rounded-2xl p-4">
        <div className="flex items-center space-x-3 min-w-0">
          <button
            onClick={onBack}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800 transition-colors shrink-0"
            title="Back to Projects"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center space-x-2 flex-wrap">
              <span className="text-xs font-mono font-bold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20 shrink-0">
                {project.projectNumber}
              </span>
              <h1 className="text-lg font-extrabold text-slate-100 truncate">{project.projectName}</h1>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 truncate">
              Client: <span className="text-slate-200 font-medium">{project.client}</span> • Location: {project.location}
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {/* Handover & Operations Portal Trigger */}
          <button
            onClick={() => setIsOperationsModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white transition-all shadow-md shadow-sky-600/20 whitespace-nowrap"
          >
            <Sliders className="w-4 h-4 text-white" />
            <span>Operations & Handover Portal</span>
          </button>

          {/* Excel Export Trigger */}
          <button
            onClick={() => generateProjectExcelReport(project)}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors shadow-sm whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Download Excel</span>
          </button>

          {/* PDF Export Trigger */}
          <button
            onClick={() => generateProjectPdfReport(project)}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white transition-colors shadow-sm whitespace-nowrap"
          >
            <FileDown className="w-4 h-4" />
            <span>PDF Report</span>
          </button>

          {/* Project Health Engine Diagnostic Button */}
          {(() => {
            const health = calculateProjectHealth(project);
            const badgeColor =
              health.status === 'GREEN'
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30'
                : health.status === 'AMBER'
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 hover:bg-amber-500/30'
                : 'bg-rose-500/20 border-rose-500/40 text-rose-300 hover:bg-rose-500/30';
            return (
              <button
                type="button"
                onClick={() => setShowHealthModal(true)}
                className={`inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all shadow-sm whitespace-nowrap ${badgeColor}`}
                title="Click to inspect Project Health Engine diagnostics, score, and blockers"
              >
                <Activity className="w-4 h-4" />
                <span>Health: {health.status} ({health.score}/100)</span>
              </button>
            );
          })()}

          {/* Client Magic Link Generator */}
          <button
            onClick={async () => {
              try {
                const res = await fetch('/api/internal/magic-links', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'x-user-email': currentUser.email,
                  },
                  body: JSON.stringify({
                    projectId: project.id,
                    clientEmail: `${project.client.toLowerCase().replace(/[^a-z0-9]/g, '')}@client.com`,
                    requiresOtp: true,
                    expiryDays: 7,
                  }),
                });
                const data = await res.json();
                if (res.ok) {
                  const fullUrl = `${window.location.origin}/view/project/${data.magicLink.token}`;
                  navigator.clipboard.writeText(fullUrl);
                  alert(`Client Magic Link Created & Copied to Clipboard!\n\n${fullUrl}\n\nFeatures 7-day expiration, OTP verification requirement, and strict scoped read-only access.`);
                } else {
                  alert(`Failed: ${data.error}`);
                }
              } catch (e: any) {
                alert('Error creating Client Magic Link');
              }
            }}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-600/30 transition-colors whitespace-nowrap"
          >
            <Lock className="w-4 h-4" />
            <span>Generate Client Link</span>
          </button>

          {/* QR View Link */}
          {project.qrConfig?.qrCodeId && (
            <a
              href={`/qr/${project.qrConfig.qrCodeId}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-purple-600/20 border border-purple-500/30 text-purple-300 hover:bg-purple-600/30 transition-colors whitespace-nowrap"
            >
              <QrCode className="w-4 h-4" />
              <span>Public QR Page</span>
              <ExternalLink className="w-3 h-3 ml-0.5" />
            </a>
          )}

          {/* Delete Project Action */}
          {onDeleteProject && (
            <button
              onClick={() => setShowDeleteConfirmModal(true)}
              className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-rose-600/20 border border-rose-500/30 text-rose-300 hover:bg-rose-600/40 hover:text-white transition-all shadow-sm whitespace-nowrap"
              title="Delete this project"
            >
              <Trash2 className="w-4 h-4 text-rose-400" />
              <span>Delete Project</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center space-x-1 border-b border-slate-800 overflow-x-auto pb-1">
        {[
          { id: 'overview', label: 'Overview & Schedule', icon: Activity },
          { id: 'raid', label: 'RAID Register', icon: ShieldAlert },
          { id: 'rfis', label: 'RFI / Technical Queries', icon: HelpCircle },
          { id: 'variations', label: 'Variations & Change Control', icon: TrendingUp },
          { id: 'shutdown_ptw', label: 'Shutdown & PTW', icon: Flame },
          { id: 'decisions', label: 'Decision Log', icon: Gavel },
          { id: 'meetings', label: 'Meetings & MOM', icon: Users },
          { id: 'subcontractors', label: 'Subcontractor Scorecard', icon: Award },
          { id: 'submissions', label: 'Submissions & Document Control', icon: FileSpreadsheet },
          { id: 'stage_gates', label: 'Stage Gates & Quality', icon: ShieldAlert },
          { id: 'progress', label: 'Phase Breakdown & Timeline', icon: Sliders },
          { id: 'equipment', label: 'HVAC Equipment Tracker', icon: Cpu },
          { id: 'commissioning', label: 'Commissioning Dashboard', icon: CheckCircle2 },
          { id: 'delays', label: 'Delays & Client Actions', icon: AlertTriangle },
          { id: 'documents', label: 'Document Matrix', icon: FileText },
          { id: 'photos', label: 'Photo Timeline', icon: Camera },
          { id: 'approvals', label: 'Approval Workflow', icon: GitPullRequest },
          { id: 'qr', label: 'QR Security & Controls', icon: QrCode },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-sky-600/20 border border-sky-500/40 text-sky-300 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-sky-400' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* RAID REGISTER TAB */}
      {activeTab === 'raid' && (
        <RaidRegisterControlView
          project={project}
          currentUser={currentUser}
          onUpdateProject={onUpdateProject}
        />
      )}

      {/* RFI / TECHNICAL QUERY TAB */}
      {activeTab === 'rfis' && (
        <RfiTechnicalQueryControlView
          project={project}
          currentUser={currentUser}
          onUpdateProject={onUpdateProject}
        />
      )}

      {/* VARIATION & CHANGE CONTROL TAB */}
      {activeTab === 'variations' && (
        <VariationChangeControlView
          project={project}
          currentUser={currentUser}
          onUpdateProject={onUpdateProject}
        />
      )}

      {/* SHUTDOWN / PTW TAB */}
      {activeTab === 'shutdown_ptw' && (
        <ShutdownPtwControlView
          project={project}
          currentUser={currentUser}
          onUpdateProject={onUpdateProject}
        />
      )}

      {/* PROJECT DECISION LOG TAB */}
      {activeTab === 'decisions' && (
        <ProjectDecisionLogView
          project={project}
          currentUser={currentUser}
          onUpdateProject={onUpdateProject}
        />
      )}

      {/* MEETINGS & MOM TAB */}
      {activeTab === 'meetings' && (
        <MeetingsMomControlView
          project={project}
          currentUser={currentUser}
          onUpdateProject={onUpdateProject}
        />
      )}

      {/* SUBCONTRACTOR SCORECARD TAB */}
      {activeTab === 'subcontractors' && (
        <SubcontractorScorecardView
          project={project}
          currentUser={currentUser}
        />
      )}

      {/* SUBMISSIONS & DOCUMENT CONTROL TAB */}
      {activeTab === 'submissions' && (
        <SubmissionDocumentControlView
          project={project}
          currentUser={currentUser}
          onUpdateProject={onUpdateProject}
        />
      )}

      {/* STAGE GATES & QUALITY WORKFLOW TAB */}
      {activeTab === 'stage_gates' && (
        <StageGateControlView
          project={project}
          currentUser={currentUser}
          onUpdateProject={onUpdateProject}
        />
      )}

      {/* TAB 1: OVERVIEW & AI INSIGHTS */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Baseline vs Current Forecast Schedule Engine */}
          <BaselineVsForecastScheduleWidget
            project={project}
            currentUser={currentUser}
            onUpdateProject={onUpdateProject}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            {/* Status & Metrics Card */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Core Project Metrics
                </h3>
                <span className="text-xs font-bold text-slate-300">
                  Health Score: <span className="text-emerald-400">{project.healthScore}/100</span>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800">
                  <p className="text-[10px] text-slate-500 uppercase">Overall Actual</p>
                  <p className="text-2xl font-extrabold text-sky-400">{project.overallProgress}%</p>
                </div>
                <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800">
                  <p className="text-[10px] text-slate-500 uppercase">Planned Target</p>
                  <p className="text-2xl font-extrabold text-slate-200">{project.plannedProgress}%</p>
                </div>
                <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800">
                  <p className="text-[10px] text-slate-500 uppercase">Schedule Variance</p>
                  <p className={`text-2xl font-extrabold ${
                    project.overallProgress - project.plannedProgress >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}>
                    {project.overallProgress - project.plannedProgress}%
                  </p>
                </div>
                <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800">
                  <p className="text-[10px] text-slate-500 uppercase">Open Delays</p>
                  <p className="text-2xl font-extrabold text-amber-400">{project.delays.length}</p>
                </div>
              </div>

              {/* Progress Variance Visual Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Progress Completion vs Baseline Schedule</span>
                  <span>{project.overallProgress}% Completed</span>
                </div>
                <div className="w-full bg-slate-900 h-3 rounded-full overflow-hidden p-0.5 border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 rounded-full"
                    style={{ width: `${Math.min(100, project.overallProgress)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Site Progress & Critical Blocker Analysis Card */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                    Site Progress & Critical Blocker Analysis
                  </h3>
                </div>
                <span className="text-xs font-mono font-bold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20">
                  Quarter: {project.quarter || 'Q1 FY26'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                  <p className="text-[10px] text-slate-500 uppercase">Project Value</p>
                  <p className="text-sm font-extrabold text-slate-100 mt-0.5">
                    AED {project.commercialValueAed ? project.commercialValueAed.toLocaleString('en-US', { minimumFractionDigits: 2 }) : '0.00'}
                  </p>
                </div>
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                  <p className="text-[10px] text-slate-500 uppercase">Remaining Unbilled</p>
                  <p className="text-sm font-extrabold text-amber-400 mt-0.5">
                    AED {project.remainingValueAed !== undefined ? project.remainingValueAed.toLocaleString('en-US', { minimumFractionDigits: 2 }) : '0.00'}
                  </p>
                </div>
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                  <p className="text-[10px] text-slate-500 uppercase">Criticality & In-Charge</p>
                  <p className="text-sm font-extrabold text-slate-200 mt-0.5 flex items-center gap-1.5">
                    <span>{project.criticality === 'H' ? 'High' : project.criticality === 'M' ? 'Medium' : project.criticality === 'L' ? 'Low' : 'Normal'}</span>
                    <span className="text-slate-500">• {project.inCharge || 'Yahia'}</span>
                  </p>
                </div>
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                  <p className="text-[10px] text-slate-500 uppercase">Blocker Category</p>
                  <p className="text-sm font-extrabold text-amber-300 mt-0.5">
                    {project.blockerCategory || '—'}
                  </p>
                </div>
              </div>

              {project.nextActionToClose && project.nextActionToClose !== '—' && (
                <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-1 text-xs">
                  <p className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                    Next Action to Close Blocker
                  </p>
                  <p className="text-slate-200 leading-relaxed font-medium">
                    {project.nextActionToClose}
                  </p>
                </div>
              )}

              {project.whyPendingDetails && (
                <div className="p-3.5 bg-slate-900/90 border border-slate-800 rounded-xl space-y-1 text-xs">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Why Pending Details (Site Remarks)
                  </p>
                  <p className="text-slate-300 leading-relaxed italic">
                    "{project.whyPendingDetails}"
                  </p>
                </div>
              )}
            </div>

            {/* AI Executive Briefing */}
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-5 h-5 text-indigo-400" />
                  <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                    Daikin AI Senior Director Executive Briefing
                  </h3>
                </div>
                <button
                  onClick={handleFetchAiInsights}
                  disabled={aiLoading}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
                >
                  {aiLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>{aiLoading ? 'Analyzing...' : 'Generate AI Briefing'}</span>
                </button>
              </div>

              {aiInsights ? (
                <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl text-xs text-slate-200 leading-relaxed font-mono whitespace-pre-wrap">
                  {aiInsights}
                </div>
              ) : (
                <p className="text-xs text-slate-500 text-center py-6 border border-dashed border-slate-800 rounded-xl">
                  Click "Generate AI Briefing" to run a Gemini-powered root cause analysis and schedule recovery plan.
                </p>
              )}
            </div>
          </div>

          {/* Right Column: Stakeholders & Commercial Notes */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Project Stakeholders
              </h3>

              <div className="space-y-3 text-xs">
                <div>
                  <p className="text-slate-500 text-[10px]">Project Manager</p>
                  <p className="font-bold text-slate-200">{project.projectManagerName}</p>
                </div>
                <div>
                  <p className="text-slate-500 text-[10px]">Project Engineers</p>
                  <p className="font-bold text-slate-200">{project.projectEngineerNames.join(', ')}</p>
                </div>
                <div>
                  <p className="text-slate-500 text-[10px]">Consultant</p>
                  <p className="font-bold text-slate-200">{project.consultant}</p>
                </div>
                <div>
                  <p className="text-slate-500 text-[10px]">Main Contractor</p>
                  <p className="font-bold text-slate-200">{project.mainContractor}</p>
                </div>
                {project.fmCompany && (
                  <div>
                    <p className="text-slate-500 text-[10px]">FM Company</p>
                    <p className="font-bold text-slate-200">{project.fmCompany}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 space-y-3">
              <div className="flex items-center space-x-2 text-amber-400">
                <Lock className="w-4 h-4" />
                <h3 className="text-xs font-semibold uppercase tracking-wider">
                  Internal Daikin Notes
                </h3>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed font-mono bg-slate-900 p-3 rounded-xl border border-slate-800">
                {project.internalNotes || 'No internal commercial notes recorded.'}
              </p>
            </div>
          </div>
        </div>
        </div>
      )}

      {/* TAB 2: PHASE BREAKDOWN & TIMELINE */}
      {activeTab === 'progress' && (
        <div className="space-y-6">
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-100">11-Phase Project Breakdown</h3>
                <p className="text-xs text-slate-400">Updates here automatically update the overall completion percentage.</p>
              </div>
              <button
                onClick={handleSavePhaseProgress}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold transition-colors flex items-center space-x-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Save Phase Breakdown</span>
              </button>
            </div>

            {phaseDelayValidationErr && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs font-semibold flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                <span>{phaseDelayValidationErr}</span>
              </div>
            )}

            {/* Mandatory Delay Categorization for Phase Adjustment */}
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center space-x-2 text-amber-400 font-bold text-xs">
                <AlertTriangle className="w-4 h-4" />
                <span>Mandatory Delay Reason Categorization (Required for schedule slips or progress adjustments)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 mb-1 block font-medium">Delay Category</label>
                  <select
                    value={phaseDelayCategory}
                    onChange={(e) => setPhaseDelayCategory(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
                  >
                    <option value="NONE">No Delay / On Schedule</option>
                    <option value="CLIENT">Client Delay (Scope changes, site access, approval delays)</option>
                    <option value="CONSULTANT">Consultant Delay (Material / drawing submittal review delay)</option>
                    <option value="DAIKIN">Daikin Delay (Internal factory lead time, logistics, engineering)</option>
                    <option value="SUBCONTRACTOR">Subcontractor Delay (Civil work readiness, ductwork, piping)</option>
                    <option value="MATERIAL">Material Delay (Supply chain, freight clearance)</option>
                    <option value="ACCESS">Access Delay (Site permits, security clearances)</option>
                    <option value="SHUTDOWN">Shutdown Delay (Facility window restrictions)</option>
                    <option value="TECHNICAL">Technical Variation (On-site design/engineering revision)</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 mb-1 block font-medium">Delay Reason / Root Cause Details</label>
                  <input
                    type="text"
                    placeholder="Details of delay root cause and impacted activities..."
                    value={phaseDelayDetails}
                    onChange={(e) => setPhaseDelayDetails(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {Object.entries(editingPhases).map(([phaseKey, value]) => (
                <div key={phaseKey} className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
                  <div className="flex justify-between font-semibold">
                    <span className="capitalize text-slate-300">{phaseKey.replace(/([A-Z])/g, ' $1')}</span>
                    <span className="text-sky-400 font-bold">{value}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={value}
                    onChange={(e) =>
                      setEditingPhases({ ...editingPhases, [phaseKey]: Number(e.target.value) })
                    }
                    className="w-full accent-sky-500 cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: HVAC EQUIPMENT TRACKER */}
      {activeTab === 'equipment' && (
        <div className="space-y-6">
          {/* Offscreen Canvas Container for QR Code PDF Export */}
          <div style={{ position: 'absolute', left: '-9999px', top: '-9999px', opacity: 0, pointerEvents: 'none' }}>
            {project.equipment.map((eq) => (
              <QRCodeCanvas
                key={eq.id}
                id={`qr-canvas-${eq.id}`}
                value={`${window.location.origin}/qr/${project.qrConfig?.qrCodeId || project.id}?eqTag=${encodeURIComponent(eq.tagNo)}`}
                size={256}
                level="H"
                includeMargin={true}
              />
            ))}
          </div>

          {/* Add Equipment Form */}
          <form onSubmit={handleAddEquipment} className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Cpu className="w-4 h-4 text-sky-400" />
              Register New HVAC Unit / Equipment
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                placeholder="Tag No (e.g. CH-03, AHU-01)"
                value={newEqTag}
                onChange={(e) => setNewEqTag(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
                required
              />
              <select
                value={newEqCategory}
                onChange={(e) => setNewEqCategory(e.target.value as any)}
                className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
              >
                <option value="CHILLER">Chiller</option>
                <option value="AHU">AHU</option>
                <option value="FAHU">FAHU</option>
                <option value="PUMP">Pump</option>
                <option value="FCU">FCU</option>
                <option value="VRV">VRV</option>
                <option value="DX_UNIT">DX Unit</option>
              </select>
              <input
                type="text"
                placeholder="Model Number"
                value={newEqModel}
                onChange={(e) => setNewEqModel(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
                required
              />
              <input
                type="text"
                placeholder="Location / Area"
                value={newEqLocation}
                onChange={(e) => setNewEqLocation(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold transition-colors"
            >
              Add Equipment Item
            </button>
          </form>

          {/* Search, Category Filter & Selection Toolbar */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              {/* Search & Category Filter */}
              <div className="flex flex-1 items-center space-x-3">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search by Tag No, Model, or Location..."
                    value={equipmentSearch}
                    onChange={(e) => setEquipmentSearch(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="relative w-44">
                  <Filter className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
                  <select
                    value={equipmentCategoryFilter}
                    onChange={(e) => setEquipmentCategoryFilter(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                  >
                    <option value="ALL">All Categories</option>
                    <option value="CHILLER">Chillers</option>
                    <option value="AHU">AHUs</option>
                    <option value="FAHU">FAHUs</option>
                    <option value="PUMP">Pumps</option>
                    <option value="FCU">FCUs</option>
                    <option value="VRV">VRVs</option>
                    <option value="DX_UNIT">DX Units</option>
                  </select>
                </div>
              </div>

              {/* Selection Control Shortcuts */}
              <div className="flex items-center space-x-2 text-xs">
                <button
                  type="button"
                  onClick={toggleSelectAllEquipment}
                  className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl border border-slate-800 font-semibold flex items-center space-x-1.5 transition-colors"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-sky-400" />
                  <span>
                    {selectedEqIds.length === filteredEquipment.length && filteredEquipment.length > 0
                      ? 'Deselect All'
                      : 'Select All'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={selectQrVisibleEquipment}
                  className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl border border-slate-800 font-semibold flex items-center space-x-1.5 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5 text-purple-400" />
                  <span>Select QR Visible</span>
                </button>
              </div>
            </div>

            {/* Bulk Action Export Bar */}
            {selectedEqIds.length > 0 && (
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between bg-sky-950/30 -mx-4 -mb-4 p-4 rounded-b-2xl border-sky-500/20">
                <div className="flex items-center space-x-2 text-xs font-bold text-sky-300">
                  <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
                  <span>{selectedEqIds.length} Equipment Item(s) Selected</span>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setSelectedEqIds([])}
                    className="px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    Clear Selection
                  </button>
                  <button
                    type="button"
                    onClick={handleExportSelectedQrPdf}
                    className="px-3.5 py-2 bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-sky-600/20 flex items-center space-x-1.5 transition-all"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Export QR Tags PDF ({selectedEqIds.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportSelectedCommissioningPdf}
                    className="px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-emerald-600/20 flex items-center space-x-1.5 transition-all"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>Download Commissioning Checklists PDF ({selectedEqIds.length})</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Equipment Table */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex flex-wrap justify-between items-center gap-2 text-xs font-bold text-slate-300">
              <span className="flex items-center space-x-2">
                <span>Equipment Lifecycle Inventory ({filteredEquipment.length})</span>
                {selectedEqIds.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-sky-500/20 text-sky-300 border border-sky-500/30">
                    {selectedEqIds.length} Selected
                  </span>
                )}
              </span>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handleExportSelectedCommissioningPdf}
                  disabled={selectedEqIds.length === 0}
                  className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    selectedEqIds.length > 0
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow'
                      : 'bg-slate-900 text-slate-600 border border-slate-800 cursor-not-allowed'
                  }`}
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Bulk Commissioning Checklists ({selectedEqIds.length})</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportSelectedQrPdf}
                  disabled={selectedEqIds.length === 0}
                  className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    selectedEqIds.length > 0
                      ? 'bg-sky-600 hover:bg-sky-500 text-white shadow'
                      : 'bg-slate-900 text-slate-600 border border-slate-800 cursor-not-allowed'
                  }`}
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Bulk Print QR PDF ({selectedEqIds.length})</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900 border-b border-slate-800 text-[10px] uppercase text-slate-500">
                  <tr>
                    <th className="p-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={selectedEqIds.length === filteredEquipment.length && filteredEquipment.length > 0}
                        onChange={toggleSelectAllEquipment}
                        className="rounded border-slate-700 bg-slate-900 text-sky-500 focus:ring-0 cursor-pointer"
                      />
                    </th>
                    <th className="p-3">Tag No</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Model</th>
                    <th className="p-3">Location</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">QR Visibility</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredEquipment.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-500">
                        No HVAC equipment items matched the filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredEquipment.map((eq) => {
                      const isSelected = selectedEqIds.includes(eq.id);
                      return (
                        <tr key={eq.id} className={`transition-colors ${isSelected ? 'bg-sky-950/30' : 'hover:bg-slate-900/40'}`}>
                          <td className="p-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectEquipment(eq.id)}
                              className="rounded border-slate-700 bg-slate-900 text-sky-500 focus:ring-0 cursor-pointer"
                            />
                          </td>
                          <td className="p-3 font-mono font-bold text-sky-400">
                            <div className="flex items-center space-x-1.5">
                              <span>{eq.tagNo}</span>
                              <QrCode className="w-3 h-3 text-slate-500" />
                            </div>
                          </td>
                          <td className="p-3 font-semibold text-slate-200">{eq.category}</td>
                          <td className="p-3 text-slate-300 font-mono">{eq.modelNumber}</td>
                          <td className="p-3 text-slate-400">{eq.locationArea}</td>
                          <td className="p-3">
                            <select
                              value={eq.status}
                              onChange={(e) => handleEquipmentStatusChange(eq.id, e.target.value as EquipmentStatus)}
                              className="bg-slate-900 border border-slate-700/80 rounded-lg px-2 py-1 text-[10px] font-bold text-sky-400 focus:outline-none focus:border-sky-500 cursor-pointer hover:border-sky-500 transition-colors"
                            >
                              <option value="ORDERED">ORDERED</option>
                              <option value="DELIVERED">DELIVERED</option>
                              <option value="INSTALLED">INSTALLED</option>
                              <option value="PIPING_CONNECTED">PIPING CONNECTED</option>
                              <option value="POWER_CONNECTED">POWER CONNECTED</option>
                              <option value="COMMISSIONED">COMMISSIONED</option>
                              <option value="IN_WARRANTY">IN WARRANTY</option>
                            </select>
                          </td>
                          <td className="p-3">
                            <button
                              onClick={() => toggleEquipmentVisibility(eq.id)}
                              className={`inline-flex items-center space-x-1 px-2 py-1 rounded text-[10px] font-semibold border transition-colors ${
                                eq.isQrVisible
                                  ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                                  : 'bg-slate-900 text-slate-500 border-slate-800'
                              }`}
                            >
                              {eq.isQrVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                              <span>{eq.isQrVisible ? 'QR Visible' : 'Internal Only'}</span>
                            </button>
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end space-x-1.5">
                              <button
                                onClick={() => setSelectedPassportEquipment(eq)}
                                title="Open Digital Equipment Passport & Live Technical Readings"
                                className="px-2.5 py-1 bg-sky-950 hover:bg-sky-900 text-sky-300 border border-sky-700/60 rounded text-[10px] font-bold inline-flex items-center space-x-1 transition-colors"
                              >
                                <Activity className="w-3 h-3 text-sky-400" />
                                <span>Passport</span>
                              </button>
                              <button
                                onClick={() => handleExportSingleCommissioningPdf(eq)}
                                title="Download Commissioning Checklist PDF"
                                className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-slate-800 rounded text-[10px] font-semibold inline-flex items-center space-x-1 transition-colors"
                              >
                                <FileDown className="w-3 h-3" />
                                <span>Checklist PDF</span>
                              </button>
                              <button
                                onClick={() => handleExportSingleEquipmentQrPdf(eq)}
                                title="Export single QR Code PDF tag"
                                className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-sky-300 border border-slate-800 rounded text-[10px] font-semibold inline-flex items-center space-x-1 transition-colors"
                              >
                                <Printer className="w-3 h-3" />
                                <span>QR PDF</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: COMMISSIONING DASHBOARD */}
      {activeTab === 'commissioning' && (
        <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 space-y-6">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Testing & Commissioning Readiness Tracker
          </h3>

          <div className="space-y-4">
            {project.commissioning.map((c) => (
              <div key={c.id} className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-100">{c.systemName}</span>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                    c.overallStatus === 'COMMISSIONED'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                  }`}>
                    {c.overallStatus.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="p-2 bg-slate-950 rounded border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Water Quality</span>
                    <span className="font-bold text-slate-200">{c.waterQualityCheck}</span>
                  </div>
                  <div className="p-2 bg-slate-950 rounded border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Electrical Power</span>
                    <span className="font-bold text-slate-200">{c.electricalPowerReady}</span>
                  </div>
                  <div className="p-2 bg-slate-950 rounded border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">BMS Controls</span>
                    <span className="font-bold text-slate-200">{c.bmsControlsReady}</span>
                  </div>
                  <div className="p-2 bg-slate-950 rounded border border-slate-800">
                    <span className="text-[10px] text-slate-500 block">TAB Balancing</span>
                    <span className="font-bold text-slate-200">{c.tabBalancingReady}</span>
                  </div>
                </div>

                <p className="text-xs text-slate-400 font-mono">Remarks: {c.remarks || 'None'}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: DELAYS & CLIENT ACTIONS */}
      {activeTab === 'delays' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-xs font-semibold text-rose-400 uppercase tracking-wider flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Recorded Delay Log
            </h3>
            <div className="space-y-3 text-xs">
              {project.delays.map((d) => (
                <div key={d.id} className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
                  <div className="flex justify-between font-bold text-slate-200">
                    <span>{d.title}</span>
                    <span className="text-rose-400">{d.impactDays} Days Impact</span>
                  </div>
                  <p className="text-slate-400">{d.description}</p>
                  <div className="flex justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800">
                    <span>Owner: {d.responsibleOwner}</span>
                    <span>Due: {d.dueDate}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-xs font-semibold text-amber-400 uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Client Pending Action Tracker
            </h3>
            <div className="space-y-3 text-xs">
              {project.clientActions.map((ca) => (
                <div key={ca.id} className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl space-y-2">
                  <div className="flex justify-between font-bold text-slate-200">
                    <span>{ca.item}</span>
                    <span className="text-amber-400 font-mono">{ca.status}</span>
                  </div>
                  <p className="text-slate-400">{ca.requiredAction}</p>
                  <div className="flex justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800">
                    <span>Assigned: {ca.responsiblePerson}</span>
                    <span>Due: {ca.dueDate}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: DOCUMENT MATRIX */}
      {activeTab === 'documents' && (
        <div className="space-y-6">
          {/* Add Doc Form */}
          <form onSubmit={handleAddDocument} className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-400" />
              Register New Project Document
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                placeholder="Document Title"
                value={newDocTitle}
                onChange={(e) => setNewDocTitle(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
                required
              />
              <select
                value={newDocCategory}
                onChange={(e) => setNewDocCategory(e.target.value as any)}
                className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
              >
                <option value="Contract / LOA">Contract / LOA</option>
                <option value="Material Submittal">Material Submittal</option>
                <option value="Method Statement">Method Statement</option>
                <option value="As-Built Drawing">As-Built Drawing</option>
                <option value="Testing & Commissioning">Testing & Commissioning</option>
                <option value="Warranty">Warranty</option>
                <option value="Snag List">Snag List</option>
                <option value="Handover Documents">Handover Documents</option>
              </select>
              <input
                type="text"
                placeholder="Revision (A, B, 0)"
                value={newDocRev}
                onChange={(e) => setNewDocRev(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
              />
              <label className="flex items-center space-x-2 text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newDocQrVisible}
                  onChange={(e) => setNewDocQrVisible(e.target.checked)}
                  className="rounded accent-sky-500"
                />
                <span>Allow Public QR View</span>
              </label>
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold transition-colors"
            >
              Upload Document Record
            </button>
          </form>

          {/* Document Matrix Table */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center text-xs font-bold text-slate-300">
              <span>Document Control Matrix ({project.documents.length})</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-900 border-b border-slate-800 text-[10px] uppercase text-slate-500">
                  <tr>
                    <th className="p-3">Title</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Rev</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Uploaded By</th>
                    <th className="p-3">Revisions</th>
                    <th className="p-3">Visibility</th>
                    {currentUser.role === 'ADMIN' && <th className="p-3">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {project.documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-900/40">
                      <td className="p-3 font-semibold text-slate-100">{doc.title}</td>
                      <td className="p-3">{doc.category}</td>
                      <td className="p-3 font-mono font-bold text-sky-400">{doc.revision}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          {doc.status}
                        </span>
                      </td>
                      <td className="p-3 text-slate-400">{doc.uploadedBy}</td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => setSelectedRevisionDoc(doc)}
                          title="Manage Revisions & Version History"
                          className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-sky-950 hover:bg-sky-900 text-sky-300 border border-sky-700/60 transition-colors"
                        >
                          <GitPullRequest className="w-3 h-3 text-sky-400" />
                          <span>Rev Control ({doc.revisions?.length || 1})</span>
                        </button>
                      </td>
                      <td className="p-3">
                        <button
                          onClick={() => toggleDocVisibility(doc.id)}
                          className={`inline-flex items-center space-x-1 px-2 py-1 rounded text-[10px] font-semibold border transition-colors ${
                            doc.isQrVisible
                              ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                              : 'bg-slate-900 text-slate-500 border-slate-800'
                          }`}
                        >
                          {doc.isQrVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          <span>{doc.isQrVisible ? 'QR Visible' : 'INTERNAL ONLY'}</span>
                        </button>
                      </td>
                      {currentUser.role === 'ADMIN' && (
                        <td className="p-3">
                          <button
                            onClick={() => handleDeleteDocument(doc.id)}
                            className="text-rose-400 hover:text-rose-300 p-1"
                            title="Delete Document"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: PHOTO TIMELINE */}
      {activeTab === 'photos' && (
        <div className="space-y-6">
          <form onSubmit={handleAddPhoto} className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Camera className="w-4 h-4 text-sky-400" />
              Upload Site Progress Photo
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                placeholder="Photo Description"
                value={newPhotoTitle}
                onChange={(e) => setNewPhotoTitle(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
                required
              />
              <input
                type="text"
                placeholder="Area / Location"
                value={newPhotoArea}
                onChange={(e) => setNewPhotoArea(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
              />
              <input
                type="text"
                placeholder="Image URL"
                value={newPhotoUrl}
                onChange={(e) => setNewPhotoUrl(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
              />
              <select
                value={newPhotoStage}
                onChange={(e) => setNewPhotoStage(e.target.value as any)}
                className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-200"
              >
                <option value="BEFORE">Before</option>
                <option value="DURING">During</option>
                <option value="AFTER">After</option>
              </select>
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold transition-colors"
            >
              Upload Photo Record
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {project.photos.map((pic) => (
              <div key={pic.id} className="bg-slate-950/60 border border-slate-800 rounded-2xl overflow-hidden space-y-3 p-4">
                <img
                  src={pic.url}
                  alt={pic.title}
                  className="w-full h-44 object-cover rounded-xl border border-slate-800"
                />
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="text-xs font-bold text-slate-100">{pic.title}</h4>
                    <p className="text-[10px] text-slate-400">{pic.areaLocation} • {pic.photoDate}</p>
                  </div>
                  <button
                    onClick={() => togglePhotoVisibility(pic.id)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                      pic.isQrVisible
                        ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                        : 'bg-slate-900 text-slate-500 border-slate-800'
                    }`}
                  >
                    {pic.isQrVisible ? 'QR Visible' : 'INTERNAL ONLY'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 8: APPROVAL WORKFLOW & PROGRESS UPDATES */}
      {activeTab === 'approvals' && (
        <div className="space-y-6">
          {/* Submit Progress Update */}
          <form onSubmit={handleSubmitProgressUpdate} className="bg-slate-950/60 border border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
              <Send className="w-4 h-4 text-sky-400" />
              Submit Weekly Progress Update for PM Review
            </h3>

            {updateDelayValidationErr && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs font-semibold flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                <span>{updateDelayValidationErr}</span>
              </div>
            )}

            {/* Mandatory Delay Reason Categorization Controls */}
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center space-x-2 text-amber-400 font-bold text-xs">
                <AlertTriangle className="w-4 h-4" />
                <span>Mandatory Delay Reason Categorization (Required for schedule slips or progress adjustments)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-300 font-medium block mb-1">
                    Delay Category <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={updateDelayCategory}
                    onChange={(e) => setUpdateDelayCategory(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-semibold"
                  >
                    <option value="NONE">No Delay / On Schedule</option>
                    <option value="CLIENT">Client Delay (Scope changes, site access, decision delay)</option>
                    <option value="CONSULTANT">Consultant Delay (Material / drawing submittal approval delay)</option>
                    <option value="DAIKIN">Daikin Delay (Internal factory lead time, logistics, engineering)</option>
                    <option value="SUBCONTRACTOR">Subcontractor Delay (Civil work readiness, installation delay)</option>
                    <option value="MATERIAL">Material Delay (Supply chain, freight clearance)</option>
                    <option value="ACCESS">Access Delay (Site permits, security clearances)</option>
                    <option value="SHUTDOWN">Shutdown Delay (Facility window restrictions)</option>
                    <option value="TECHNICAL">Technical Variation (On-site design/engineering revision)</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-300 font-medium block mb-1">
                    Updated Overall Progress (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={updateOverallPct}
                    onChange={(e) => setUpdateOverallPct(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-bold"
                  />
                </div>
              </div>

              {updateDelayCategory !== 'NONE' && (
                <div className="text-xs space-y-1">
                  <label className="text-slate-300 font-medium block">
                    Delay Root Cause & Explanation Details <span className="text-rose-400">*</span>
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Specify exact delay root cause, responsible party, and mitigation steps..."
                    value={updateDelayDetails}
                    onChange={(e) => setUpdateDelayDetails(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-slate-200"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1">
                <label className="text-slate-400">Completed Activities (One per line)</label>
                <textarea
                  rows={3}
                  value={completedActivitiesText}
                  onChange={(e) => setCompletedActivitiesText(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2 text-slate-200"
                />
              </div>
              <div className="space-y-1">
                <label className="text-slate-400">Current Activities (One per line)</label>
                <textarea
                  rows={3}
                  value={currentActivitiesText}
                  onChange={(e) => setCurrentActivitiesText(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2 text-slate-200"
                />
              </div>
              <div className="space-y-1">
                <label className="text-slate-400">Upcoming Activities (One per line)</label>
                <textarea
                  rows={3}
                  value={upcomingActivitiesText}
                  onChange={(e) => setUpcomingActivitiesText(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2 text-slate-200"
                />
              </div>
            </div>
            <div className="space-y-1 text-xs">
              <label className="text-slate-400">General Public Remarks</label>
              <input
                type="text"
                value={generalRemarksText}
                onChange={(e) => setGeneralRemarksText(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2 text-slate-200"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold transition-colors"
            >
              Submit Update for PM Review
            </button>
          </form>

          {/* Pending & Historical Updates */}
          <div className="space-y-4">
            {project.updates.map((upd) => (
              <div key={upd.id} className="p-4 bg-slate-950/60 border border-slate-800 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-200 text-xs">Update Date: {upd.date}</span>
                      <span className="text-[10px] text-slate-400">Submitted By: {upd.submittedBy}</span>
                      <span className="text-xs font-extrabold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20">
                        {upd.overallPercentage}%
                      </span>
                    </div>
                    {upd.delayReasonCategory && upd.delayReasonCategory !== 'NONE' && (
                      <div className="flex items-center space-x-2 text-[11px] bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                        <span className="font-bold text-amber-300">
                          Categorized Delay: {upd.delayReasonCategory}
                        </span>
                        {upd.delayReasonDetails && (
                          <span className="text-slate-300">— {upd.delayReasonDetails}</span>
                        )}
                      </div>
                    )}
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                    upd.status === 'APPROVED'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      : upd.status === 'PENDING_PM_REVIEW'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                      : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                  }`}>
                    {upd.status.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-300">
                  <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                    <p className="font-bold text-emerald-400 mb-1">Completed</p>
                    <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-400">
                      {upd.completedActivities.map((a, i) => <li key={i}>{a}</li>)}
                    </ul>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                    <p className="font-bold text-sky-400 mb-1">Current</p>
                    <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-400">
                      {upd.currentActivities.map((a, i) => <li key={i}>{a}</li>)}
                    </ul>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                    <p className="font-bold text-purple-400 mb-1">Upcoming</p>
                    <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-400">
                      {upd.upcomingActivities.map((a, i) => <li key={i}>{a}</li>)}
                    </ul>
                  </div>
                </div>

                {/* PM Review Action Controls */}
                {upd.status === 'PENDING_PM_REVIEW' && (currentUser.role === 'ADMIN' || currentUser.role === 'PROJECT_MANAGER') && (
                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-between">
                    <span className="text-xs text-amber-300 font-semibold">Review Pending:</span>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => onSubmitUpdate(project.id, 'APPROVE', undefined, 'Approved by PM', true)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg"
                      >
                        Approve & Publish to QR
                      </button>
                      <button
                        onClick={() => onSubmitUpdate(project.id, 'REJECT', undefined, 'Rejected by PM')}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-lg"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 9: QR SECURITY & CONTROLS */}
      {activeTab === 'qr' && (
        <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-3 max-w-md">
              <div className="flex items-center space-x-2 text-purple-400 font-bold text-sm">
                <QrCode className="w-5 h-5" />
                <span>Project Public Progress QR Code</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Scan or share this QR code with external stakeholders. Users scanning this code receive VIEW-ONLY access to items explicitly flagged as QR Visible. No credentials required.
              </p>

              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-xs space-y-1">
                <p className="text-slate-500">QR Code ID: <span className="font-mono text-sky-400">{project.qrConfig?.qrCodeId || 'N/A'}</span></p>
                <p className="text-slate-500">Status: <span className={project.qrConfig?.isActive ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                  {project.qrConfig?.isActive ? 'ACTIVE' : 'DISABLED'}
                </span></p>
                <p className="text-slate-500">Generated By: {project.qrConfig?.generatedBy || 'Daikin Project System'}</p>
              </div>

              {(currentUser.role === 'ADMIN' || currentUser.role === 'PROJECT_MANAGER') && (
                <div className="flex items-center space-x-3 pt-2">
                  <button
                    onClick={() => onQrControl(project.id, 'TOGGLE_ACTIVE')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      project.qrConfig?.isActive
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {project.qrConfig?.isActive ? 'Disable QR Access' : 'Enable QR Access'}
                  </button>

                  <button
                    onClick={() => onQrControl(project.id, 'REGENERATE')}
                    className="px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold transition-colors"
                  >
                    Regenerate Code (Invalidate Old)
                  </button>
                </div>
              )}
            </div>

            <div className="p-6 bg-white rounded-2xl shadow-xl flex flex-col items-center space-y-3">
              <QRCodeSVG
                value={`${window.location.origin}/qr/${project.qrConfig?.qrCodeId || project.id}`}
                size={180}
              />
              <span className="text-[10px] font-mono text-slate-600">Scan for View-Only Status</span>
            </div>
          </div>
        </div>
      )}

      {/* Project Health Diagnostic Modal */}
      {showHealthModal && (
        <ProjectHealthModal
          project={project}
          onClose={() => setShowHealthModal(false)}
          onOpenGateControl={() => {
            setShowHealthModal(false);
            setActiveTab('stage_gates');
          }}
        />
      )}

      {/* Equipment Digital Passport Modal */}
      {selectedPassportEquipment && (
        <EquipmentDigitalPassportModal
          project={project}
          equipment={selectedPassportEquipment}
          currentUser={currentUser}
          onClose={() => setSelectedPassportEquipment(null)}
          onUpdateProject={onUpdateProject}
        />
      )}

      {/* Document Revision Control Modal */}
      {selectedRevisionDoc && (
        <DocumentRevisionModal
          project={project}
          document={selectedRevisionDoc}
          currentUser={currentUser}
          onClose={() => setSelectedRevisionDoc(null)}
          onUpdateProject={onUpdateProject}
        />
      )}

      {/* Handover & Operations Portal Modal */}
      {isOperationsModalOpen && (
        <HandoverAndOperationsModal
          project={project}
          currentUser={currentUser}
          onClose={() => setIsOperationsModalOpen(false)}
          onUpdateProject={onUpdateProject}
        />
      )}

      {/* Delete Project Confirmation Modal */}
      {showDeleteConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <Trash2 className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-100">Delete Project?</h3>
              <p className="text-xs text-slate-300 mt-1">
                Are you sure you want to delete <span className="font-semibold text-white">{project.projectName}</span> ({project.projectNumber})?
              </p>
              <p className="text-[11px] text-slate-400 mt-2">
                This will remove the project from the active register and store a backup snapshot in the 60-day recycle bin archive.
              </p>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirmModal(false)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={async () => {
                  if (!onDeleteProject) return;
                  setIsDeleting(true);
                  try {
                    await onDeleteProject(project.id);
                    setShowDeleteConfirmModal(false);
                    onBack();
                  } catch (e: any) {
                    alert(`Failed to delete project: ${e.message}`);
                    setIsDeleting(false);
                  }
                }}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white transition-all shadow-md shadow-rose-600/30 flex items-center space-x-2"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirm Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
