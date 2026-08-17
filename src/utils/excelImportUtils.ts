import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { Project, User, ProjectMember, ProjectStatus } from '../types';

export interface ColumnMappingDefinition {
  fieldKey: string;
  label: string;
  category: 'core' | 'financial' | 'dates_status' | 'execution' | 'ownership' | 'technical';
  synonyms: string[];
  required?: boolean;
}

export const AVAILABLE_FIELDS: ColumnMappingDefinition[] = [
  {
    fieldKey: 'projectNumber',
    label: 'SOR # / Project Number',
    category: 'core',
    synonyms: ['sor', 'sor #', 'sor no', 'sor_no', 'project_id', 'project id', 'project #', 'project no', 'prj #', 'ref #', 'reference', 'job #', 'code', 'project code'],
    required: true,
  },
  {
    fieldKey: 'projectName',
    label: 'Project Name / Title',
    category: 'core',
    synonyms: ['project', 'project name', 'project_name', 'project title', 'title', 'description', 'job name', 'site name', 'project description', 'building'],
    required: true,
  },
  {
    fieldKey: 'quarter',
    label: 'Quarter / Period',
    category: 'core',
    synonyms: ['quarter', 'qtr', 'period', 'fy quarter', 'quarter / period', 'q'],
  },
  {
    fieldKey: 'location',
    label: 'Location / Emirate / Area',
    category: 'core',
    synonyms: ['location', 'city', 'area', 'emirate', 'site location', 'region', 'place', 'country'],
  },
  {
    fieldKey: 'client',
    label: 'Client / Customer Name',
    category: 'core',
    synonyms: ['client', 'customer', 'owner / client', 'employer', 'client name', 'account'],
  },
  {
    fieldKey: 'consultant',
    label: 'Consultant Engineer',
    category: 'core',
    synonyms: ['consultant', 'supervising engineer', 'designer', 'consultant name'],
  },
  {
    fieldKey: 'criticality',
    label: 'Criticality (H / M / L)',
    category: 'dates_status',
    synonyms: ['criticality', 'priority', 'importance', 'urgency', 'severity', 'crit'],
  },
  {
    fieldKey: 'overallProgress',
    label: 'Progress (%)',
    category: 'dates_status',
    synonyms: ['progress', 'progress %', 'progress_percent', '% complete', 'completion', 'actual progress', 'progress % complete', 'overall progress'],
  },
  {
    fieldKey: 'status',
    label: 'Project Status',
    category: 'dates_status',
    synonyms: ['status', 'project status', 'health', 'condition', 'state', 'current status'],
  },
  {
    fieldKey: 'ownerUserId',
    label: 'Owner User ID / Identifier',
    category: 'ownership',
    synonyms: ['owner_user_id', 'owner id', 'user_id', 'assigned_user_id', 'user id'],
  },
  {
    fieldKey: 'ownerName',
    label: 'In-Charge (Primary Owner)',
    category: 'ownership',
    synonyms: ['in-charge', 'in charge', 'incharge', 'primary in-charge', 'primary in charge', 'primary incharge', 'primary owner', 'lead engineer', 'lead in-charge', 'engineer in charge', 'pe 1', 'pe1', 'pe-1', 'in-charge 1', 'in charge 1', 'owner_name', 'owner', 'project manager', 'pm', 'lead', 'assigned to', 'project engineer', 'pe', 'resp', 'responsible'],
  },
  {
    fieldKey: 'inCharge2',
    label: 'In-Charge 2 (Informational Only)',
    category: 'ownership',
    synonyms: ['in-charge 2', 'in charge 2', 'incharge 2', 'in-charge2', 'incharge2', 'in charge - 2', 'in-charge - 2', 'in-charge (2)', 'in charge (2)', 'secondary in charge', 'secondary in-charge', 'secondary incharge', 'secondary owner', 'backup engineer', 'assistant engineer', 'co-in-charge', 'support engineer', 'pe 2', 'pe2', 'pe-2'],
  },
  {
    fieldKey: 'ownerEmail',
    label: 'Owner Email',
    category: 'ownership',
    synonyms: ['owner_email', 'email', 'email address', 'in-charge email', 'pm email', 'pe email'],
  },
  {
    fieldKey: 'memberCode',
    label: 'Member Code',
    category: 'ownership',
    synonyms: ['member_code', 'member code', 'staff id', 'employee code', 'emp id', 'user code'],
  },
  {
    fieldKey: 'permission',
    label: 'App Role / Permission',
    category: 'ownership',
    synonyms: ['permission', 'role', 'app role', 'access level', 'user role'],
  },
  {
    fieldKey: 'commercialValueAed',
    label: 'Project Value (AED excl. VAT)',
    category: 'financial',
    synonyms: ['project_value_aed', 'project value (aed excl. vat)', 'project value (aed)', 'project value', 'contract sum', 'value', 'amount (aed)', 'amount', 'contract value', 'cost', 'total aed'],
  },
  {
    fieldKey: 'remainingValueAed',
    label: 'Remaining Value (AED)',
    category: 'financial',
    synonyms: ['remaining_value_aed', 'remaining (aed excl. vat)', 'remaining (aed)', 'remaining value', 'balance (aed)', 'balance', 'outstanding'],
  },
  {
    fieldKey: 'subcontractor',
    label: 'Subcontractor / Installation Partner',
    category: 'execution',
    synonyms: ['subcontractor', 'sub-contractor', 'subc', 'installer', 'contractor', 'vendor', 'partner'],
  },
  {
    fieldKey: 'equipmentSummary',
    label: 'Equipment / Units Summary',
    category: 'technical',
    synonyms: ['equipment', 'hvac equipment', 'units', 'chillers', 'fahu', 'ahu', 'vrv', 'model', 'capacity', 'equipment list'],
  },
  {
    fieldKey: 'paymentTerms',
    label: 'Payment Terms',
    category: 'financial',
    synonyms: ['payment_terms', 'payment terms', 'terms of payment', 'milestone terms', 'billing terms'],
  },
  {
    fieldKey: 'coatingPumps',
    label: 'Coating / Pumps Scope',
    category: 'technical',
    synonyms: ['coating_pumps', 'coating / pumps', 'coating', 'pumps', 'coating & pumps'],
  },
  {
    fieldKey: 'csm',
    label: 'CSM (Commissioning & Service)',
    category: 'technical',
    synonyms: ['csm', 'csm scope', 'commissioning service', 'service contract'],
  },
  {
    fieldKey: 'buyback',
    label: 'Buyback',
    category: 'financial',
    synonyms: ['buyback', 'buy back', 'trade-in', 'scrap buyback'],
  },
  {
    fieldKey: 'subcInvoicePending',
    label: 'Subcontractor Invoice Pending',
    category: 'financial',
    synonyms: ['subc_invoice_pending', 'subc invoice pending', 'subcontractor invoice', 'pending subc inv'],
  },
  {
    fieldKey: 'completionInvoices',
    label: 'Completion & Invoices Milestone',
    category: 'financial',
    synonyms: ['completion_invoices', 'aug completion & invoices', 'completion & invoices', 'invoicing milestone', 'billing status'],
  },
  {
    fieldKey: 'tasksRemarks',
    label: 'Tasks & Remarks',
    category: 'execution',
    synonyms: ['tasks_remarks', 'tasks & remarks', 'tasks', 'remarks', 'notes', 'comments', 'site remarks', 'execution notes'],
  },
  {
    fieldKey: 'issuesAtSite',
    label: 'Issues at Site',
    category: 'execution',
    synonyms: ['issues_at_site', 'issues at site', 'site issues', 'problems', 'challenges', 'snags summary'],
  },
  {
    fieldKey: 'variationsSummary',
    label: 'Variations / VO Details',
    category: 'financial',
    synonyms: ['variations', 'variation orders', 'vo', 'claims', 'scope additions'],
  },
  {
    fieldKey: 'blockerCategory',
    label: 'Blocker / Waiting For',
    category: 'execution',
    synonyms: ['blocker', 'blocker category', 'waiting for', 'held by', 'dependency', 'pending with', 'bottleneck'],
  },
  {
    fieldKey: 'nextActionToClose',
    label: 'Next Action to Close',
    category: 'execution',
    synonyms: ['next_action', 'next action', 'next action to close it', 'action to close', 'next step', 'immediate action'],
  },
  {
    fieldKey: 'plannedCompletionDate',
    label: 'Target Completion Date',
    category: 'dates_status',
    synonyms: ['target date', 'planned completion date', 'due date', 'finish date', 'completion date', 'target', 'deadline', 'handover date'],
  },
  {
    fieldKey: 'plannedStartDate',
    label: 'Planned Start Date',
    category: 'dates_status',
    synonyms: ['start date', 'planned start date', 'commencement date', 'kickoff date'],
  },
];

export interface ParsedWorksheet {
  sheetName: string;
  rowCount: number;
  headers: string[];
  dataMatrix: (string | number | boolean | null)[][];
  autoMappings: Record<string, string>; // headerName -> fieldKey
}

export interface ParsedImportRow {
  rowNumber: number;
  rawCells: Record<string, any>;
  mappedProject: Partial<Project>;
  resolvedOwner?: User;
  resolvedMembers: ProjectMember[];
  validationStatus: 'VALID' | 'WARNING' | 'ERROR';
  validationMessage?: string;
  duplicateType: 'NEW' | 'UPDATE_EXISTING' | 'DUPLICATE_IN_FILE' | 'INVALID';
  existingProjectMatch?: Project;
  diffSummary?: Record<string, { oldVal: any; newVal: any }>;
  isIncluded: boolean;
}

export interface ParsedWorkbookResult {
  fileName: string;
  fileType: 'xlsx' | 'xls' | 'csv' | 'pasted';
  sheets: ParsedWorksheet[];
  activeSheetName: string;
  detectedHeaders: string[];
  mappings: Record<string, string>; // header -> fieldKey
  parsedRows: ParsedImportRow[];
  summary: {
    totalRows: number;
    validCount: number;
    newCount: number;
    updateCount: number;
    warningCount: number;
    errorCount: number;
    totalPortfolioValueAed: number;
  };
}

/**
 * Normalizes string for fuzzy header comparison
 */
function normalizeHeaderString(str: string): string {
  return (str || '')
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[_\-./\\()[\]{}:;,]/g, ' ')
    .replace(/\s+/g, ' ');
}

/**
 * Automatically maps raw header names to our project fields
 */
export function autoDetectColumnMappings(headers: string[]): Record<string, string> {
  const mappings: Record<string, string> = {};
  const usedFields = new Set<string>();

  headers.forEach((header) => {
    const norm = normalizeHeaderString(header);
    if (!norm) {
      mappings[header] = 'ignore';
      return;
    }

    let matchedField: string = 'ignore';

    // 1. Check for specific In-Charge 2 / Secondary In-Charge first to prevent being stolen by ownerName
    const isInCharge2Header =
      norm === 'in charge 2' ||
      norm === 'in charge2' ||
      norm === 'incharge 2' ||
      norm === 'incharge2' ||
      norm === 'in charge - 2' ||
      norm === 'in charge (2)' ||
      norm.includes('in charge 2') ||
      norm.includes('in charge2') ||
      norm.includes('incharge 2') ||
      norm.includes('incharge2') ||
      norm.includes('secondary in charge') ||
      norm.includes('secondary incharge') ||
      norm.includes('secondary owner') ||
      norm.includes('backup engineer') ||
      norm.includes('co in charge') ||
      norm.includes('pe 2') ||
      norm.includes('pe2');

    if (isInCharge2Header && !usedFields.has('inCharge2')) {
      matchedField = 'inCharge2';
      usedFields.add('inCharge2');
      mappings[header] = matchedField;
      return;
    }

    // 2. Exact or synonym match
    for (const field of AVAILABLE_FIELDS) {
      if (usedFields.has(field.fieldKey)) continue;

      const directMatch = normalizeHeaderString(field.fieldKey) === norm || normalizeHeaderString(field.label) === norm;
      const synonymMatch = field.synonyms.some((syn) => {
        const normSyn = normalizeHeaderString(syn);
        return norm === normSyn || norm.includes(normSyn) || normSyn.includes(norm);
      });

      if (directMatch || synonymMatch) {
        matchedField = field.fieldKey;
        usedFields.add(field.fieldKey);
        break;
      }
    }

    // 3. Fuzzy heuristics fallback
    if (matchedField === 'ignore') {
      if (norm.includes('sor') || norm.includes('project no') || norm.includes('proj no') || norm.includes('ref')) {
        matchedField = 'projectNumber';
      } else if (norm.includes('project') || norm.includes('title') || norm.includes('name')) {
        matchedField = 'projectName';
      } else if (norm.includes('charge 2') || norm.includes('secondary')) {
        matchedField = 'inCharge2';
      } else if (norm.includes('charge') || norm.includes('engineer') || norm.includes('owner')) {
        matchedField = 'ownerName';
      } else if (norm.includes('val') || norm.includes('amount') || norm.includes('aed') || norm.includes('price')) {
        matchedField = 'commercialValueAed';
      } else if (norm.includes('progress') || norm.includes('%')) {
        matchedField = 'overallProgress';
      } else if (norm.includes('blocker') || norm.includes('waiting')) {
        matchedField = 'blockerCategory';
      } else if (norm.includes('action') || norm.includes('close')) {
        matchedField = 'nextActionToClose';
      } else if (norm.includes('status')) {
        matchedField = 'status';
      }
    }

    mappings[header] = matchedField;
  });

  return mappings;
}

/**
 * Intelligent User Identity Resolver
 * Resolves user strings (names, emails, member codes, IDs) against authorized users
 */
export function resolveUserIdentity(
  input: string | undefined | null,
  allUsers: User[],
  currentUser?: User
): { user: User | null; role: string } {
  if (!input || typeof input !== 'string') {
    return { user: currentUser || null, role: 'Project Engineer' };
  }

  const raw = input.trim();
  const lower = raw.toLowerCase();
  const lowerClean = lower.replace(/[^a-z0-9]/g, '');

  // 1. Direct ID match
  const byId = allUsers.find((u) => u.id.toLowerCase() === lower);
  if (byId) return { user: byId, role: byId.role === 'PROJECT_MANAGER' ? 'Project Manager' : 'Project Engineer' };

  // 2. Direct Email match
  const byEmail = allUsers.find((u) => u.email.toLowerCase() === lower || u.email.toLowerCase().includes(lower));
  if (byEmail) return { user: byEmail, role: byEmail.role === 'PROJECT_MANAGER' ? 'Project Manager' : 'Project Engineer' };

  // 3. Member Code match (e.g. Yahia98, Nasr01, Munwe03, Syed02, Vaisakh04)
  const byCode = allUsers.find((u) => u.memberCode && u.memberCode.toLowerCase() === lower);
  if (byCode) return { user: byCode, role: byCode.role === 'PROJECT_MANAGER' ? 'Project Manager' : 'Project Engineer' };

  // 4. Name match (First name, Last name, or Full name)
  const byName = allUsers.find((u) => {
    const uLower = u.name.toLowerCase();
    const parts = uLower.split(/\s+/);
    return (
      uLower === lower ||
      parts.some((p) => p.length >= 3 && lower.includes(p)) ||
      lower.split(/\s+/).some((p) => p.length >= 3 && uLower.includes(p))
    );
  });
  if (byName) return { user: byName, role: byName.role === 'PROJECT_MANAGER' ? 'Project Manager' : 'Project Engineer' };

  // 5. Special aliases dictionary for Daikin MEA Team
  if (lowerClean.includes('yahia') || lowerClean.includes('hamdieh') || lowerClean === 'user_yahia' || lowerClean === 'yahia98') {
    const yahia = allUsers.find((u) => u.email.includes('hamdieh') || u.name.toLowerCase().includes('yahia'));
    if (yahia) return { user: yahia, role: 'Project Engineer / System Owner' };
  }

  if (lowerClean.includes('nasr') || lowerClean.includes('ammari') || lowerClean === 'user_nasr' || lowerClean === 'nasr01') {
    const nasr = allUsers.find((u) => u.email.includes('ammari') || u.name.toLowerCase().includes('nasr'));
    if (nasr) return { user: nasr, role: 'Project Manager' };
  }

  if (lowerClean.includes('munawar') || lowerClean.includes('thayyil') || lowerClean === 'user_munawar' || lowerClean === 'munwe03') {
    const munawar = allUsers.find((u) => u.email.includes('thayyil') || u.name.toLowerCase().includes('munawar'));
    if (munawar) return { user: munawar, role: 'Senior Project Manager' };
  }

  if (lowerClean.includes('syed') || lowerClean.includes('nawed') || lowerClean === 'user_syed' || lowerClean === 'syed02') {
    const syed = allUsers.find((u) => u.email.includes('ali.s') || u.name.toLowerCase().includes('syed'));
    if (syed) return { user: syed, role: 'Project Engineer' };
  }

  if (lowerClean.includes('vaisakh') || lowerClean.includes('hariharan') || lowerClean === 'user_vaisakh' || lowerClean === 'vaisakh04') {
    const vaisakh = allUsers.find((u) => u.email.includes('hariharan') || u.name.toLowerCase().includes('vaisakh'));
    if (vaisakh) return { user: vaisakh, role: 'Project Engineer' };
  }

  return { user: null, role: 'In-Charge' };
}

/**
 * Cleans numerical currency values (AED)
 */
export function cleanCurrency(val: any): number {
  if (typeof val === 'number') return isNaN(val) ? 0 : Math.round(val * 100) / 100;
  if (!val) return 0;
  const str = String(val).replace(/,/g, '').replace(/AED/gi, '').replace(/Dhs/gi, '').trim();
  const parsed = parseFloat(str);
  return isNaN(parsed) ? 0 : Math.round(parsed * 100) / 100;
}

/**
 * Cleans percentage numbers (0 to 100)
 */
export function cleanPercentage(val: any): number {
  if (typeof val === 'number') {
    if (val <= 1.0 && val > 0) return Math.round(val * 100);
    return Math.min(100, Math.max(0, Math.round(val)));
  }
  if (!val) return 0;
  const str = String(val).replace(/%/g, '').trim();
  const parsed = parseFloat(str);
  if (isNaN(parsed)) return 0;
  if (parsed <= 1.0 && parsed > 0 && String(val).includes('.')) return Math.round(parsed * 100);
  return Math.min(100, Math.max(0, Math.round(parsed)));
}

/**
 * Normalizes Project Status
 */
export function normalizeProjectStatus(rawVal: any, progress: number): ProjectStatus {
  if (!rawVal) {
    if (progress >= 100) return 'COMPLETED';
    if (progress > 0) return 'ON_TRACK';
    return 'ON_TRACK';
  }
  const str = String(rawVal).toUpperCase().trim();
  if (str.includes('COMPLET') || str.includes('DONE') || str.includes('CLOSED')) return 'COMPLETED';
  if (str.includes('DELAY') || str.includes('CRITICAL') || str.includes('OVERDUE')) return 'DELAYED';
  if (str.includes('RISK') || str.includes('HOLD') || str.includes('ATTENTION') || str.includes('PENDING')) return 'ATTENTION_REQUIRED';
  return 'ON_TRACK';
}

/**
 * Normalizes Criticality (H, M, L)
 */
export function normalizeCriticality(val: any): 'H' | 'M' | 'L' | 'NOT_SET' {
  if (!val) return 'M';
  const str = String(val).toUpperCase().trim();
  if (str.startsWith('H') || str.includes('HIGH') || str.includes('CRITICAL')) return 'H';
  if (str.startsWith('L') || str.includes('LOW')) return 'L';
  return 'M';
}

/**
 * Calculates differences between existing project and new imported values
 */
export function computeProjectDiff(existing: Project, incoming: Partial<Project>): Record<string, { oldVal: any; newVal: any }> {
  const diffs: Record<string, { oldVal: any; newVal: any }> = {};

  const fieldsToCheck: (keyof Project)[] = [
    'projectName',
    'overallProgress',
    'status',
    'commercialValueAed',
    'remainingValueAed',
    'location',
    'quarter',
    'criticality',
    'inCharge',
    'inCharge2',
    'blockerCategory',
    'nextActionToClose',
    'subcontractor',
    'equipmentSummary',
    'plannedCompletionDate',
    'tasksRemarks',
    'issuesAtSite',
  ];

  fieldsToCheck.forEach((key) => {
    const oldV = existing[key];
    const newV = incoming[key];

    if (newV !== undefined && newV !== null && newV !== '' && String(newV) !== String(oldV)) {
      diffs[String(key)] = {
        oldVal: oldV ?? '—',
        newVal: newV,
      };
    }
  });

  return diffs;
}

/**
 * Processes matrix rows with column mappings, user resolution, and duplicate detection
 */
export function processImportMatrix(
  headers: string[],
  rows: (string | number | boolean | null)[][],
  mappings: Record<string, string>,
  existingProjects: Project[],
  allUsers: User[],
  currentUser: User,
  defaultAssignment: 'AUTO' | 'ME' | 'USER' | 'UNASSIGNED' = 'AUTO',
  designatedUserId?: string
): ParsedImportRow[] {
  const existingByNumberMap = new Map<string, Project>();
  const existingByIdMap = new Map<string, Project>();

  existingProjects.forEach((p) => {
    if (p.projectNumber) existingByNumberMap.set(p.projectNumber.toLowerCase().trim(), p);
    if (p.sorNumber) existingByNumberMap.set(p.sorNumber.toLowerCase().trim(), p);
    if (p.id) existingByIdMap.set(p.id.toLowerCase().trim(), p);
  });

  const seenInFileNumbers = new Set<string>();

  return rows.map((cells, rIdx) => {
    const rawCellsObj: Record<string, any> = {};
    const mappedProj: any = {};

    headers.forEach((h, hIdx) => {
      const cellVal = cells[hIdx] !== undefined ? cells[hIdx] : '';
      rawCellsObj[h] = cellVal;

      const fieldKey = mappings[h];
      if (fieldKey && fieldKey !== 'ignore') {
        mappedProj[fieldKey] = cellVal;
      }
    });

    // 1. Process Core Identifiers
    let pNumber = String(mappedProj.projectNumber || '').trim();
    if (!pNumber && mappedProj.sorNumber) pNumber = String(mappedProj.sorNumber).trim();
    if (!pNumber && mappedProj.id) pNumber = String(mappedProj.id).trim();

    let pName = String(mappedProj.projectName || '').trim();

    // 2. Process Financials
    const commVal = cleanCurrency(mappedProj.commercialValueAed);
    const progress = cleanPercentage(mappedProj.overallProgress);
    let remainingVal = cleanCurrency(mappedProj.remainingValueAed);
    if (!remainingVal && commVal > 0) {
      remainingVal = Math.round(commVal * (1 - progress / 100));
    }

    // 3. Process Status & Criticality
    const status = normalizeProjectStatus(mappedProj.status, progress);
    const criticality = normalizeCriticality(mappedProj.criticality);

    // 4. Resolve User Ownership
    let resolvedOwner: User | null = null;
    let ownerName = String(mappedProj.ownerName || mappedProj.inCharge || '').trim();
    let ownerEmail = String(mappedProj.ownerEmail || '').trim();
    let ownerUserId = String(mappedProj.ownerUserId || '').trim();
    let memberCode = String(mappedProj.memberCode || '').trim();

    if (defaultAssignment === 'ME') {
      resolvedOwner = currentUser;
    } else if (defaultAssignment === 'USER' && designatedUserId) {
      resolvedOwner = allUsers.find((u) => u.id === designatedUserId) || null;
    } else if (defaultAssignment === 'AUTO') {
      const searchTarget = ownerUserId || ownerEmail || memberCode || ownerName;
      if (searchTarget) {
        const resolved = resolveUserIdentity(searchTarget, allUsers, currentUser);
        resolvedOwner = resolved.user;
      }
      if (!resolvedOwner && currentUser) {
        resolvedOwner = currentUser;
      }
    }

    const members: ProjectMember[] = [];
    if (resolvedOwner) {
      members.push({
        userId: resolvedOwner.id,
        userName: resolvedOwner.name,
        userEmail: resolvedOwner.email,
        permission: resolvedOwner.role === 'PROJECT_MANAGER' || resolvedOwner.role === 'ADMIN' || resolvedOwner.isSystemOwner ? 'admin' : 'edit',
        projectRole: resolvedOwner.role === 'PROJECT_MANAGER' ? 'Project Manager' : 'Project Engineer / In-Charge',
        assignmentSource: 'Excel Import',
        assignedAt: new Date().toISOString(),
      });
    }

    // Assemble Clean Project Object
    const finalProj: Partial<Project> = {
      projectNumber: pNumber || `PRJ-${Math.floor(100000 + Math.random() * 900000)}`,
      sorNumber: pNumber || `SOR-${Math.floor(100000 + Math.random() * 900000)}`,
      projectName: pName || `HVAC Project ${pNumber || 'New'}`,
      location: String(mappedProj.location || 'UAE Site').trim(),
      client: String(mappedProj.client || 'Client Representative').trim(),
      consultant: String(mappedProj.consultant || 'Consultant Engineer').trim(),
      quarter: String(mappedProj.quarter || 'Q3 FY26').trim(),
      criticality,
      status,
      overallProgress: progress,
      plannedProgress: progress,
      commercialValueAed: commVal || 250000,
      remainingValueAed: remainingVal,
      blockerCategory: String(mappedProj.blockerCategory || '—').trim(),
      nextActionToClose: String(mappedProj.nextActionToClose || '—').trim(),
      subcontractor: String(mappedProj.subcontractor || 'MEP Contractor').trim(),
      equipmentSummary: String(mappedProj.equipmentSummary || '').trim(),
      paymentTerms: String(mappedProj.paymentTerms || '').trim(),
      coatingPumps: String(mappedProj.coatingPumps || '').trim(),
      csm: String(mappedProj.csm || '').trim(),
      buyback: String(mappedProj.buyback || '').trim(),
      subcInvoicePending: String(mappedProj.subcInvoicePending || '').trim(),
      completionInvoices: String(mappedProj.completionInvoices || '').trim(),
      tasksRemarks: String(mappedProj.tasksRemarks || mappedProj.publicRemarks || '').trim(),
      issuesAtSite: String(mappedProj.issuesAtSite || '').trim(),
      variationsSummary: String(mappedProj.variationsSummary || '').trim(),
      inCharge: resolvedOwner ? resolvedOwner.name.split(' ')[0] : ownerName || 'Yahia',
      inCharge2: String(mappedProj.inCharge2 || '').trim() || undefined,
      ownerUserId: resolvedOwner?.id,
      ownerName: resolvedOwner?.name || ownerName,
      ownerEmail: resolvedOwner?.email || ownerEmail,
      memberCode: resolvedOwner?.memberCode || memberCode,
      projectManagerId: resolvedOwner?.role === 'PROJECT_MANAGER' ? resolvedOwner.id : currentUser.id,
      projectManagerName: resolvedOwner?.role === 'PROJECT_MANAGER' ? resolvedOwner.name : currentUser.name,
      projectEngineerIds: resolvedOwner ? [resolvedOwner.id] : [currentUser.id],
      projectEngineerNames: resolvedOwner ? [resolvedOwner.name] : [currentUser.name],
      members,
    };

    // 5. Validation & Duplicate Detection
    const numKey = (finalProj.projectNumber || '').toLowerCase().trim();
    let validationStatus: 'VALID' | 'WARNING' | 'ERROR' = 'VALID';
    let validationMessage = '';
    let duplicateType: 'NEW' | 'UPDATE_EXISTING' | 'DUPLICATE_IN_FILE' | 'INVALID' = 'NEW';
    let existingMatch: Project | undefined;
    let diffSummary: Record<string, { oldVal: any; newVal: any }> | undefined;

    if (!pNumber && !pName) {
      validationStatus = 'ERROR';
      validationMessage = 'Row is missing both Project Number / SOR and Project Name.';
      duplicateType = 'INVALID';
    } else if (!pNumber) {
      validationStatus = 'WARNING';
      validationMessage = 'Missing Project Number. An auto-generated number will be assigned.';
    }

    if (numKey) {
      if (seenInFileNumbers.has(numKey)) {
        duplicateType = 'DUPLICATE_IN_FILE';
        validationStatus = 'WARNING';
        validationMessage = `Duplicate project number "${finalProj.projectNumber}" found multiple times in imported file.`;
      } else {
        seenInFileNumbers.add(numKey);
      }

      existingMatch = existingByNumberMap.get(numKey) || (mappedProj.id ? existingByIdMap.get(mappedProj.id.toLowerCase().trim()) : undefined);

      if (existingMatch) {
        duplicateType = 'UPDATE_EXISTING';
        diffSummary = computeProjectDiff(existingMatch, finalProj);
        finalProj.id = existingMatch.id;
      }
    }

    if (!resolvedOwner) {
      if (validationStatus === 'VALID') {
        validationStatus = 'WARNING';
        validationMessage = `In-Charge "${ownerName || 'Unspecified'}" not recognized. Defaults to ${currentUser.name}.`;
      }
    }

    return {
      rowNumber: rIdx + 1,
      rawCells: rawCellsObj,
      mappedProject: finalProj,
      resolvedOwner: resolvedOwner || undefined,
      resolvedMembers: members,
      validationStatus,
      validationMessage,
      duplicateType,
      existingProjectMatch: existingMatch,
      diffSummary,
      isIncluded: validationStatus !== 'ERROR',
    };
  });
}

/**
 * Parses an Excel File (.xlsx, .xls) using SheetJS in browser
 */
export async function parseExcelFile(file: File): Promise<{
  sheets: ParsedWorksheet[];
  activeSheetName: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const buffer = e.target?.result as ArrayBuffer;
        const workbook = XLSX.read(buffer, { type: 'array', cellDates: true, raw: false });

        if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
          throw new Error('Excel workbook contains no readable sheets.');
        }

        const sheets: ParsedWorksheet[] = [];

        workbook.SheetNames.forEach((sheetName) => {
          const ws = workbook.Sheets[sheetName];
          if (!ws) return;

          const jsonRows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) as (string | number | boolean | null)[][];
          if (!jsonRows || jsonRows.length === 0) return;

          // Find first non-empty row as header
          let headerRowIdx = 0;
          while (headerRowIdx < jsonRows.length && (!jsonRows[headerRowIdx] || jsonRows[headerRowIdx].every((c) => !c))) {
            headerRowIdx++;
          }

          if (headerRowIdx >= jsonRows.length) return;

          const rawHeaders = jsonRows[headerRowIdx].map((c, i) => (c ? String(c).trim() : `Column_${i + 1}`));
          const dataMatrix = jsonRows.slice(headerRowIdx + 1).filter((r) => r && r.some((c) => c !== '' && c !== null && c !== undefined));

          const autoMappings = autoDetectColumnMappings(rawHeaders);

          sheets.push({
            sheetName,
            rowCount: dataMatrix.length,
            headers: rawHeaders,
            dataMatrix,
            autoMappings,
          });
        });

        if (sheets.length === 0) {
          throw new Error('No project rows could be extracted from this Excel file.');
        }

        resolve({
          sheets,
          activeSheetName: sheets[0].sheetName,
        });
      } catch (err: any) {
        reject(new Error(`Failed to parse Excel file: ${err.message}`));
      }
    };

    reader.onerror = () => reject(new Error('File reading error occurred.'));
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Parses a CSV File using PapaParse
 */
export async function parseCsvFile(file: File): Promise<{
  sheets: ParsedWorksheet[];
  activeSheetName: string;
}> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: false,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const matrix = results.data as string[][];
          if (!matrix || matrix.length === 0) {
            throw new Error('CSV file is empty.');
          }

          const rawHeaders = matrix[0].map((c, i) => (c ? String(c).trim() : `Column_${i + 1}`));
          const dataMatrix = matrix.slice(1).filter((r) => r.some((c) => c && c.trim() !== ''));

          const autoMappings = autoDetectColumnMappings(rawHeaders);

          const sheet: ParsedWorksheet = {
            sheetName: file.name.replace(/\.csv$/i, '') || 'CSV Import',
            rowCount: dataMatrix.length,
            headers: rawHeaders,
            dataMatrix,
            autoMappings,
          };

          resolve({
            sheets: [sheet],
            activeSheetName: sheet.sheetName,
          });
        } catch (err: any) {
          reject(err);
        }
      },
      error: (err) => reject(new Error(`CSV parse error: ${err.message}`)),
    });
  });
}

/**
 * Parses pasted text (tab-separated Excel rows or CSV)
 */
export function parsePastedExcelText(text: string, hasHeaders: boolean = true): {
  sheets: ParsedWorksheet[];
  activeSheetName: string;
} {
  const clean = text.trim();
  if (!clean) throw new Error('Pasted text is empty.');

  const parsed = Papa.parse(clean, {
    delimiter: '', // auto-detect tab, comma, semicolon, pipe
    skipEmptyLines: 'greedy',
  });

  const matrix = parsed.data as string[][];
  if (!matrix || matrix.length === 0) {
    throw new Error('Unable to extract tabular rows from pasted text.');
  }

  let rawHeaders: string[] = [];
  let dataMatrix: string[][] = [];

  if (hasHeaders) {
    rawHeaders = matrix[0].map((c, i) => (c ? String(c).trim() : `Column_${i + 1}`));
    dataMatrix = matrix.slice(1);
  } else {
    rawHeaders = matrix[0].map((_, i) => `Column_${i + 1}`);
    dataMatrix = matrix;
  }

  const autoMappings = autoDetectColumnMappings(rawHeaders);

  const sheet: ParsedWorksheet = {
    sheetName: 'Pasted Clipboard Data',
    rowCount: dataMatrix.length,
    headers: rawHeaders,
    dataMatrix,
    autoMappings,
  };

  return {
    sheets: [sheet],
    activeSheetName: sheet.sheetName,
  };
}

/**
 * Generates and triggers download of an official Daikin Project Excel Template
 */
export function downloadSampleExcelTemplate() {
  const sampleHeaders = [
    'SOR #',
    'Project Name',
    'Quarter',
    'Location',
    'Client',
    'Criticality',
    'Progress %',
    'Status',
    'In-Charge',
    'Owner Email',
    'Member Code',
    'Project Value (AED excl. VAT)',
    'Equipment',
    'Subcontractor',
    'Payment Terms',
    'Blocker / Waiting For',
    'Next Action to Close It',
    'Target Completion Date',
  ];

  const sampleRows = [
    [
      '5S49454',
      'Abu Dhabi Media Zone Authority Chillers',
      'Q3 FY26',
      'Abu Dhabi',
      'twofour54 Media Zone',
      'H',
      '75%',
      'ON_TRACK',
      'Yahia Hamdieh',
      'hamdieh.y@daikinmea.com',
      'Yahia98',
      '840000',
      '2x Daikin Water-Cooled Chillers (EWWD-VZ)',
      'BK Gulf MEP',
      '30% Advance, 60% Delivery, 10% TOC',
      'Consultant MIR sign-off for BMS integration',
      'Conduct final joint witnessed load test with consultant',
      '2026-09-30',
    ],
    [
      '5S50912',
      'Fujairah Mall Chiller Plant Upgrade',
      'Q3 FY26',
      'Fujairah',
      'Fujairah Real Estate',
      'M',
      '45%',
      'ATTENTION_REQUIRED',
      'Munawar Ali Thayyil',
      'thayyil.m@daikinmea.com',
      'Munwe03',
      '450000',
      '3x Daikin Air-Cooled Screw Chillers (EWAD-TZ)',
      'Al Shirawi MEP',
      '20% Advance, 70% Progress, 10% Handover',
      'Subcontractor pending primary electrical cable termination',
      'Issue escalation notice to MEP contractor for cable pull',
      '2026-10-15',
    ],
    [
      '5S51104',
      'Al Ain Hospital FAHU Replacement',
      'Q4 FY26',
      'Al Ain',
      'SEHA Abu Dhabi Health Services',
      'H',
      '60%',
      'ON_TRACK',
      'Syed Nawed Ali',
      'ali.s@daikinmea.com',
      'Syed02',
      '320000',
      '4x Hygienic FAHU with Heat Recovery',
      'Thermo LLC',
      'Progress milestone invoices',
      'Consultant approval on acoustic attenuators',
      'Submit revised acoustic calculation sheet',
      '2026-11-20',
    ],
    [
      '5S51220',
      'Dubai Marina Residential VRV Refit',
      'Q3 FY26',
      'Dubai',
      'Emaar Properties',
      'L',
      '90%',
      'COMPLETED',
      'Vaisakh Hariharan',
      'hariharan.v@daikinmea.com',
      'Vaisakh04',
      '180000',
      '12x Daikin VRV IV+ Heat Recovery Units',
      'Trans Gulf Electromechanical',
      'Final 10% TOC invoice pending',
      'Client formal Handover Certificate signature',
      'Collect signed completion report and release warranty certificate',
      '2026-08-01',
    ],
  ];

  const wb = XLSX.utils.book_new();
  const wsData = [sampleHeaders, ...sampleRows];
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Set column widths
  ws['!cols'] = [
    { wch: 12 }, // SOR
    { wch: 38 }, // Project Name
    { wch: 10 }, // Quarter
    { wch: 14 }, // Location
    { wch: 28 }, // Client
    { wch: 12 }, // Criticality
    { wch: 12 }, // Progress
    { wch: 18 }, // Status
    { wch: 20 }, // In-Charge
    { wch: 26 }, // Email
    { wch: 14 }, // Member Code
    { wch: 26 }, // Value AED
    { wch: 36 }, // Equipment
    { wch: 24 }, // Subcontractor
    { wch: 28 }, // Payment Terms
    { wch: 36 }, // Blocker
    { wch: 40 }, // Next Action
    { wch: 16 }, // Target Date
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Daikin Projects Template');
  XLSX.writeFile(wb, 'Daikin_Project_Import_Template.xlsx');
}
