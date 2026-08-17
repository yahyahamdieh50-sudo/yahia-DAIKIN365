import { Project, DataQualityIssue, User } from '../types';

/**
 * Validates project portfolio data against strict Daikin ERP and Excel import data quality rules.
 */
export function checkProjectDataQuality(projects: Project[], allUsers: User[] = []): DataQualityIssue[] {
  const issues: DataQualityIssue[] = [];
  const sorMap = new Map<string, string[]>(); // SOR -> [projectNumbers]

  const knownEngineers = new Set(
    allUsers.map((u) => u.name.toLowerCase()).concat(
      allUsers.map((u) => u.memberCode?.toLowerCase() || '')
    ).concat(['yahia', 'nasr', 'syed', 'munawar', 'vaisakh', 'munwe', 'ali', 'thayyil', 'hariharan'])
  );

  projects.forEach((proj) => {
    // 1. Missing Owner / In Charge
    if (!proj.inCharge && !proj.ownerName && !proj.projectManagerName && (!proj.projectEngineerNames || proj.projectEngineerNames.length === 0)) {
      issues.push({
        id: `dqi-owner-${proj.id}`,
        projectId: proj.id,
        projectNumber: proj.projectNumber || 'UNASSIGNED',
        projectName: proj.projectName || 'Untitled Project',
        field: 'inCharge',
        issueType: 'MISSING_OWNER',
        severity: 'ERROR',
        description: 'No engineer, owner or project manager assigned.',
        currentValue: 'Empty',
        suggestedFix: 'Assign primary Project Engineer (e.g. Yahia, Syed, Munawar, Vaisakh).',
      });
    }

    // 2. Duplicate SOR Number
    if (proj.sorNumber && proj.sorNumber.trim() !== '') {
      const cleanSor = proj.sorNumber.trim().toUpperCase();
      if (!sorMap.has(cleanSor)) {
        sorMap.set(cleanSor, []);
      }
      sorMap.get(cleanSor)!.push(proj.projectNumber || proj.projectName);
    }

    // 3. Invalid Progress (< 0 or > 100)
    if (typeof proj.overallProgress !== 'number' || proj.overallProgress < 0 || proj.overallProgress > 100) {
      issues.push({
        id: `dqi-prog-${proj.id}`,
        projectId: proj.id,
        projectNumber: proj.projectNumber || 'UNASSIGNED',
        projectName: proj.projectName,
        field: 'overallProgress',
        issueType: 'INVALID_PROGRESS',
        severity: 'ERROR',
        description: `Overall progress value (${proj.overallProgress}) is outside valid 0% - 100% range.`,
        currentValue: proj.overallProgress,
        suggestedFix: 'Clamp progress to 0% - 100% or compute from phase milestones.',
      });
    }

    // 4. Missing Project Value
    if (!proj.commercialValueAed || proj.commercialValueAed <= 0) {
      issues.push({
        id: `dqi-val-${proj.id}`,
        projectId: proj.id,
        projectNumber: proj.projectNumber || 'UNASSIGNED',
        projectName: proj.projectName,
        field: 'commercialValueAed',
        issueType: 'MISSING_VALUE',
        severity: 'WARNING',
        description: 'Project contract commercial value is missing or AED 0.',
        currentValue: proj.commercialValueAed || 0,
        suggestedFix: 'Enter valid contract or PO value in AED.',
      });
    }

    // 5. Inconsistent Status
    if (proj.status === 'COMPLETED' && proj.overallProgress < 100) {
      issues.push({
        id: `dqi-status-comp-${proj.id}`,
        projectId: proj.id,
        projectNumber: proj.projectNumber || 'UNASSIGNED',
        projectName: proj.projectName,
        field: 'status',
        issueType: 'INCONSISTENT_STATUS',
        severity: 'ERROR',
        description: `Project is marked COMPLETED but overall progress is only ${proj.overallProgress}%.`,
        currentValue: `${proj.status} (${proj.overallProgress}%)`,
        suggestedFix: 'Set progress to 100% or change status to IN_PROGRESS / AT_RISK.',
      });
    } else if (proj.overallProgress === 100 && proj.status !== 'COMPLETED') {
      issues.push({
        id: `dqi-status-100-${proj.id}`,
        projectId: proj.id,
        projectNumber: proj.projectNumber || 'UNASSIGNED',
        projectName: proj.projectName,
        field: 'status',
        issueType: 'INCONSISTENT_STATUS',
        severity: 'WARNING',
        description: 'Progress is 100% but status is not marked COMPLETED.',
        currentValue: `${proj.status} (100%)`,
        suggestedFix: 'Update status to COMPLETED and issue Taking-Over Certificate (TOC).',
      });
    }

    // 6. Unknown Engineer Name
    if (proj.inCharge && proj.inCharge.trim() !== '') {
      const engineerName = proj.inCharge.trim().toLowerCase();
      const isRecognized = Array.from(knownEngineers).some((k) => engineerName.includes(k) || k.includes(engineerName));
      if (!isRecognized) {
        issues.push({
          id: `dqi-eng-${proj.id}`,
          projectId: proj.id,
          projectNumber: proj.projectNumber || 'UNASSIGNED',
          projectName: proj.projectName,
          field: 'inCharge',
          issueType: 'UNKNOWN_ENGINEER',
          severity: 'WARNING',
          description: `Assigned In-Charge "${proj.inCharge}" does not match any registered Daikin engineer account.`,
          currentValue: proj.inCharge,
          suggestedFix: 'Select an official Daikin engineer (Yahia, Nasr, Syed, Munawar, Vaisakh).',
        });
      }
    }

    // 7. Impossible Dates
    const startDate = proj.startDate ? new Date(proj.startDate) : null;
    const targetEndDate = proj.targetEndDate ? new Date(proj.targetEndDate) : (proj.plannedCompletionDate ? new Date(proj.plannedCompletionDate) : null);

    if (startDate && targetEndDate && startDate > targetEndDate) {
      issues.push({
        id: `dqi-dates-${proj.id}`,
        projectId: proj.id,
        projectNumber: proj.projectNumber || 'UNASSIGNED',
        projectName: proj.projectName,
        field: 'targetEndDate',
        issueType: 'IMPOSSIBLE_DATES',
        severity: 'ERROR',
        description: `Start date (${proj.startDate}) is after target completion date (${proj.targetEndDate || proj.plannedCompletionDate}).`,
        currentValue: `${proj.startDate} > ${proj.targetEndDate || proj.plannedCompletionDate}`,
        suggestedFix: 'Adjust target completion date to be after start date.',
      });
    }

    // 8. Missing Next Action to Close (for in-progress/delayed projects)
    if (proj.status !== 'COMPLETED' && (!proj.nextActionToClose || proj.nextActionToClose.trim() === '')) {
      issues.push({
        id: `dqi-action-${proj.id}`,
        projectId: proj.id,
        projectNumber: proj.projectNumber || 'UNASSIGNED',
        projectName: proj.projectName,
        field: 'nextActionToClose',
        issueType: 'MISSING_NEXT_ACTION',
        severity: 'WARNING',
        description: 'No immediate next action to close defined for this active project.',
        currentValue: 'Empty',
        suggestedFix: 'Specify key next action (e.g. "Obtain consultant WIR sign-off", "Deliver 2nd chiller").',
      });
    }
  });

  // Flag duplicate SOR numbers across projects
  sorMap.forEach((matchedProjects, sor) => {
    if (matchedProjects.length > 1) {
      matchedProjects.forEach((projNum) => {
        const found = projects.find((p) => p.projectNumber === projNum || p.projectName === projNum);
        if (found) {
          issues.push({
            id: `dqi-sor-dup-${found.id}`,
            projectId: found.id,
            projectNumber: found.projectNumber || 'UNASSIGNED',
            projectName: found.projectName,
            field: 'sorNumber',
            issueType: 'DUPLICATE_SOR',
            severity: 'ERROR',
            description: `SOR Number "${sor}" is duplicated across ${matchedProjects.length} projects (${matchedProjects.join(', ')}).`,
            currentValue: sor,
            suggestedFix: 'Verify Daikin SAP sales order reference and correct duplicate entry.',
          });
        }
      });
    }
  });

  return issues;
}
