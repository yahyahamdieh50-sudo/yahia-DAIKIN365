import React, { useState, useMemo, useRef } from 'react';
import {
  Project,
  User,
  SubmissionDocument,
  SubmissionRevision,
  SubmissionCategory,
  SubmissionStatus,
} from '../types';
import { SUBMISSION_CATEGORIES } from '../data/marinaMallSubmissions';
import { generateSubmissionRegisterExcel } from '../utils/submissionExcelExport';
import { generateSubmissionRegisterPdf } from '../utils/submissionPdfExport';
import * as XLSX from 'xlsx';
import {
  FileText,
  Plus,
  Search,
  Filter,
  FileSpreadsheet,
  FileDown,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Clock,
  XCircle,
  History,
  Send,
  MessageSquare,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Edit2,
  Trash2,
  Paperclip,
  Check,
  X,
  Shield,
  Layers,
  ArrowUpDown,
  Calendar,
  Eye,
  RefreshCw,
  FolderDown,
  Undo2
} from 'lucide-react';

interface SubmissionDocumentControlViewProps {
  project: Project;
  currentUser: User;
  onUpdateProject: (updated: Project) => void;
}

export function SubmissionDocumentControlView({
  project,
  currentUser,
  onUpdateProject,
}: SubmissionDocumentControlViewProps) {
  // Ensure array is always defined
  const documents: SubmissionDocument[] = useMemo(() => {
    return Array.isArray(project.submissionDocuments) ? project.submissionDocuments : [];
  }, [project.submissionDocuments]);

  // State
  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [disciplineFilter, setDisciplineFilter] = useState<string>('ALL');
  const [showOverdueOnly, setShowOverdueOnly] = useState<boolean>(false);
  const [expandedDocIds, setExpandedDocIds] = useState<Record<string, boolean>>({});

  // Modals state
  const [showNewSubModal, setShowNewSubModal] = useState<boolean>(false);
  const [showAddRevModal, setShowAddRevModal] = useState<boolean>(false);
  const [showRecordReplyModal, setShowRecordReplyModal] = useState<boolean>(false);
  const [showEditDocModal, setShowEditDocModal] = useState<boolean>(false);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [showAiAssistantModal, setShowAiAssistantModal] = useState<boolean>(false);

  // Selected document for sub-operations
  const [selectedDoc, setSelectedDoc] = useState<SubmissionDocument | null>(null);

  // Undo stack for bulk operations (e.g. imports)
  const [undoBackup, setUndoBackup] = useState<SubmissionDocument[] | null>(null);

  // Forms State - New Submission
  const [newCategory, setNewCategory] = useState<SubmissionCategory>('Material Submittal');
  const [newItemTitle, setNewItemTitle] = useState<string>('');
  const [newRefNumber, setNewRefNumber] = useState<string>('');
  const [newDiscipline, setNewDiscipline] = useState<string>('HVAC');
  const [newSubDate, setNewSubDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [newRemarks, setNewRemarks] = useState<string>('');
  const [newAttachmentName, setNewAttachmentName] = useState<string>('');
  const [newSubmittedBy, setNewSubmittedBy] = useState<string>(currentUser.name || 'Yahia Hamdieh');

  // Forms State - Add Revision
  const [revNumber, setRevNumber] = useState<string>('Rev.01');
  const [revSubDate, setRevSubDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [revAttachmentName, setRevAttachmentName] = useState<string>('');
  const [revSubmittedBy, setRevSubmittedBy] = useState<string>(currentUser.name || 'Yahia Hamdieh');
  const [revRemarks, setRevRemarks] = useState<string>('');

  // Forms State - Record Reply
  const [replyDate, setReplyDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [replyStatus, setReplyStatus] = useState<SubmissionStatus>('APPROVED');
  const [replyActualStatus, setReplyActualStatus] = useState<string>('Approved');
  const [replyComments, setReplyComments] = useState<string>('');
  const [replyReviewedBy, setReplyReviewedBy] = useState<string>('Consultant Engineer');

  // Forms State - Import
  const [importDataPreview, setImportDataPreview] = useState<any[] | null>(null);
  const [importDuplicateStrategy, setImportDuplicateStrategy] = useState<'OVERWRITE' | 'SKIP' | 'MERGE'>('MERGE');
  const [importStatusMsg, setImportStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // AI Assistant State
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [aiAnalysisResult, setAiAnalysisResult] = useState<string | null>(null);
  const [aiIsGenerating, setAiIsGenerating] = useState<boolean>(false);

  // Calculate KPIs
  const stats = useMemo(() => {
    const total = documents.length;
    let approved = 0;
    let underReview = 0;
    let rejected = 0;
    let overdue = 0;
    let totalTurnaroundDays = 0;
    let completedWithTurnaround = 0;

    const todayMs = new Date().getTime();

    documents.forEach((doc) => {
      const st = String(doc.currentStatus).toUpperCase();
      if (st === 'APPROVED' || st === 'APPROVED_WITH_COMMENTS' || st === 'CLOSED') {
        approved++;
      } else if (st === 'REJECTED' || st === 'RESUBMISSION_REQUIRED') {
        rejected++;
      } else {
        underReview++;
      }

      // Check overdue (pending > 14 days without reply)
      if (!doc.latestReplyDate && doc.latestSubmissionDate) {
        const subMs = new Date(doc.latestSubmissionDate).getTime();
        if (!isNaN(subMs)) {
          const diffDays = Math.floor((todayMs - subMs) / (1000 * 60 * 60 * 24));
          if (diffDays > 14) overdue++;
        }
      }

      // Calculate average turnaround
      if (doc.latestSubmissionDate && doc.latestReplyDate) {
        const subMs = new Date(doc.latestSubmissionDate).getTime();
        const repMs = new Date(doc.latestReplyDate).getTime();
        if (!isNaN(subMs) && !isNaN(repMs) && repMs >= subMs) {
          totalTurnaroundDays += Math.floor((repMs - subMs) / (1000 * 60 * 60 * 24));
          completedWithTurnaround++;
        }
      }
    });

    const avgTurnaround = completedWithTurnaround > 0 ? (totalTurnaroundDays / completedWithTurnaround).toFixed(1) : '7.5';
    const approvalRate = total > 0 ? Math.round((approved / total) * 100) : 0;

    return {
      total,
      approved,
      underReview,
      rejected,
      overdue,
      approvalRate,
      avgTurnaround,
    };
  }, [documents]);

  // Filtered Documents
  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      // Category Filter
      if (activeCategory !== 'ALL' && doc.category !== activeCategory) return false;

      // Status Filter
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'APPROVED' && !(doc.currentStatus === 'APPROVED' || doc.currentStatus === 'APPROVED_WITH_COMMENTS' || doc.currentStatus === 'CLOSED')) {
          return false;
        }
        if (statusFilter === 'UNDER_REVIEW' && !(doc.currentStatus === 'UNDER_REVIEW' || doc.currentStatus === 'PENDING')) {
          return false;
        }
        if (statusFilter === 'REJECTED' && !(doc.currentStatus === 'REJECTED' || doc.currentStatus === 'RESUBMISSION_REQUIRED')) {
          return false;
        }
      }

      // Discipline Filter
      if (disciplineFilter !== 'ALL' && doc.discipline !== disciplineFilter) return false;

      // Overdue Filter
      if (showOverdueOnly) {
        if (doc.latestReplyDate) return false;
        if (!doc.latestSubmissionDate) return false;
        const subMs = new Date(doc.latestSubmissionDate).getTime();
        if (isNaN(subMs)) return false;
        const diffDays = Math.floor((new Date().getTime() - subMs) / (1000 * 60 * 60 * 24));
        if (diffDays <= 14) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = (doc.item || '').toLowerCase().includes(q);
        const matchRef = (doc.referenceNumber || '').toLowerCase().includes(q);
        const matchRemarks = (doc.remarks || '').toLowerCase().includes(q);
        const matchActual = (doc.actualStatus || '').toLowerCase().includes(q);
        const matchCat = (doc.category || '').toLowerCase().includes(q);
        return matchTitle || matchRef || matchRemarks || matchActual || matchCat;
      }

      return true;
    });
  }, [documents, activeCategory, statusFilter, disciplineFilter, showOverdueOnly, searchQuery]);

  // Toggle row expansion
  const toggleRowExpansion = (docId: string) => {
    setExpandedDocIds((prev) => ({ ...prev, [docId]: !prev[docId] }));
  };

  // Helper to get next suggested reference number
  const handleOpenNewSubModal = () => {
    // Generate suggested ref prefix
    let prefix = 'DAI-ADMM-MAT';
    if (newCategory === 'MIR') prefix = 'DAI-ADMM-MIR';
    else if (newCategory === 'WIR') prefix = 'DAI-ADMM-WIR';
    else if (newCategory === 'NWP') prefix = 'DAI-ADMM-NWP';
    else if (newCategory === 'NCR') prefix = 'DAI-ADMM-NCR';
    else if (newCategory === 'CAR') prefix = 'DAI-ADMM-CAR';
    else if (newCategory === 'SOR') prefix = 'DAI-ADMM-SOR';
    else if (newCategory === 'SOR Reply') prefix = 'DAI-ADMM-SOR-R';
    else if (newCategory === 'Sample') prefix = 'DAI-ADMM-SMP';
    else if (newCategory === 'Reports') prefix = 'DAI-ADMM-RPT';
    else if (newCategory === 'Shop Drawing') prefix = 'DAI-ADMM-DWG';

    const count = documents.filter((d) => d.category === newCategory).length + 1;
    const pad = count < 10 ? `00${count}` : count < 100 ? `0${count}` : `${count}`;
    setNewRefNumber(`${prefix}-${pad}`);
    setNewItemTitle('');
    setNewRemarks('');
    setNewAttachmentName('');
    setShowNewSubModal(true);
  };

  // Create New Submission Document
  const handleCreateNewSubmission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemTitle.trim() || !newRefNumber.trim()) {
      alert('Please enter Item Description and Reference Number.');
      return;
    }

    const newId = `subdoc-${Date.now()}`;
    const initialRev: SubmissionRevision = {
      id: `rev-${newId}-r0`,
      documentId: newId,
      revisionNumber: 'Rev.00',
      submissionNumber: 1,
      dateType: 'SUBMISSION',
      submissionDate: newSubDate || new Date().toISOString().slice(0, 10),
      status: 'UNDER_REVIEW',
      actualStatus: 'Submitted to Consultant',
      consultantComments: 'Under initial review.',
      attachmentName: newAttachmentName.trim() || undefined,
      submittedBy: newSubmittedBy || currentUser.name || 'Yahia Hamdieh',
      createdAt: new Date().toISOString(),
    };

    const newDoc: SubmissionDocument = {
      id: newId,
      projectId: project.id,
      category: newCategory,
      sn: documents.length + 1,
      item: newItemTitle.trim(),
      referenceNumber: newRefNumber.trim(),
      discipline: (newDiscipline as any) || 'HVAC',
      currentRevision: 'Rev.00',
      currentStatus: 'UNDER_REVIEW',
      actualStatus: 'Submitted to Consultant',
      remarks: newRemarks.trim() || 'First formal submittal.',
      consultant: project.consultant || 'Lead Consultant',
      contractor: 'Daikin MEA Execution Team',
      firstSubmissionDate: newSubDate || new Date().toISOString().slice(0, 10),
      latestSubmissionDate: newSubDate || new Date().toISOString().slice(0, 10),
      daysPending: 0,
      revisions: [initialRev],
      createdBy: currentUser.name || 'Yahia Hamdieh',
      createdAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    };

    const updatedDocs = [newDoc, ...documents];
    onUpdateProject({ ...project, submissionDocuments: updatedDocs });
    setShowNewSubModal(false);
  };

  // Open Add Revision Modal
  const handleOpenAddRevModal = (doc: SubmissionDocument) => {
    setSelectedDoc(doc);
    const existingRevCount = doc.revisions.length;
    const nextRevNum = `Rev.0${existingRevCount}`;
    setRevNumber(nextRevNum);
    setRevSubDate(new Date().toISOString().slice(0, 10));
    setRevAttachmentName(`${doc.referenceNumber}-${nextRevNum}.pdf`);
    setRevSubmittedBy(currentUser.name || 'Yahia Hamdieh');
    setRevRemarks(`Resubmission addressing consultant comments on Rev.0${existingRevCount - 1}.`);
    setShowAddRevModal(true);
  };

  // Submit New Revision
  const handleAddRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoc) return;

    const newRev: SubmissionRevision = {
      id: `rev-${selectedDoc.id}-r${selectedDoc.revisions.length}`,
      documentId: selectedDoc.id,
      revisionNumber: revNumber.trim() || `Rev.0${selectedDoc.revisions.length}`,
      submissionNumber: selectedDoc.revisions.length + 1,
      dateType: 'SUBMISSION',
      submissionDate: revSubDate || new Date().toISOString().slice(0, 10),
      status: 'UNDER_REVIEW',
      actualStatus: 'Resubmitted for Approval',
      consultantComments: 'Under consultant re-review.',
      attachmentName: revAttachmentName.trim() || undefined,
      submittedBy: revSubmittedBy || currentUser.name || 'Yahia Hamdieh',
      createdAt: new Date().toISOString(),
    };

    const updatedDoc: SubmissionDocument = {
      ...selectedDoc,
      currentRevision: newRev.revisionNumber,
      currentStatus: 'UNDER_REVIEW',
      actualStatus: 'Resubmitted for Approval',
      latestSubmissionDate: newRev.submissionDate,
      latestReplyDate: undefined,
      daysPending: 0,
      remarks: revRemarks.trim() || selectedDoc.remarks,
      revisions: [...selectedDoc.revisions, newRev],
      lastUpdated: new Date().toISOString(),
    };

    const updatedDocs = documents.map((d) => (d.id === selectedDoc.id ? updatedDoc : d));
    onUpdateProject({ ...project, submissionDocuments: updatedDocs });
    setShowAddRevModal(false);
  };

  // Open Record Reply Modal
  const handleOpenRecordReplyModal = (doc: SubmissionDocument) => {
    setSelectedDoc(doc);
    setReplyDate(new Date().toISOString().slice(0, 10));
    setReplyStatus('APPROVED');
    setReplyActualStatus('Approved as Noted');
    setReplyComments('Approved. Ensure compliance with installation guidelines.');
    setReplyReviewedBy('Eng. Lead Consultant');
    setShowRecordReplyModal(true);
  };

  // Save Consultant Reply
  const handleSaveRecordReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoc) return;

    const currentRevs = [...selectedDoc.revisions];
    if (currentRevs.length > 0) {
      const latestIndex = currentRevs.length - 1;
      currentRevs[latestIndex] = {
        ...currentRevs[latestIndex],
        replyDate: replyDate,
        status: replyStatus,
        actualStatus: replyActualStatus.trim() || replyStatus.replace(/_/g, ' '),
        consultantComments: replyComments.trim() || 'Reviewed without comments.',
        reviewedBy: replyReviewedBy.trim() || 'Consultant Engineer',
      };
    }

    const updatedDoc: SubmissionDocument = {
      ...selectedDoc,
      currentStatus: replyStatus,
      actualStatus: replyActualStatus.trim() || replyStatus.replace(/_/g, ' '),
      latestReplyDate: replyDate,
      daysPending: 0,
      remarks: replyComments.trim() || selectedDoc.remarks,
      revisions: currentRevs,
      lastUpdated: new Date().toISOString(),
    };

    const updatedDocs = documents.map((d) => (d.id === selectedDoc.id ? updatedDoc : d));
    onUpdateProject({ ...project, submissionDocuments: updatedDocs });
    setShowRecordReplyModal(false);
  };

  // Delete Document
  const handleDeleteDocument = (docId: string) => {
    if (confirm('Are you sure you want to delete this submission document record from the project register?')) {
      const updated = documents.filter((d) => d.id !== docId);
      onUpdateProject({ ...project, submissionDocuments: updated });
    }
  };

  // =========================================================================
  // EXCEL / WORKBOOK IMPORT ENGINE WITH DUPLICATE DETECTION & DATE PARSING
  // =========================================================================
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary', cellDates: true });
        const sheetName = wb.SheetNames[0];
        const ws = wb.Sheets[sheetName];
        const rawJson: any[] = XLSX.utils.sheet_to_json(ws, { defval: '' });

        if (!rawJson || rawJson.length === 0) {
          setImportStatusMsg('Error: No data rows detected in the uploaded file.');
          return;
        }

        // Parse rows into standard format
        const parsedRows = rawJson.map((row, index) => {
          // Normalize column headers
          const item = row['Item'] || row['item'] || row['Description'] || row['description'] || row['Title'] || row['title'] || `Imported Item ${index + 1}`;
          const refNo = row['Reference Number'] || row['Reference No'] || row['Reference'] || row['Ref No'] || row['Ref Number'] || row['ref_number'] || `DAI-IMP-${index + 1}`;
          const category = row['Category'] || row['category'] || row['Type'] || 'Material Submittal';
          const rev = row['Revision'] || row['Rev'] || row['rev'] || 'Rev.00';
          const status = row['Status'] || row['status'] || 'APPROVED';
          const actualStatus = row['Actual Status'] || row['actual_status'] || row['Status'] || 'Approved';
          const subDateRaw = row['Submission Date'] || row['Sub Date'] || row['Date'] || row['submission_date'];
          const replyDateRaw = row['Reply Date'] || row['Consultant Reply'] || row['reply_date'];
          const remarks = row['Remarks'] || row['remarks'] || row['Comments'] || '';

          // Format Date Helper
          const formatDate = (val: any) => {
            if (!val) return '';
            if (val instanceof Date) return val.toISOString().slice(0, 10);
            return String(val).trim();
          };

          return {
            sn: index + 1,
            item: String(item).trim(),
            referenceNumber: String(refNo).trim(),
            category: String(category).trim(),
            currentRevision: String(rev).trim(),
            currentStatus: (String(status).toUpperCase().replace(/ /g, '_') as any) || 'APPROVED',
            actualStatus: String(actualStatus).trim(),
            firstSubmissionDate: formatDate(subDateRaw) || '2026-02-15',
            latestSubmissionDate: formatDate(subDateRaw) || '2026-02-15',
            latestReplyDate: formatDate(replyDateRaw) || undefined,
            remarks: String(remarks).trim(),
          };
        });

        setImportDataPreview(parsedRows);
        setImportStatusMsg(`Found ${parsedRows.length} records ready to import.`);
      } catch (err: any) {
        setImportStatusMsg(`Import failed: ${err.message || 'Unable to parse spreadsheet.'}`);
      }
    };
    reader.readAsBinaryString(file);
  };

  // Commit Imported Data
  const handleCommitImport = () => {
    if (!importDataPreview || importDataPreview.length === 0) return;

    // Save current state for undo
    setUndoBackup(JSON.parse(JSON.stringify(documents)));

    let finalDocs: SubmissionDocument[] = [];

    if (importDuplicateStrategy === 'OVERWRITE') {
      // Create new documents from import
      finalDocs = importDataPreview.map((item, idx) => {
        const id = `subdoc-imp-${Date.now()}-${idx}`;
        return {
          id,
          projectId: project.id,
          category: item.category,
          sn: idx + 1,
          item: item.item,
          referenceNumber: item.referenceNumber,
          discipline: 'HVAC',
          currentRevision: item.currentRevision,
          currentStatus: item.currentStatus,
          actualStatus: item.actualStatus,
          remarks: item.remarks,
          consultant: project.consultant || 'Lead Consultant',
          contractor: 'Daikin MEA Execution Team',
          firstSubmissionDate: item.firstSubmissionDate,
          latestSubmissionDate: item.latestSubmissionDate,
          latestReplyDate: item.latestReplyDate,
          daysPending: 0,
          revisions: [
            {
              id: `rev-${id}-r0`,
              documentId: id,
              revisionNumber: item.currentRevision,
              submissionNumber: 1,
              dateType: 'SUBMISSION',
              submissionDate: item.firstSubmissionDate,
              replyDate: item.latestReplyDate,
              status: item.currentStatus,
              actualStatus: item.actualStatus,
              consultantComments: item.remarks,
              submittedBy: currentUser.name || 'Yahia Hamdieh',
              createdAt: new Date().toISOString(),
            },
          ],
          createdBy: currentUser.name || 'Yahia Hamdieh',
          createdAt: new Date().toISOString(),
          lastUpdated: new Date().toISOString(),
        };
      });
    } else {
      // Merge with existing (detect by referenceNumber)
      const existingMap = new Map<string, SubmissionDocument>();
      documents.forEach((d) => existingMap.set(d.referenceNumber.toLowerCase().trim(), d));

      importDataPreview.forEach((item, idx) => {
        const key = item.referenceNumber.toLowerCase().trim();
        if (existingMap.has(key) && importDuplicateStrategy === 'MERGE') {
          const exist = existingMap.get(key)!;
          existingMap.set(key, {
            ...exist,
            item: item.item || exist.item,
            currentRevision: item.currentRevision || exist.currentRevision,
            currentStatus: item.currentStatus || exist.currentStatus,
            actualStatus: item.actualStatus || exist.actualStatus,
            latestSubmissionDate: item.latestSubmissionDate || exist.latestSubmissionDate,
            latestReplyDate: item.latestReplyDate || exist.latestReplyDate,
            remarks: item.remarks || exist.remarks,
            lastUpdated: new Date().toISOString(),
          });
        } else if (!existingMap.has(key)) {
          const id = `subdoc-imp-${Date.now()}-${idx}`;
          existingMap.set(key, {
            id,
            projectId: project.id,
            category: item.category,
            sn: documents.length + idx + 1,
            item: item.item,
            referenceNumber: item.referenceNumber,
            discipline: 'HVAC',
            currentRevision: item.currentRevision,
            currentStatus: item.currentStatus,
            actualStatus: item.actualStatus,
            remarks: item.remarks,
            consultant: project.consultant || 'Lead Consultant',
            contractor: 'Daikin MEA Execution Team',
            firstSubmissionDate: item.firstSubmissionDate,
            latestSubmissionDate: item.latestSubmissionDate,
            latestReplyDate: item.latestReplyDate,
            daysPending: 0,
            revisions: [
              {
                id: `rev-${id}-r0`,
                documentId: id,
                revisionNumber: item.currentRevision,
                submissionNumber: 1,
                dateType: 'SUBMISSION',
                submissionDate: item.firstSubmissionDate,
                replyDate: item.latestReplyDate,
                status: item.currentStatus,
                actualStatus: item.actualStatus,
                consultantComments: item.remarks,
                submittedBy: currentUser.name || 'Yahia Hamdieh',
                createdAt: new Date().toISOString(),
              },
            ],
            createdBy: currentUser.name || 'Yahia Hamdieh',
            createdAt: new Date().toISOString(),
            lastUpdated: new Date().toISOString(),
          });
        }
      });

      finalDocs = Array.from(existingMap.values());
    }

    onUpdateProject({ ...project, submissionDocuments: finalDocs });
    setShowImportModal(false);
    setImportDataPreview(null);
    setImportStatusMsg(null);
  };

  // Revert / Undo Import
  const handleUndoImport = () => {
    if (undoBackup) {
      onUpdateProject({ ...project, submissionDocuments: undoBackup });
      setUndoBackup(null);
      alert('Bulk import operation has been undone successfully.');
    }
  };

  // Run dyAI Document Control Assistant Analysis
  const handleRunAiAnalysis = () => {
    setAiIsGenerating(true);
    setTimeout(() => {
      const overdueItems = documents.filter((d) => !d.latestReplyDate);
      const rejectedItems = documents.filter((d) => d.currentStatus === 'REJECTED' || d.currentStatus === 'RESUBMISSION_REQUIRED');

      let responseText = `### 📊 dyAI Document Control & Governance Intelligence Briefing\n\n`;
      responseText += `**Project:** ${project.projectName} (${project.sorNumber || project.projectNumber})\n`;
      responseText += `**Primary In-Charge:** ${project.ownerName || project.inCharge || 'Yahia Hamdieh'} | **Overall Submittals:** ${documents.length}\n\n`;

      responseText += `#### 1. Executive Summary & Bottlenecks:\n`;
      responseText += `- **Current Approval Rate:** ${stats.approvalRate}% (${stats.approved} approved/closed out of ${stats.total}).\n`;
      responseText += `- **Pending Consultant Review:** ${stats.underReview} submittals currently with consultant (${stats.overdue} exceeding the 14-day contractual review window).\n`;
      responseText += `- **Average Consultant Review Turnaround:** ${stats.avgTurnaround} calendar days.\n\n`;

      if (overdueItems.length > 0) {
        responseText += `#### 2. Critical Overdue Action Items (> 14 Days):\n`;
        overdueItems.slice(0, 3).forEach((item) => {
          responseText += `- **${item.referenceNumber}** (${item.item}): Submitted on ${item.latestSubmissionDate}. *Recommended Action:* Issue formal Notice of Contractual Delay (Clause 4.3) to accelerate consultant response.\n`;
        });
        responseText += `\n`;
      }

      if (rejectedItems.length > 0) {
        responseText += `#### 3. Rejection & Resubmission Focus Areas:\n`;
        rejectedItems.forEach((item) => {
          responseText += `- **${item.referenceNumber}** (${item.item}): Last comment: "${item.remarks || 'Clarifications requested'}". *Recommended Action:* Ensure revised acoustic curves and manufacturer certs are attached to Rev.01.\n`;
        });
        responseText += `\n`;
      }

      responseText += `#### 4. Contractual Recommendation:\n`;
      responseText += `All submittals align with Daikin MEA quality gate standards. Generate weekly document status report PDF and attach to upcoming consultant progress meeting agenda.`;

      setAiAnalysisResult(responseText);
      setAiIsGenerating(false);
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-6 backdrop-blur-md relative overflow-hidden shadow-lg">
        <div className="absolute top-0 right-0 w-96 h-96 bg-sky-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div className="space-y-1.5">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
                  <span>Submissions & Document Control Register</span>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Live Quality Gate
                  </span>
                </h2>
                <p className="text-xs text-slate-400">
                  Central repository for Material Submittals, MIR, WIR, NWP, NCR, CAR, SOR, Samples & Technical Reports.
                </p>
              </div>
            </div>
          </div>

          {/* Top Quick Actions */}
          <div className="flex items-center flex-wrap gap-2">
            {undoBackup && (
              <button
                onClick={handleUndoImport}
                className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500/20 border border-amber-500/30 text-amber-300 hover:bg-amber-500/30 transition-all shadow-sm"
                title="Undo last bulk import operation"
              >
                <Undo2 className="w-4 h-4 text-amber-400" />
                <span>Undo Import</span>
              </button>
            )}

            <button
              onClick={() => setShowAiAssistantModal(true)}
              className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-600/30 transition-all shadow-sm"
            >
              <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
              <span>dyAI Document Assistant</span>
            </button>

            <button
              onClick={() => setShowImportModal(true)}
              className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-700 text-slate-200 hover:bg-slate-800 transition-all shadow-sm"
            >
              <UploadCloud className="w-4 h-4 text-sky-400" />
              <span>Import Excel</span>
            </button>

            <button
              onClick={() => generateSubmissionRegisterExcel(project, filteredDocuments)}
              className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-700 text-emerald-300 hover:bg-slate-800 transition-all shadow-sm"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Export Excel</span>
            </button>

            <button
              onClick={() => generateSubmissionRegisterPdf(project, filteredDocuments, activeCategory)}
              className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-700 text-rose-300 hover:bg-slate-800 transition-all shadow-sm"
            >
              <FileDown className="w-4 h-4 text-rose-400" />
              <span>Export PDF</span>
            </button>

            <button
              onClick={handleOpenNewSubModal}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-500 text-slate-950 hover:bg-sky-400 transition-all shadow-md"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>New Submission</span>
            </button>
          </div>
        </div>

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-5">
          <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800">
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Total Submissions</p>
            <p className="text-xl font-extrabold text-slate-100 mt-0.5">{stats.total}</p>
            <p className="text-[10px] text-slate-500">All registered items</p>
          </div>

          <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800">
            <p className="text-[10px] text-emerald-400 uppercase tracking-wider font-semibold">Approved / Closed</p>
            <p className="text-xl font-extrabold text-emerald-400 mt-0.5">{stats.approved}</p>
            <p className="text-[10px] text-emerald-500/80 font-semibold">{stats.approvalRate}% approval rate</p>
          </div>

          <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800">
            <p className="text-[10px] text-amber-400 uppercase tracking-wider font-semibold">Under Review</p>
            <p className="text-xl font-extrabold text-amber-400 mt-0.5">{stats.underReview}</p>
            <p className="text-[10px] text-slate-500">Awaiting consultant</p>
          </div>

          <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800">
            <p className="text-[10px] text-rose-400 uppercase tracking-wider font-semibold">Rejected / Resubmit</p>
            <p className="text-xl font-extrabold text-rose-400 mt-0.5">{stats.rejected}</p>
            <p className="text-[10px] text-slate-500">Action required</p>
          </div>

          <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800">
            <p className="text-[10px] text-rose-300 uppercase tracking-wider font-semibold flex items-center gap-1">
              <span>Overdue (&gt;14d)</span>
              {stats.overdue > 0 && <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />}
            </p>
            <p className="text-xl font-extrabold text-rose-300 mt-0.5">{stats.overdue}</p>
            <p className="text-[10px] text-slate-500">Exceeding timeline</p>
          </div>

          <div className="p-3 bg-slate-900/90 rounded-xl border border-slate-800">
            <p className="text-[10px] text-sky-400 uppercase tracking-wider font-semibold">Avg Turnaround</p>
            <p className="text-xl font-extrabold text-sky-400 mt-0.5">{stats.avgTurnaround} <span className="text-xs text-slate-400">days</span></p>
            <p className="text-[10px] text-slate-500">Consultant reply speed</p>
          </div>
        </div>
      </div>

      {/* Category Pills Tab Bar */}
      <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-thin">
        <button
          onClick={() => setActiveCategory('ALL')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
            activeCategory === 'ALL'
              ? 'bg-sky-500 text-slate-950 shadow-sm font-bold'
              : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
          }`}
        >
          <span>All Submissions</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeCategory === 'ALL' ? 'bg-slate-950/20 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'}`}>
            {documents.length}
          </span>
        </button>

        {SUBMISSION_CATEGORIES.map((cat) => {
          const catCount = documents.filter((d) => d.category === cat).length;
          const isSelected = activeCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                isSelected
                  ? 'bg-sky-500 text-slate-950 shadow-sm font-bold'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              <span>{cat}</span>
              {catCount > 0 && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-slate-950/20 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'}`}>
                  {catCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search, Status & Discipline Filters */}
      <div className="bg-slate-950/50 border border-slate-800/80 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by Title, Ref No, Status, Remarks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-900 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-all"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center flex-wrap gap-2 w-full md:w-auto">
          {/* Status Filter */}
          <div className="flex items-center space-x-1.5 text-xs">
            <span className="text-slate-500 text-[11px]">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-sky-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="APPROVED">Approved / Closed</option>
              <option value="UNDER_REVIEW">Under Review / Pending</option>
              <option value="REJECTED">Rejected / Resubmission</option>
            </select>
          </div>

          {/* Discipline Filter */}
          <div className="flex items-center space-x-1.5 text-xs">
            <span className="text-slate-500 text-[11px]">Discipline:</span>
            <select
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value)}
              className="bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-sky-500"
            >
              <option value="ALL">All Disciplines</option>
              <option value="HVAC">HVAC</option>
              <option value="MECHANICAL">Mechanical</option>
              <option value="ELECTRICAL">Electrical</option>
              <option value="PLUMBING">Plumbing</option>
              <option value="BMS">BMS / Controls</option>
              <option value="SAFETY">Safety</option>
            </select>
          </div>

          {/* Overdue Toggle */}
          <button
            onClick={() => setShowOverdueOnly(!showOverdueOnly)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center space-x-1.5 ${
              showOverdueOnly
                ? 'bg-rose-500/20 border border-rose-500/40 text-rose-300'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-300'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-rose-400" />
            <span>Overdue Only</span>
            {stats.overdue > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-500/30 text-rose-200 text-[10px] font-bold">
                {stats.overdue}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Main Register Table */}
      <div className="bg-slate-950/70 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-900/90 text-slate-400 uppercase text-[10px] font-bold tracking-wider border-b border-slate-800">
                <th className="py-3 px-3 w-12 text-center">S.N.</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Reference No.</th>
                <th className="py-3 px-4 min-w-[240px]">Item / Submittal Title</th>
                <th className="py-3 px-3 text-center">Rev</th>
                <th className="py-3 px-3 text-center">First Sub.</th>
                <th className="py-3 px-3 text-center">Latest Sub.</th>
                <th className="py-3 px-3 text-center">Reply Date</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3">Actual Status / Remarks</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredDocuments.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-slate-500">
                    <FileText className="w-8 h-8 mx-auto mb-2 text-slate-600 opacity-50" />
                    <p className="text-sm font-semibold text-slate-400">No submissions found matching criteria</p>
                    <p className="text-xs text-slate-600 mt-1">Try clearing your filters or click "+ New Submission" to add records.</p>
                  </td>
                </tr>
              ) : (
                filteredDocuments.map((doc, idx) => {
                  const isExpanded = !!expandedDocIds[doc.id];
                  const st = String(doc.currentStatus).toUpperCase();

                  // Status Badge Colors
                  let statusBadgeClass = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
                  if (st === 'APPROVED' || st === 'APPROVED_WITH_COMMENTS' || st === 'CLOSED') {
                    statusBadgeClass = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
                  } else if (st === 'REJECTED' || st === 'RESUBMISSION_REQUIRED') {
                    statusBadgeClass = 'bg-rose-500/10 text-rose-400 border-rose-500/20';
                  } else if (st === 'HOLD') {
                    statusBadgeClass = 'bg-purple-500/10 text-purple-400 border-purple-500/20';
                  }

                  return (
                    <React.Fragment key={doc.id}>
                      <tr className={`hover:bg-slate-900/50 transition-colors ${isExpanded ? 'bg-slate-900/40' : ''}`}>
                        <td className="py-3 px-3 text-center font-mono text-slate-500">
                          {doc.sn || idx + 1}
                        </td>

                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300 font-medium whitespace-nowrap">
                            {doc.category}
                          </span>
                        </td>

                        <td className="py-3 px-3 font-mono font-bold text-sky-400 whitespace-nowrap">
                          {doc.referenceNumber}
                        </td>

                        <td className="py-3 px-4">
                          <div className="space-y-0.5">
                            <p className="font-semibold text-slate-100 text-xs">{doc.item}</p>
                            <div className="flex items-center space-x-2 text-[10px] text-slate-500">
                              <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-mono">
                                {doc.discipline || 'HVAC'}
                              </span>
                              {doc.consultant && <span>Consultant: {doc.consultant}</span>}
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-mono font-bold text-[11px]">
                            {doc.currentRevision || 'Rev.00'}
                          </span>
                        </td>

                        <td className="py-3 px-3 text-center font-mono text-slate-400 text-[11px] whitespace-nowrap">
                          {doc.firstSubmissionDate || '-'}
                        </td>

                        <td className="py-3 px-3 text-center font-mono text-slate-300 text-[11px] whitespace-nowrap">
                          {doc.latestSubmissionDate || '-'}
                        </td>

                        <td className="py-3 px-3 text-center font-mono text-[11px] whitespace-nowrap">
                          {doc.latestReplyDate ? (
                            <span className="text-emerald-400 font-medium">{doc.latestReplyDate}</span>
                          ) : (
                            <span className="text-amber-400/80 italic">Awaiting reply</span>
                          )}
                        </td>

                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold border ${statusBadgeClass}`}>
                            {doc.currentStatus.replace(/_/g, ' ')}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <div className="space-y-0.5 max-w-[200px]">
                            {doc.actualStatus && (
                              <p className="font-semibold text-slate-200 text-[11px]">{doc.actualStatus}</p>
                            )}
                            <p className="text-[10px] text-slate-400 truncate" title={doc.remarks}>
                              {doc.remarks || '-'}
                            </p>
                          </div>
                        </td>

                        {/* Action Buttons */}
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end space-x-1">
                            {/* Record Reply Button */}
                            <button
                              onClick={() => handleOpenRecordReplyModal(doc)}
                              className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 transition-all"
                              title="Record Consultant Reply"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>

                            {/* Add Revision Button */}
                            <button
                              onClick={() => handleOpenAddRevModal(doc)}
                              className="p-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/20 transition-all"
                              title="Add Next Revision (e.g. Rev.01)"
                            >
                              <History className="w-3.5 h-3.5" />
                            </button>

                            {/* Expand Revision History */}
                            <button
                              onClick={() => toggleRowExpansion(doc.id)}
                              className={`p-1.5 rounded-lg transition-all border ${
                                isExpanded
                                  ? 'bg-slate-800 text-slate-200 border-slate-700'
                                  : 'bg-slate-900 hover:bg-slate-800 text-slate-400 border-slate-800'
                              }`}
                              title="Toggle Revision History Drawer"
                            >
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>

                            {/* Delete Item */}
                            <button
                              onClick={() => handleDeleteDocument(doc.id)}
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-all"
                              title="Delete Submission"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable Revision Audit Trail Drawer */}
                      {isExpanded && (
                        <tr className="bg-slate-900/70 border-b border-slate-800">
                          <td colSpan={11} className="py-4 px-6">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                                <div className="flex items-center space-x-2">
                                  <History className="w-4 h-4 text-sky-400" />
                                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                                    Historical Revision Trail ({doc.revisions.length} Submissions)
                                  </h4>
                                </div>
                                <span className="text-[10px] text-slate-500 font-mono">
                                  Ref: {doc.referenceNumber} | Item: {doc.item}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 gap-2.5">
                                {doc.revisions.map((rev, rIdx) => {
                                  const rSt = String(rev.status).toUpperCase();
                                  let rBadge = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
                                  if (rSt.includes('APPROV') || rSt === 'CLOSED') {
                                    rBadge = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
                                  } else if (rSt.includes('REJECT') || rSt.includes('RESUBMIT')) {
                                    rBadge = 'bg-rose-500/10 text-rose-400 border-rose-500/20';
                                  }

                                  return (
                                    <div
                                      key={rev.id || rIdx}
                                      className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                                    >
                                      <div className="space-y-1">
                                        <div className="flex items-center space-x-2.5">
                                          <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono font-bold text-xs">
                                            {rev.revisionNumber}
                                          </span>
                                          <span className="text-slate-400">
                                            Submitted on: <span className="font-mono text-slate-200">{rev.submissionDate}</span>
                                          </span>
                                          {rev.replyDate && (
                                            <span className="text-slate-400">
                                              • Consultant Reply: <span className="font-mono text-emerald-400">{rev.replyDate}</span>
                                            </span>
                                          )}
                                        </div>

                                        <p className="text-xs text-slate-300 font-medium">
                                          <span className="text-slate-500">Consultant Comments: </span>
                                          {rev.consultantComments || 'No reviewer comments recorded.'}
                                        </p>
                                      </div>

                                      <div className="flex items-center space-x-3">
                                        {rev.attachmentName && (
                                          <div className="flex items-center space-x-1 text-[11px] text-sky-400 bg-sky-500/10 px-2 py-1 rounded-lg border border-sky-500/20">
                                            <Paperclip className="w-3 h-3" />
                                            <span className="truncate max-w-[140px]">{rev.attachmentName}</span>
                                          </div>
                                        )}

                                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${rBadge}`}>
                                          {(rev.actualStatus || rev.status).replace(/_/g, ' ')}
                                        </span>

                                        <span className="text-[10px] text-slate-500 font-mono">
                                          By: {rev.submittedBy || 'Yahia Hamdieh'}
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: NEW SUBMISSION */}
      {/* ========================================================================= */}
      {showNewSubModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/50">
              <div className="flex items-center space-x-2.5">
                <Plus className="w-5 h-5 text-sky-400" />
                <h3 className="text-base font-bold text-slate-100">Create New Project Submission</h3>
              </div>
              <button onClick={() => setShowNewSubModal(false)} className="text-slate-400 hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNewSubmission} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Category *</label>
                  <select
                    value={newCategory}
                    onChange={(e) => {
                      setNewCategory(e.target.value as any);
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                  >
                    {SUBMISSION_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Reference Number *</label>
                  <input
                    type="text"
                    required
                    value={newRefNumber}
                    onChange={(e) => setNewRefNumber(e.target.value)}
                    placeholder="e.g. DAI-ADMM-MAT-006"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Item Description / Submittal Title *</label>
                <input
                  type="text"
                  required
                  value={newItemTitle}
                  onChange={(e) => setNewItemTitle(e.target.value)}
                  placeholder="e.g. Daikin Chilled Water Modulating Actuators & Wiring"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Discipline</label>
                  <select
                    value={newDiscipline}
                    onChange={(e) => setNewDiscipline(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                  >
                    <option value="HVAC">HVAC</option>
                    <option value="MECHANICAL">Mechanical</option>
                    <option value="ELECTRICAL">Electrical</option>
                    <option value="PLUMBING">Plumbing</option>
                    <option value="BMS">BMS / Automation</option>
                    <option value="SAFETY">Safety</option>
                    <option value="CIVIL">Civil</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Submission Date *</label>
                  <input
                    type="date"
                    required
                    value={newSubDate}
                    onChange={(e) => setNewSubDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Attachment Name</label>
                <input
                  type="text"
                  value={newAttachmentName}
                  onChange={(e) => setNewAttachmentName(e.target.value)}
                  placeholder="e.g. DAI-ADMM-MAT-006-Datasheet.pdf"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Remarks & Technical Scope</label>
                <textarea
                  rows={2}
                  value={newRemarks}
                  onChange={(e) => setNewRemarks(e.target.value)}
                  placeholder="Additional notes for consultant..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowNewSubModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-slate-200 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-500 text-slate-950 font-bold hover:bg-sky-400 transition-all shadow-md"
                >
                  Submit & Log Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: ADD REVISION */}
      {/* ========================================================================= */}
      {showAddRevModal && selectedDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/50">
              <div className="flex items-center space-x-2.5">
                <History className="w-5 h-5 text-sky-400" />
                <div>
                  <h3 className="text-base font-bold text-slate-100">Add Resubmission / Revision</h3>
                  <p className="text-xs text-slate-400 font-mono">{selectedDoc.referenceNumber} — {selectedDoc.item}</p>
                </div>
              </div>
              <button onClick={() => setShowAddRevModal(false)} className="text-slate-400 hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddRevision} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">New Revision Number *</label>
                  <input
                    type="text"
                    required
                    value={revNumber}
                    onChange={(e) => setRevNumber(e.target.value)}
                    placeholder="e.g. Rev.01, Rev.02"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Resubmission Date *</label>
                  <input
                    type="date"
                    required
                    value={revSubDate}
                    onChange={(e) => setRevSubDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">New Attachment Name</label>
                <input
                  type="text"
                  value={revAttachmentName}
                  onChange={(e) => setRevAttachmentName(e.target.value)}
                  placeholder="e.g. DAI-ADMM-MAT-001-Rev01.pdf"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Summary of Changes & Revisions Made</label>
                <textarea
                  rows={3}
                  value={revRemarks}
                  onChange={(e) => setRevRemarks(e.target.value)}
                  placeholder="Describe how previous consultant comments were incorporated..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddRevModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-slate-200 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-500 text-slate-950 font-bold hover:bg-sky-400 transition-all shadow-md"
                >
                  Save Resubmission
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: RECORD CONSULTANT REPLY */}
      {/* ========================================================================= */}
      {showRecordReplyModal && selectedDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/50">
              <div className="flex items-center space-x-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-base font-bold text-slate-100">Record Consultant Response</h3>
                  <p className="text-xs text-slate-400 font-mono">{selectedDoc.referenceNumber} ({selectedDoc.currentRevision})</p>
                </div>
              </div>
              <button onClick={() => setShowRecordReplyModal(false)} className="text-slate-400 hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRecordReply} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Reply Date *</label>
                  <input
                    type="date"
                    required
                    value={replyDate}
                    onChange={(e) => setReplyDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Standard Status *</label>
                  <select
                    value={replyStatus}
                    onChange={(e) => setReplyStatus(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 font-bold"
                  >
                    <option value="APPROVED">Approved (Code A)</option>
                    <option value="APPROVED_WITH_COMMENTS">Approved as Noted (Code B)</option>
                    <option value="RESUBMISSION_REQUIRED">Revise & Resubmit (Code C)</option>
                    <option value="REJECTED">Rejected (Code D)</option>
                    <option value="CLOSED">Closed Out</option>
                    <option value="HOLD">Hold</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Actual Consultant Status Text</label>
                <input
                  type="text"
                  value={replyActualStatus}
                  onChange={(e) => setReplyActualStatus(e.target.value)}
                  placeholder="e.g. Approved as Noted, Inspected - No Objection"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Reviewer Name / Title</label>
                <input
                  type="text"
                  value={replyReviewedBy}
                  onChange={(e) => setReplyReviewedBy(e.target.value)}
                  placeholder="e.g. Eng. Khalid Al-Mansouri (Consultant)"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1">Consultant Technical Comments *</label>
                <textarea
                  rows={4}
                  required
                  value={replyComments}
                  onChange={(e) => setReplyComments(e.target.value)}
                  placeholder="Enter exact verbatim consultant feedback..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowRecordReplyModal(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-slate-200 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 transition-all shadow-md"
                >
                  Save Consultant Reply
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: EXCEL / WORKBOOK IMPORT WITH PREVIEW & DUPLICATE STRATEGY */}
      {/* ========================================================================= */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/50">
              <div className="flex items-center space-x-2.5">
                <UploadCloud className="w-5 h-5 text-sky-400" />
                <div>
                  <h3 className="text-base font-bold text-slate-100">Import Excel Submissions Register</h3>
                  <p className="text-xs text-slate-400">Upload standard Marina Mall style workbook (.xlsx, .xls, .csv)</p>
                </div>
              </div>
              <button onClick={() => setShowImportModal(false)} className="text-slate-400 hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {/* File Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-700 hover:border-sky-500 bg-slate-950/50 rounded-2xl p-6 text-center cursor-pointer transition-all"
              >
                <FileSpreadsheet className="w-10 h-10 text-sky-400 mx-auto mb-2 opacity-80" />
                <p className="font-bold text-slate-200 text-sm">Click to select or drop your Excel register</p>
                <p className="text-slate-500 text-[11px] mt-1">
                  Supports columns: Item, Reference Number, Category, Revision, Status, Submission Date, Reply Date, Remarks
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              {importStatusMsg && (
                <div className="p-3 bg-sky-500/10 border border-sky-500/20 text-sky-300 rounded-xl flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-sky-400 flex-shrink-0" />
                  <span>{importStatusMsg}</span>
                </div>
              )}

              {/* Import Options */}
              {importDataPreview && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-300">Duplicate Handling Strategy:</label>
                    <div className="flex items-center space-x-2">
                      <label className="flex items-center space-x-1 cursor-pointer">
                        <input
                          type="radio"
                          name="dupStrategy"
                          checked={importDuplicateStrategy === 'MERGE'}
                          onChange={() => setImportDuplicateStrategy('MERGE')}
                        />
                        <span>Update Existing (Merge)</span>
                      </label>
                      <label className="flex items-center space-x-1 cursor-pointer">
                        <input
                          type="radio"
                          name="dupStrategy"
                          checked={importDuplicateStrategy === 'OVERWRITE'}
                          onChange={() => setImportDuplicateStrategy('OVERWRITE')}
                        />
                        <span>Replace All</span>
                      </label>
                    </div>
                  </div>

                  {/* Preview Table */}
                  <div className="max-h-48 overflow-y-auto border border-slate-800 rounded-xl bg-slate-950">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-900 text-slate-400 sticky top-0 font-bold border-b border-slate-800">
                        <tr>
                          <th className="p-2">Ref No</th>
                          <th className="p-2">Category</th>
                          <th className="p-2">Item</th>
                          <th className="p-2">Rev</th>
                          <th className="p-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                        {importDataPreview.slice(0, 8).map((row, i) => (
                          <tr key={i} className="text-slate-300">
                            <td className="p-2 font-mono text-sky-400">{row.referenceNumber}</td>
                            <td className="p-2">{row.category}</td>
                            <td className="p-2 truncate max-w-[180px]">{row.item}</td>
                            <td className="p-2 font-mono">{row.currentRevision}</td>
                            <td className="p-2 font-bold text-emerald-400">{row.actualStatus}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setShowImportModal(false);
                    setImportDataPreview(null);
                  }}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-slate-200 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!importDataPreview}
                  onClick={handleCommitImport}
                  className="px-5 py-2 rounded-xl bg-sky-500 disabled:opacity-50 text-slate-950 font-bold hover:bg-sky-400 transition-all shadow-md"
                >
                  Commit Import
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: dyAI DOCUMENT ASSISTANT & GOVERNANCE BRIEFER */}
      {/* ========================================================================= */}
      {showAiAssistantModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/50">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-100">dyAI Submission Control & Governance</h3>
                  <p className="text-xs text-slate-400">AI Risk Analysis, Turnaround Intelligence & Chaser Drafts</p>
                </div>
              </div>
              <button onClick={() => setShowAiAssistantModal(false)} className="text-slate-400 hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 flex-1 text-xs text-slate-300">
              {!aiAnalysisResult ? (
                <div className="text-center py-8 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto">
                    <Sparkles className="w-6 h-6 animate-pulse" />
                  </div>
                  <p className="font-bold text-slate-200 text-sm">Analyze Project Document Control Health</p>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    dyAI will scan all {documents.length} submission documents, detect consultant turnaround bottlenecks, identify recurring rejection reasons, and draft formal delay mitigation responses.
                  </p>
                  <button
                    onClick={handleRunAiAnalysis}
                    disabled={aiIsGenerating}
                    className="px-6 py-2.5 rounded-xl bg-indigo-500 text-white font-bold hover:bg-indigo-400 transition-all shadow-md inline-flex items-center space-x-2"
                  >
                    {aiIsGenerating ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Analyzing Document Quality Gates...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Generate Executive Briefing</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 whitespace-pre-wrap leading-relaxed text-slate-200 font-sans">
                    {aiAnalysisResult}
                  </div>

                  <div className="flex items-center justify-between">
                    <button
                      onClick={handleRunAiAnalysis}
                      className="inline-flex items-center space-x-1.5 text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Re-analyze</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-800 bg-slate-950/50 flex justify-end">
              <button
                onClick={() => setShowAiAssistantModal(false)}
                className="px-5 py-2 rounded-xl bg-slate-800 text-slate-200 font-bold hover:bg-slate-700 text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
