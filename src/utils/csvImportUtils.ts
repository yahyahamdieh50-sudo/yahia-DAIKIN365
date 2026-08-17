import Papa from 'papaparse';
import { Project, ProjectStatus, PhaseProgress } from '../types';
import { HVAC_PROJECT_TEMPLATES } from './projectTemplates';

export interface ColumnMapping {
  rawHeader: string;
  mappedField: string;
}

export interface ImportErrorItem {
  rowNumber: number;
  projectNumber?: string;
  projectName?: string;
  errorMessage: string;
  suggestedCorrection: string;
  rawRowData: Record<string, string>;
}

export interface DuplicateWarningItem {
  rowNumber: number;
  projectNumber: string;
  projectName: string;
  existingProjectId: string;
  reason: string;
  pastedRowData: Record<string, string>;
}

export interface ParsedImportResult {
  totalRows: number;
  validProjects: Project[];
  errors: ImportErrorItem[];
  duplicates: DuplicateWarningItem[];
  rawRows: Record<string, string>[];
}

// Canonical Fields
export const CANONICAL_FIELDS: { key: string; label: string; required: boolean }[] = [
  { key: 'projectNumber', label: 'Project / SOR Number', required: true },
  { key: 'projectName', label: 'Project Name', required: true },
  { key: 'client', label: 'Client Name', required: true },
  { key: 'consultant', label: 'Consultant Name', required: false },
  { key: 'mainContractor', label: 'Main Contractor', required: false },
  { key: 'location', label: 'Location / Site', required: true },
  { key: 'projectManagerName', label: 'Project Manager', required: false },
  { key: 'inCharge', label: 'Project Engineer / In-Charge', required: false },
  { key: 'plannedStartDate', label: 'Start Date (YYYY-MM-DD)', required: false },
  { key: 'plannedCompletionDate', label: 'Completion Date (YYYY-MM-DD)', required: false },
  { key: 'commercialValueAed', label: 'Contract Value (AED)', required: false },
  { key: 'overallProgress', label: 'Current Progress %', required: false },
  { key: 'status', label: 'Current Status', required: false },
  { key: 'blockerCategory', label: 'Blocker / Delay Category', required: false },
  { key: 'nextActionToClose', label: 'Next Action / Remark', required: false },
  { key: 'sorNumber', label: 'SO Number', required: false },
  { key: 'poNumber', label: 'PO Number', required: false },
  { key: 'templateId', label: 'Project Schedule Template', required: false },
];

/**
 * Downloads a standard CSV template for bulk project onboarding
 */
export function downloadCsvTemplate() {
  const headers = [
    'Project Number',
    'Project Name',
    'Client',
    'Consultant',
    'Main Contractor',
    'Location',
    'Project Manager',
    'Project Engineer',
    'Start Date',
    'Planned Completion Date',
    'Contract Value AED',
    'Current Progress %',
    'Current Status',
    'Blocker Category',
    'Next Action',
    'SO Number',
    'PO Number',
    'Template Type',
  ];

  const sampleRow1 = [
    'SOR-2026-901',
    'Lafzeyyah Commercial Tower Chiller Retrofit',
    'Lafzeyyah Properties',
    'Khatib & Alami',
    'Amana Contracting',
    'Business Bay, Dubai',
    'Nasr Ammari',
    'Yahia Hamdieh',
    '2026-08-15',
    '2026-11-30',
    '850000',
    '35',
    'ON_TRACK',
    'None',
    'Chiller delivery scheduled for 20 Sept',
    'SO-99210',
    'PO-88120',
    'chiller-replacement',
  ];

  const sampleRow2 = [
    'SOR-2026-902',
    'Marina Mall AHU EC Fan Upgrade',
    'Emaar Malls',
    'Daikin Engineering',
    'Direct',
    'Dubai Marina',
    'Nasr Ammari',
    'Ali Syed',
    '2026-08-20',
    '2026-10-15',
    '420000',
    '60',
    'ATTENTION_REQUIRED',
    'CLIENT',
    'Awaiting client shutdown approval',
    'SO-99211',
    'PO-88121',
    'ahu-fahu-replacement',
  ];

  const csvContent = Papa.unparse({
    fields: headers,
    data: [sampleRow1, sampleRow2],
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'Daikin_Bulk_Project_Import_Template.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Auto-detects field mapping from raw headers
 */
export function autoMapHeaders(rawHeaders: string[]): ColumnMapping[] {
  return rawHeaders.map((header) => {
    const clean = header.trim().toLowerCase().replace(/[^a-z0-9]/g, '');

    let mapped = '';
    if (clean.includes('projectnumber') || clean.includes('projectno') || clean.includes('sor') || clean.includes('projno') || clean.includes('sorno')) {
      mapped = 'projectNumber';
    } else if (clean.includes('projectname') || clean.includes('projname') || clean.includes('projecttitle') || clean.includes('project') || clean.includes('title')) {
      mapped = 'projectName';
    } else if (clean.includes('client') || clean.includes('customer')) {
      mapped = 'client';
    } else if (clean.includes('consultant')) {
      mapped = 'consultant';
    } else if (clean.includes('contractor') || clean.includes('maincontractor')) {
      mapped = 'mainContractor';
    } else if (clean.includes('location') || clean.includes('site') || clean.includes('city') || clean.includes('area')) {
      mapped = 'location';
    } else if (clean.includes('pm') || clean.includes('projectmanager')) {
      mapped = 'projectManagerName';
    } else if (clean.includes('pe') || clean.includes('engineer') || clean.includes('incharge') || clean.includes('projectengineer')) {
      mapped = 'inCharge';
    } else if (clean.includes('startdate') || clean.includes('start')) {
      mapped = 'plannedStartDate';
    } else if (clean.includes('completion') || clean.includes('finish') || clean.includes('enddate') || clean.includes('targetdate')) {
      mapped = 'plannedCompletionDate';
    } else if (clean.includes('value') || clean.includes('contractvalue') || clean.includes('amount') || clean.includes('aed') || clean.includes('commercial')) {
      mapped = 'commercialValueAed';
    } else if (clean.includes('progress') || clean.includes('completion') || clean.includes('percent') || clean.includes('overall')) {
      mapped = 'overallProgress';
    } else if (clean.includes('status')) {
      mapped = 'status';
    } else if (clean.includes('blocker') || clean.includes('delay') || clean.includes('category')) {
      mapped = 'blockerCategory';
    } else if (clean.includes('action') || clean.includes('nextaction') || clean.includes('remark') || clean.includes('notes')) {
      mapped = 'nextActionToClose';
    } else if (clean.includes('sonumber') || clean.includes('salesorder') || clean.includes('so')) {
      mapped = 'sorNumber';
    } else if (clean.includes('ponumber') || clean.includes('po')) {
      mapped = 'poNumber';
    } else if (clean.includes('template')) {
      mapped = 'templateId';
    }

    return { rawHeader: header, mappedField: mapped };
  });
}

/**
 * Parses raw text (pasted table/CSV/TSV) or file into structured objects
 */
export function parseRawTableData(rawInput: string): Record<string, string>[] {
  const result = Papa.parse<Record<string, string>>(rawInput.trim(), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  return result.data || [];
}

/**
 * Validates, checks for duplicates, and builds Project objects
 */
export function validateAndProcessImport(
  rawRows: Record<string, string>[],
  mappings: ColumnMapping[],
  existingProjects: Project[],
  defaultAssignedEmail?: string,
  defaultAssignedName?: string
): ParsedImportResult {
  const validProjects: Project[] = [];
  const errors: ImportErrorItem[] = [];
  const duplicates: DuplicateWarningItem[] = [];

  const mapLookup: Record<string, string> = {};
  mappings.forEach((m) => {
    if (m.mappedField) mapLookup[m.rawHeader] = m.mappedField;
  });

  rawRows.forEach((row, idx) => {
    const rowNum = idx + 1;
    const projectData: Record<string, any> = {};

    Object.entries(row).forEach(([rawHeader, val]) => {
      const mappedKey = mapLookup[rawHeader];
      if (mappedKey) {
        projectData[mappedKey] = String(val).trim();
      }
    });

    // Validation 1: Required Fields Check
    const missingFields: string[] = [];
    if (!projectData.projectNumber) missingFields.push('Project Number');
    if (!projectData.projectName) missingFields.push('Project Name');

    if (missingFields.length > 0) {
      errors.push({
        rowNumber: rowNum,
        projectNumber: projectData.projectNumber || 'N/A',
        projectName: projectData.projectName || 'N/A',
        errorMessage: `Missing required field(s): ${missingFields.join(', ')}`,
        suggestedCorrection: 'Provide valid values for required fields',
        rawRowData: row,
      });
      return;
    }

    // Validation 2: Progress Number Check
    let rawProg = parseFloat(projectData.overallProgress || '0');
    if (isNaN(rawProg)) rawProg = 0;
    if (rawProg < 0 || rawProg > 100) {
      errors.push({
        rowNumber: rowNum,
        projectNumber: projectData.projectNumber,
        projectName: projectData.projectName,
        errorMessage: `Invalid progress percentage (${projectData.overallProgress}). Must be between 0 and 100.`,
        suggestedCorrection: 'Correct progress percentage value',
        rawRowData: row,
      });
      return;
    }

    // Duplicate Check against central database
    const existingMatch = existingProjects.find(
      (p) =>
        p.projectNumber.toLowerCase() === projectData.projectNumber.toLowerCase() ||
        (p.sorNumber && projectData.sorNumber && p.sorNumber.toLowerCase() === projectData.sorNumber.toLowerCase()) ||
        (p.projectName.toLowerCase() === projectData.projectName.toLowerCase() && p.location.toLowerCase() === (projectData.location || '').toLowerCase())
    );

    if (existingMatch) {
      duplicates.push({
        rowNumber: rowNum,
        projectNumber: projectData.projectNumber,
        projectName: projectData.projectName,
        existingProjectId: existingMatch.id,
        reason: `Matches existing Project #${existingMatch.projectNumber} (${existingMatch.projectName})`,
        pastedRowData: row,
      });
    }

    // Status sanitization
    let statusVal: ProjectStatus = 'ON_TRACK';
    const rawStatus = (projectData.status || '').toUpperCase();
    if (rawStatus.includes('COMPLETED')) statusVal = 'COMPLETED';
    else if (rawStatus.includes('ATTENTION')) statusVal = 'ATTENTION_REQUIRED';
    else if (rawStatus.includes('RISK')) statusVal = 'AT_RISK';
    else if (rawStatus.includes('DELAY')) statusVal = 'DELAYED';

    // Contract Value
    let commValue = parseFloat(projectData.commercialValueAed || '0');
    if (isNaN(commValue)) commValue = 0;

    // Pick Template if provided
    const templateMatch = HVAC_PROJECT_TEMPLATES.find((t) => t.id === projectData.templateId) || HVAC_PROJECT_TEMPLATES[0];

    // Build Milestones
    const milestones = templateMatch.milestones.map((m, mIdx) => ({
      ...m,
      id: `m-imp-${Date.now()}-${mIdx}`,
    }));

    // Default Phase Progress
    const defaultPhase: PhaseProgress = {
      engineering: rawProg >= 20 ? 100 : Math.round(rawProg * 5),
      materialSubmittal: rawProg >= 30 ? 100 : Math.round(rawProg * 3.3),
      procurement: rawProg >= 40 ? 100 : Math.round(rawProg * 2.5),
      delivery: rawProg >= 50 ? 100 : Math.round(rawProg * 2),
      installation: rawProg >= 70 ? 100 : Math.round(rawProg * 1.4),
      electricalWorks: rawProg >= 80 ? 100 : Math.round(rawProg * 1.25),
      mechanicalWorks: rawProg >= 85 ? 100 : Math.round(rawProg * 1.17),
      controlsBms: rawProg >= 90 ? 100 : Math.round(rawProg * 1.11),
      testingCommissioning: rawProg >= 95 ? 100 : Math.round(rawProg * 1.05),
      documentation: rawProg >= 98 ? 100 : Math.round(rawProg * 1.02),
      handover: rawProg === 100 ? 100 : 0,
    };

    const assignedEngineer = projectData.inCharge || defaultAssignedName || 'Yahia Hamdieh';
    const assignedPm = projectData.projectManagerName || 'Nasr Ammari';

    const newProjectObj: Project = {
      id: existingMatch ? existingMatch.id : `proj-bulk-${Date.now()}-${rowNum}`,
      projectNumber: projectData.projectNumber,
      projectName: projectData.projectName,
      client: projectData.client || 'Client Representative',
      consultant: projectData.consultant || 'Daikin Engineering',
      mainContractor: projectData.mainContractor || 'Direct',
      location: projectData.location || 'UAE Site',
      projectManagerId: 'usr-pm-1',
      projectManagerName: assignedPm,
      projectEngineerIds: ['usr-pe-1'],
      projectEngineerNames: [assignedEngineer],
      plannedStartDate: projectData.plannedStartDate || '2026-08-15',
      plannedCompletionDate: projectData.plannedCompletionDate || '2026-11-30',
      status: statusVal,
      healthScore: Math.round(rawProg),
      phaseProgress: defaultPhase,
      overallProgress: rawProg,
      plannedProgress: rawProg > 10 ? rawProg - 5 : rawProg,
      milestones: milestones,
      equipment: [
        {
          id: `eq-imp-${Date.now()}`,
          tagNo: `${templateMatch.defaultEquipmentCategory}-01`,
          category: templateMatch.defaultEquipmentCategory,
          modelNumber: 'DAIKIN-ADVANCED-HVAC',
          locationArea: 'Main Mechanical Plant',
          status: rawProg >= 90 ? 'COMMISSIONED' : rawProg >= 60 ? 'INSTALLED' : 'ORDERED',
          isQrVisible: true,
        },
      ],
      commissioning: [
        {
          id: `comm-imp-${Date.now()}`,
          systemName: `${templateMatch.defaultEquipmentCategory} Commissioning`,
          waterQualityCheck: 'PASSED',
          electricalPowerReady: 'READY',
          bmsControlsReady: 'READY',
          tabBalancingReady: 'PASSED',
          overallStatus: rawProg >= 90 ? 'COMMISSIONED' : 'READY_FOR_COMMISSIONING',
          isQrVisible: true,
        },
      ],
      delays: projectData.blockerCategory && projectData.blockerCategory !== 'None' ? [
        {
          id: `dl-imp-${Date.now()}`,
          title: `Site delay related to ${projectData.blockerCategory}`,
          category: projectData.blockerCategory as any,
          impactDays: 14,
          description: projectData.nextActionToClose || 'Pending action to resolve delay',
          mitigationAction: 'Follow up with stakeholders',
          responsibleOwner: assignedEngineer,
          dueDate: projectData.plannedCompletionDate || '2026-10-15',
          status: 'OPEN',
          identifiedDate: '2026-08-10',
        }
      ] : [],
      clientActions: [],
      documents: [],
      photos: [],
      updates: [
        {
          id: `up-imp-${Date.now()}`,
          date: '2026-08-10',
          overallPercentage: rawProg,
          completedActivities: ['Bulk Project Onboarding'],
          currentActivities: [projectData.nextActionToClose || 'Site execution ongoing'],
          upcomingActivities: ['Testing & Commissioning'],
          generalRemarks: `Imported via Bulk Project List (${new Date().toLocaleDateString('en-GB')})`,
          submittedBy: defaultAssignedEmail || 'yahyahamdieh50@gmail.com',
          status: 'APPROVED',
          isQrVisible: true,
        },
      ],
      qrConfig: {
        qrCodeId: `QR-${projectData.projectNumber}`,
        isActive: true,
        generatedAt: new Date().toISOString(),
        generatedBy: defaultAssignedEmail || 'system',
        publicAccessUrl: `${window.location.origin}/?publicQr=${projectData.projectNumber}`,
      },
      publicRemarks: projectData.nextActionToClose || 'Bulk project active',
      commercialValueAed: commValue,
      remainingValueAed: commValue * (1 - rawProg / 100),
      sorNumber: projectData.sorNumber || projectData.projectNumber,
      criticality: rawProg < 50 ? 'H' : 'M',
      blockerCategory: projectData.blockerCategory || 'None',
      nextActionToClose: projectData.nextActionToClose || 'On track',
      inCharge: assignedEngineer,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    validProjects.push(newProjectObj);
  });

  return {
    totalRows: rawRows.length,
    validProjects,
    errors,
    duplicates,
    rawRows,
  };
}
