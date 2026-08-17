import { Project, PhaseProgress, ProjectStatus } from '../types';

/**
 * Universal Project Normalization Adapter
 * Ensures that any raw project from Database, API, Excel import, or local state
 * is transformed into a strictly typed, fully defined Project object with guaranteed arrays,
 * preventing any `undefined.map()` or `undefined.filter()` runtime errors.
 */
export function normalizeProject(raw: any): Project {
  if (!raw || typeof raw !== 'object') {
    const now = new Date().toISOString();
    return {
      id: `proj-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      projectNumber: 'PRJ-NEW',
      projectName: 'Untitled Project',
      client: 'Daikin Client',
      location: 'Dubai, UAE',
      projectManagerId: 'usr-pm-1',
      projectManagerName: 'Nasr Ammari',
      projectEngineerIds: [],
      projectEngineerNames: [],
      status: 'ON_TRACK',
      overallProgress: 0,
      plannedProgress: 0,
      healthScore: 100,
      phaseProgress: {
        engineering: 0,
        materialSubmittal: 0,
        procurement: 0,
        delivery: 0,
        installation: 0,
        electricalWorks: 0,
        mechanicalWorks: 0,
        controlsBms: 0,
        testingCommissioning: 0,
        documentation: 0,
        handover: 0,
      },
      milestones: [],
      equipment: [],
      commissioning: [],
      delays: [],
      clientActions: [],
      documents: [],
      submissionDocuments: [],
      photos: [],
      updates: [],
      snags: [],
      permits: [],
      manpower: [],
      variations: [],
      calculations: [],
      equipmentComparisons: [],
      stageGates: [],
      technicalReadings: [],
      members: [],
      createdAt: now,
      updatedAt: now,
    };
  }

  const now = new Date().toISOString();

  // Safely clamp progress values
  const rawOverall = Number(raw.overallProgress ?? raw.progress_percent ?? raw.progress ?? 0);
  const overallProgress = isNaN(rawOverall) ? 0 : Math.max(0, Math.min(100, Math.round(rawOverall)));
  
  const rawPlanned = Number(raw.plannedProgress ?? raw.planned_progress ?? overallProgress);
  const plannedProgress = isNaN(rawPlanned) ? overallProgress : Math.max(0, Math.min(100, Math.round(rawPlanned)));

  // Safely normalize phase progress
  const defaultPhaseProgress: PhaseProgress = {
    engineering: 0,
    materialSubmittal: 0,
    procurement: 0,
    delivery: 0,
    installation: 0,
    electricalWorks: 0,
    mechanicalWorks: 0,
    controlsBms: 0,
    testingCommissioning: 0,
    documentation: 0,
    handover: 0,
  };

  const phaseProgress: PhaseProgress = {
    ...defaultPhaseProgress,
    ...(typeof raw.phaseProgress === 'object' && raw.phaseProgress !== null ? raw.phaseProgress : {}),
  };

  // Ensure arrays are never null/undefined
  const milestones = Array.isArray(raw.milestones) ? raw.milestones : [];
  const equipment = Array.isArray(raw.equipment) ? raw.equipment : [];
  const commissioning = Array.isArray(raw.commissioning) ? raw.commissioning : [];
  const delays = Array.isArray(raw.delays) ? raw.delays : [];
  const clientActions = Array.isArray(raw.clientActions) ? raw.clientActions : [];
  const documents = Array.isArray(raw.documents) ? raw.documents : [];
  const submissionDocuments = Array.isArray(raw.submissionDocuments) ? raw.submissionDocuments : [];
  const photos = Array.isArray(raw.photos) ? raw.photos : [];
  const updates = Array.isArray(raw.updates) ? raw.updates : [];
  const snags = Array.isArray(raw.snags) ? raw.snags : [];
  const permits = Array.isArray(raw.permits) ? raw.permits : [];
  const manpower = Array.isArray(raw.manpower) ? raw.manpower : [];
  const variations = Array.isArray(raw.variations) ? raw.variations : [];
  const raidItems = Array.isArray(raw.raidItems) ? raw.raidItems : [];
  const rfis = Array.isArray(raw.rfis) ? raw.rfis : [];
  const shutdownPermits = Array.isArray(raw.shutdownPermits) ? raw.shutdownPermits : [];
  const decisionLog = Array.isArray(raw.decisionLog) ? raw.decisionLog : [];
  const meetings = Array.isArray(raw.meetings) ? raw.meetings : [];
  const calculations = Array.isArray(raw.calculations) ? raw.calculations : [];
  const equipmentComparisons = Array.isArray(raw.equipmentComparisons) ? raw.equipmentComparisons : [];
  const stageGates = Array.isArray(raw.stageGates) ? raw.stageGates : [];
  const technicalReadings = Array.isArray(raw.technicalReadings) ? raw.technicalReadings : [];
  const members = Array.isArray(raw.members) ? raw.members : [];

  const projectEngineerIds = Array.isArray(raw.projectEngineerIds) ? raw.projectEngineerIds : [];
  const projectEngineerNames = Array.isArray(raw.projectEngineerNames) ? raw.projectEngineerNames : [];

  // Calculate baseline and forecast variance
  const baselineFinish = raw.baselineFinishDate || raw.targetEndDate || raw.plannedCompletionDate || '2026-08-20';
  const forecastFinish = raw.currentForecastFinishDate || raw.forecastCompletionDate || raw.targetEndDate || '2026-09-02';
  let varianceDays = typeof raw.scheduleVarianceDays === 'number' ? raw.scheduleVarianceDays : 0;
  if (baselineFinish && forecastFinish) {
    const diffMs = new Date(forecastFinish).getTime() - new Date(baselineFinish).getTime();
    varianceDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  }

  // Determine valid ProjectStatus
  const validStatuses: ProjectStatus[] = ['ON_TRACK', 'ATTENTION_REQUIRED', 'AT_RISK', 'DELAYED', 'COMPLETED', 'IN_PROGRESS'];
  let status: ProjectStatus = raw.status || 'ON_TRACK';
  if (!validStatuses.includes(status)) {
    if (status === ('ON TRACK' as any)) status = 'ON_TRACK';
    else if (status === ('ATTENTION REQUIRED' as any)) status = 'ATTENTION_REQUIRED';
    else if (status === ('AT RISK' as any)) status = 'AT_RISK';
    else status = 'ON_TRACK';
  }

  return {
    id: String(raw.id || raw.project_id || `proj-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`),
    projectNumber: String(raw.projectNumber || raw.project_number || 'PRJ-UNASSIGNED'),
    projectName: String(raw.projectName || raw.project_name || 'Untitled Project'),
    client: String(raw.client || 'Daikin Client'),
    consultant: raw.consultant ? String(raw.consultant) : undefined,
    mainContractor: raw.mainContractor || raw.subcontractor ? String(raw.mainContractor || raw.subcontractor) : undefined,
    fmCompany: raw.fmCompany ? String(raw.fmCompany) : undefined,
    location: String(raw.location || 'UAE'),
    
    projectManagerId: String(raw.projectManagerId || raw.pm_id || 'usr-pm-1'),
    projectManagerName: String(raw.projectManagerName || raw.project_manager || 'Nasr Ammari'),
    projectEngineerIds,
    projectEngineerNames,

    plannedStartDate: raw.plannedStartDate || raw.planned_start,
    startDate: raw.startDate || raw.start_date,
    actualStartDate: raw.actualStartDate,
    plannedCompletionDate: raw.plannedCompletionDate || raw.planned_completion,
    targetEndDate: raw.targetEndDate || raw.target_end_date,
    forecastCompletionDate: raw.forecastCompletionDate || raw.forecast_completion,
    actualCompletionDate: raw.actualCompletionDate,

    // Baseline vs Forecast
    baselineStartDate: raw.baselineStartDate || raw.startDate || raw.plannedStartDate || '2026-01-15',
    baselineFinishDate: baselineFinish,
    currentForecastStartDate: raw.currentForecastStartDate || raw.startDate || '2026-01-15',
    currentForecastFinishDate: forecastFinish,
    scheduleVarianceDays: varianceDays,
    criticalPathActivity: raw.criticalPathActivity || 'Chilled Water Flushing & BMS Integration',

    status,
    healthScore: typeof raw.healthScore === 'number' ? Math.max(0, Math.min(100, Math.round(raw.healthScore))) : 100,
    phaseProgress,
    overallProgress,
    plannedProgress,

    milestones,
    equipment,
    commissioning,
    delays,
    clientActions,
    documents,
    submissionDocuments,
    photos,
    updates,
    snags,
    permits,
    manpower,
    variations,
    raidItems,
    rfis,
    shutdownPermits,
    decisionLog,
    meetings,
    calculations,
    equipmentComparisons,
    stageGates,
    technicalReadings,
    healthDetails: raw.healthDetails,
    templateType: raw.templateType,

    qrConfig: raw.qrConfig && raw.qrConfig.qrCodeId
      ? raw.qrConfig
      : {
          qrCodeId: `QR-${(raw.projectNumber || raw.id || 'PROJ').toUpperCase().replace(/[^A-Z0-9]/g, '')}-${(raw.id || '01').slice(-4)}`,
          isActive: true,
          createdAt: raw.createdAt || new Date().toISOString(),
          generatedBy: raw.ownerName || 'Daikin System',
          publicAccessUrl: `/qr/QR-${(raw.projectNumber || raw.id || 'PROJ').toUpperCase().replace(/[^A-Z0-9]/g, '')}-${(raw.id || '01').slice(-4)}`,
        },
    publicRemarks: raw.publicRemarks,
    scopeSummary: raw.scopeSummary,
    internalNotes: raw.internalNotes,
    commercialValueAed: typeof raw.commercialValueAed === 'number' ? raw.commercialValueAed : (typeof raw.project_value === 'number' ? raw.project_value : (raw.commercialValueAed ? Number(raw.commercialValueAed) : undefined)),

    sorNumber: raw.sorNumber || raw.sor_number,
    criticality: raw.criticality || 'M',
    blockerCategory: raw.blockerCategory || raw.blocker,
    nextActionToClose: raw.nextActionToClose || raw.next_action,
    quarter: raw.quarter,
    inCharge: raw.inCharge || raw.primary_in_charge,
    inCharge2: raw.inCharge2,
    remainingValueAed: typeof raw.remainingValueAed === 'number' ? raw.remainingValueAed : undefined,
    whyPendingDetails: raw.whyPendingDetails,

    ownerUserId: raw.ownerUserId || raw.primary_user_id,
    ownerName: raw.ownerName,
    ownerEmail: raw.ownerEmail,
    memberCode: raw.memberCode,
    subcontractor: raw.subcontractor,
    equipmentSummary: raw.equipmentSummary,
    paymentTerms: raw.paymentTerms,
    coatingPumps: raw.coatingPumps,
    csm: raw.csm,
    buyback: raw.buyback,
    subcInvoicePending: raw.subcInvoicePending,
    completionInvoices: raw.completionInvoices,
    tasksRemarks: raw.tasksRemarks,
    issuesAtSite: raw.issuesAtSite,
    variationsSummary: raw.variationsSummary,
    phases: Array.isArray(raw.phases) ? raw.phases : [],
    customFields: typeof raw.customFields === 'object' && raw.customFields !== null ? raw.customFields : {},
    members,

    createdAt: raw.createdAt || now,
    updatedAt: raw.updatedAt || now,
  };
}

/**
 * Normalizes an array of raw projects safely.
 */
export function normalizeProjects(rawList: any): Project[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map(normalizeProject);
}
