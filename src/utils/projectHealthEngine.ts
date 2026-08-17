import { Project, ProjectHealthDetails, HealthBlocker, StageGate } from '../types';

/**
 * Calculates a complete health diagnostic profile for a given project.
 * Status: GREEN | AMBER | RED
 * Score: 0 to 100
 */
export function calculateProjectHealth(project: Project): ProjectHealthDetails {
  const blockers: HealthBlocker[] = [];
  const positiveFactors: string[] = [];
  let score = 100;

  const now = new Date();

  // 1. Progress Variance (Actual vs Planned)
  const actualProgress = project.overallProgress || 0;
  const plannedProgress = project.plannedProgress !== undefined ? project.plannedProgress : Math.min(100, Math.max(0, actualProgress + 5));
  const progressVariance = actualProgress - plannedProgress;

  if (progressVariance < -20) {
    score -= 25;
    blockers.push({
      id: 'crit-delay',
      category: 'SCHEDULE',
      severity: 'CRITICAL',
      title: `Severe Schedule Lag (${Math.abs(progressVariance).toFixed(0)}% behind planned)`,
      detail: `Actual progress is ${actualProgress}% against planned target of ${plannedProgress}%.`,
      remedialAction: 'Deploy additional subcontractor workforce or expedite pending approvals immediately.',
    });
  } else if (progressVariance < -10) {
    score -= 15;
    blockers.push({
      id: 'mod-delay',
      category: 'SCHEDULE',
      severity: 'HIGH',
      title: `Schedule Variance Lag (${Math.abs(progressVariance).toFixed(0)}% behind)`,
      detail: `Actual progress is ${actualProgress}% against planned target of ${plannedProgress}%.`,
      remedialAction: 'Review critical path activities and accelerate material submittals.',
    });
  } else {
    positiveFactors.push(`Progress is aligned with plan (${actualProgress}% actual vs ${plannedProgress}% planned).`);
  }

  // 2. Overdue Actions & Escalations
  const overdueActions = (project.clientActions || []).filter(
    (a) => a.status === 'OVERDUE' || (a.status === 'OPEN' && a.dueDate && new Date(a.dueDate) < now)
  );
  if (overdueActions.length > 0) {
    score -= overdueActions.length * 8;
    blockers.push({
      id: 'overdue-actions',
      category: 'APPROVAL',
      severity: overdueActions.length > 2 ? 'CRITICAL' : 'HIGH',
      title: `${overdueActions.length} Overdue Action(s)`,
      detail: overdueActions.map((a) => `${a.item} (${a.responsiblePerson})`).join(', '),
      remedialAction: 'Issue formal escalation notice or schedule coordination meeting with stakeholders.',
    });
  }

  // 3. Document Submittals & WIR / MIR Escalation Rules (3-day Amber, 7-day Red)
  const documents = project.documents || [];
  const submissionDocs = project.submissionDocuments || [];

  const pendingWIR = documents.filter(
    (d) => (d.category === 'WIR' || d.category === 'MIR') && (d.status === 'SUBMITTED' || d.status === 'PENDING')
  );

  let oldWIRCount = 0;
  let criticalWIRCount = 0;

  pendingWIR.forEach((doc) => {
    if (doc.submissionDate) {
      const daysSubmitted = Math.floor((now.getTime() - new Date(doc.submissionDate).getTime()) / (1000 * 60 * 60 * 24));
      if (daysSubmitted >= 7) {
        criticalWIRCount++;
      } else if (daysSubmitted >= 3) {
        oldWIRCount++;
      }
    }
  });

  // Evaluate Submission Register Documents (>14 days overdue without reply)
  let overdueSubCount = 0;
  submissionDocs.forEach((subDoc) => {
    if (!subDoc.latestReplyDate && subDoc.latestSubmissionDate) {
      const daysPending = Math.floor((now.getTime() - new Date(subDoc.latestSubmissionDate).getTime()) / (1000 * 60 * 60 * 24));
      if (daysPending > 14) {
        overdueSubCount++;
      }
    }
  });

  if (overdueSubCount > 0) {
    score -= Math.min(25, overdueSubCount * 5);
    blockers.push({
      id: 'subdoc-overdue',
      category: 'APPROVAL',
      severity: overdueSubCount > 2 ? 'CRITICAL' : 'HIGH',
      title: `${overdueSubCount} Submittal(s) Overdue (>14 Days Pending Consultant Review)`,
      detail: 'Material/WIR/MIR submittals in Document Control Register awaiting formal consultant reply.',
      remedialAction: 'Issue formal Notice of Consultant Delay (Clause 4.3) and expedite engineering approvals.',
      sourceDocOrTask: 'Submission & Document Control Register',
    });
  }

  if (criticalWIRCount > 0) {
    score -= 20;
    blockers.push({
      id: 'wir-critical',
      category: 'APPROVAL',
      severity: 'CRITICAL',
      title: `${criticalWIRCount} Inspection/Submittal(s) Pending > 7 Days (Escalated Red)`,
      detail: 'Consultant review time exceeds Daikin standard 7-day SLA threshold.',
      remedialAction: 'Follow up with Consultant Resident Engineer and Project Manager for urgent inspection sign-off.',
      sourceDocOrTask: 'WIR/MIR Register',
    });
  } else if (oldWIRCount > 0) {
    score -= 10;
    blockers.push({
      id: 'wir-warning',
      category: 'APPROVAL',
      severity: 'MEDIUM',
      title: `${oldWIRCount} Inspection/Submittal(s) Pending > 3 Days`,
      detail: 'Submittals awaiting consultant feedback beyond 3 business days.',
      remedialAction: 'Send polite reminder to consultant inspection team.',
    });
  }

  // 4. Commissioning Blockers & Prerequisites
  const commTasks = project.commissioning || [];
  let commBlockerCount = 0;

  commTasks.forEach((task) => {
    if (task.waterQualityCheck === 'FAILED') {
      commBlockerCount++;
      score -= 15;
      blockers.push({
        id: `wqr-fail-${task.id}`,
        category: 'COMMISSIONING',
        severity: 'CRITICAL',
        title: `Water Quality Check Failed on ${task.systemName}`,
        detail: 'Laboratory test failed required pH, iron, or turbidity limits. Chiller cannot be started without risk of tube fouling.',
        remedialAction: 'Perform system flush and chemical re-dosing. Obtain passed WQR before startup.',
        sourceDocOrTask: task.systemName,
      });
    }
    if (task.electricalPowerReady === 'FAILED') {
      commBlockerCount++;
      score -= 15;
      blockers.push({
        id: `pwr-fail-${task.id}`,
        category: 'COMMISSIONING',
        severity: 'CRITICAL',
        title: `Electrical Power Not Ready on ${task.systemName}`,
        detail: 'Main feeder or control power unavailable for testing & commissioning.',
        remedialAction: 'Coordinate with main contractor / client MEP team to energize isolator.',
        sourceDocOrTask: task.systemName,
      });
    }
    if (task.bmsControlsReady === 'FAILED') {
      commBlockerCount++;
      score -= 10;
      blockers.push({
        id: `bms-fail-${task.id}`,
        category: 'COMMISSIONING',
        severity: 'HIGH',
        title: `BMS Controls / DIII-Net Gateway Communication Incomplete`,
        detail: 'BACnet / Modbus gateway mapping pending.',
        remedialAction: 'Dispatch controls specialist to complete addressing.',
      });
    }
  });

  // 5. Open Critical Snags
  const snags = project.snags || [];
  const openHighSnags = snags.filter((s) => s.severity === 'HIGH' && s.status !== 'CLOSED');
  if (openHighSnags.length > 0) {
    score -= openHighSnags.length * 10;
    blockers.push({
      id: 'high-snags',
      category: 'SNAG',
      severity: openHighSnags.length > 2 ? 'CRITICAL' : 'HIGH',
      title: `${openHighSnags.length} Critical High-Severity Snag(s) Open`,
      detail: openHighSnags.map((s) => s.title).slice(0, 3).join('; '),
      remedialAction: 'Assign subcontractor rectification team with 48-hour closure target.',
    });
  }

  // 6. Missing Mandatory Handover Documents
  const hasMSRA = documents.some((d) => d.category === 'Method Statement' && d.status === 'APPROVED');
  const hasWQR = documents.some((d) => d.category === 'Water Quality Report' && d.status === 'APPROVED');
  let missingDocCount = 0;

  if (actualProgress > 70 && !hasMSRA) {
    missingDocCount++;
    score -= 10;
    blockers.push({
      id: 'missing-msra',
      category: 'DOCUMENT',
      severity: 'HIGH',
      title: 'Approved Method Statement & Risk Assessment (MSRA) Missing',
      detail: 'Site execution progressing without approved consultant MSRA.',
      remedialAction: 'Upload and obtain approved MSRA Rev.01 immediately.',
    });
  }

  if (actualProgress > 80 && !hasWQR && project.equipment?.some((e) => e.category === 'CHILLER' || e.category === 'PUMP')) {
    missingDocCount++;
    score -= 10;
    blockers.push({
      id: 'missing-wqr',
      category: 'DOCUMENT',
      severity: 'CRITICAL',
      title: 'Approved Water Quality Report (WQR) Missing for Commissioning',
      detail: 'Chilled water system chemical test report required for warranty validation.',
      remedialAction: 'Engage water treatment specialist for sample testing and certificate.',
    });
  }

  // 7. Last Updated Staleness (> 5 days)
  if (project.updatedAt) {
    const daysSinceUpdate = Math.floor((now.getTime() - new Date(project.updatedAt).getTime()) / (1000 * 60 * 60 * 24));
    if (daysSinceUpdate >= 5 && project.status !== 'COMPLETED') {
      score -= 8;
      blockers.push({
        id: 'stale-update',
        category: 'DATA',
        severity: 'MEDIUM',
        title: `Project Not Updated in ${daysSinceUpdate} Days`,
        detail: 'Site progress and daily logs are older than 5 calendar days.',
        remedialAction: 'Record latest site activity remarks and percentage progress.',
      });
    }
  }

  // Calculate Handover Readiness Score
  let handoverPoints = 0;
  if (actualProgress >= 95) handoverPoints += 30;
  else if (actualProgress >= 80) handoverPoints += 20;
  if (snags.length > 0 && snags.every((s) => s.status === 'CLOSED')) handoverPoints += 25;
  if (documents.some((d) => d.category === 'O&M Manual' && (d.status === 'APPROVED' || d.status === 'SUBMITTED'))) handoverPoints += 20;
  if (documents.some((d) => d.category === 'As-Built Drawing' && (d.status === 'APPROVED' || d.status === 'SUBMITTED'))) handoverPoints += 15;
  if (documents.some((d) => d.category === 'Warranty')) handoverPoints += 10;
  const handoverReadinessPercent = Math.min(100, handoverPoints);

  // Normalize final score between 0 and 100
  const finalScore = Math.max(0, Math.min(100, score));

  // Determine Green / Amber / Red
  let status: 'GREEN' | 'AMBER' | 'RED' = 'GREEN';
  if (finalScore < 60 || blockers.some((b) => b.severity === 'CRITICAL')) {
    status = 'RED';
  } else if (finalScore < 85 || blockers.some((b) => b.severity === 'HIGH')) {
    status = 'AMBER';
  }

  let summary = '';
  if (status === 'GREEN') {
    summary = `Project is in healthy condition (${finalScore}/100) with all milestones and stage gate prerequisites on track.`;
  } else if (status === 'AMBER') {
    summary = `Project requires attention (${finalScore}/100) due to ${blockers.length} pending items or submittal delays.`;
  } else {
    summary = `Project is AT RISK (${finalScore}/100) with ${blockers.filter((b) => b.severity === 'CRITICAL').length} critical blockers affecting commissioning/handover.`;
  }

  return {
    status,
    score: finalScore,
    summary,
    progressVariance,
    overdueActionsCount: overdueActions.length,
    pendingWIRCount: pendingWIR.length,
    criticalSnagsCount: openHighSnags.length,
    missingMandatoryDocsCount: missingDocCount,
    commissioningBlockersCount: commBlockerCount,
    handoverReadinessPercent,
    blockers,
    positiveFactors,
  };
}

/**
 * Generates default Stage Gates with prerequisites for HVAC projects
 */
export function generateDefaultStageGates(project: Project): StageGate[] {
  const docs = project.documents || [];
  const comm = project.commissioning || [];
  const snags = project.snags || [];

  const hasApprovedMSRA = docs.some((d) => d.category === 'Method Statement' && d.status === 'APPROVED');
  const hasApprovedShopDwgs = docs.some((d) => d.category === 'Shop Drawing' && d.status === 'APPROVED');
  const hasApprovedMIR = docs.some((d) => d.category === 'MIR' && d.status === 'APPROVED');
  const hasPassedWQR = comm.some((c) => c.waterQualityCheck === 'PASSED') || docs.some((d) => d.category === 'Water Quality Report' && d.status === 'APPROVED');
  const hasPowerReady = comm.some((c) => c.electricalPowerReady === 'READY');
  const hasControlsReady = comm.some((c) => c.bmsControlsReady === 'READY');
  const allSnagsClosed = snags.length > 0 && snags.every((s) => s.status === 'CLOSED');

  return [
    {
      id: 'gate-1',
      name: 'Engineering',
      order: 1,
      status: project.overallProgress >= 10 ? 'PASSED' : 'IN_PROGRESS',
      prerequisites: [
        { id: 'p1', name: 'Site Survey & Heat Load Calculation', description: 'Thermal and piping sizing survey', satisfied: true, mandatory: true },
        { id: 'p2', name: 'Equipment Selection Approval', description: 'Daikin factory submittal approved', satisfied: true, mandatory: true },
      ],
      passedDate: '2026-08-01',
    },
    {
      id: 'gate-2',
      name: 'Approvals',
      order: 2,
      status: hasApprovedMSRA && hasApprovedShopDwgs ? 'PASSED' : 'IN_PROGRESS',
      prerequisites: [
        { id: 'p3', name: 'Approved MSRA (Method Statement & Risk Assessment)', description: 'Safety plan approved by consultant', satisfied: hasApprovedMSRA, mandatory: true, evidenceType: 'DOCUMENT' },
        { id: 'p4', name: 'Approved Shop Drawings', description: 'Piping and electrical schematic drawings approved', satisfied: hasApprovedShopDwgs, mandatory: true, evidenceType: 'DOCUMENT' },
      ],
    },
    {
      id: 'gate-3',
      name: 'Procurement',
      order: 3,
      status: project.overallProgress >= 30 ? 'PASSED' : 'IN_PROGRESS',
      prerequisites: [
        { id: 'p5', name: 'Factory Purchase Order Issued', description: 'Equipment PO acknowledged by factory', satisfied: true, mandatory: true },
        { id: 'p6', name: 'Shipping Tracking Confirmed', description: 'Bill of lading / ETD verified', satisfied: project.overallProgress >= 25, mandatory: true },
      ],
    },
    {
      id: 'gate-4',
      name: 'Delivery',
      order: 4,
      status: hasApprovedMIR ? 'PASSED' : (project.overallProgress >= 40 ? 'IN_PROGRESS' : 'PENDING'),
      prerequisites: [
        { id: 'p7', name: 'Site Crane / Rigging Permit (PTW)', description: 'Approved lifting plan', satisfied: true, mandatory: true },
        { id: 'p8', name: 'Material Inspection Report (MIR) Approved', description: 'Consultant physical inspection on site', satisfied: hasApprovedMIR, mandatory: true, evidenceType: 'DOCUMENT' },
      ],
    },
    {
      id: 'gate-5',
      name: 'Installation',
      order: 5,
      status: project.overallProgress >= 65 ? 'PASSED' : (project.overallProgress >= 40 ? 'IN_PROGRESS' : 'PENDING'),
      prerequisites: [
        { id: 'p9', name: 'Chilled Water Piping Connected & Pressure Tested (1.5x)', description: 'Hydrostatic pressure test witnessed', satisfied: project.overallProgress >= 60, mandatory: true },
        { id: 'p10', name: 'Electrical Power Cabling & Isolator Installed', description: 'Main feeder energized and verified', satisfied: hasPowerReady, mandatory: true },
      ],
    },
    {
      id: 'gate-6',
      name: 'T&C',
      order: 6,
      status: (hasPassedWQR && hasPowerReady && hasControlsReady) ? 'IN_PROGRESS' : 'BLOCKED',
      prerequisites: [
        { id: 'p11', name: 'Water Quality Report (WQR) Passed & Flushed', description: 'Mandatory chemical check before chiller startup', satisfied: hasPassedWQR, mandatory: true, evidenceType: 'READING' },
        { id: 'p12', name: 'Main Power & Phase Rotation Verified', description: 'Voltage & frequency stability', satisfied: hasPowerReady, mandatory: true, evidenceType: 'CHECKLIST' },
        { id: 'p13', name: 'Controls & BMS Communication Ready', description: 'Modbus / BACnet / DIII-Net loop communication', satisfied: hasControlsReady, mandatory: true, evidenceType: 'CHECKLIST' },
        { id: 'p14', name: 'Pre-Start HVAC Commissioning Checklist Completed', description: 'Factory pre-commissioning form filled', satisfied: project.overallProgress >= 75, mandatory: true, evidenceType: 'CHECKLIST' },
      ],
    },
    {
      id: 'gate-7',
      name: 'Snagging',
      order: 7,
      status: allSnagsClosed ? 'PASSED' : (project.overallProgress >= 85 ? 'IN_PROGRESS' : 'PENDING'),
      prerequisites: [
        { id: 'p15', name: 'Consultant Joint Inspection Completed', description: 'Walkthrough inspection recorded', satisfied: project.overallProgress >= 90, mandatory: true },
        { id: 'p16', name: 'All Critical & High Snags 100% Rectified', description: 'Photo evidence and sign-off on snags', satisfied: allSnagsClosed, mandatory: true, evidenceType: 'SIGN_OFF' },
      ],
    },
    {
      id: 'gate-8',
      name: 'Handover',
      order: 8,
      status: project.overallProgress >= 100 ? 'PASSED' : (project.overallProgress >= 90 ? 'IN_PROGRESS' : 'LOCKED'),
      prerequisites: [
        { id: 'p17', name: 'Operation & Maintenance (O&M) Manual Approved', description: 'Comprehensive O&M with spare parts list', satisfied: docs.some((d) => d.category === 'O&M Manual' && d.status === 'APPROVED'), mandatory: true },
        { id: 'p18', name: 'As-Built Drawings Approved', description: 'Redline & CAD/BIM as-built drawings', satisfied: docs.some((d) => d.category === 'As-Built Drawing' && d.status === 'APPROVED'), mandatory: true },
        { id: 'p19', name: 'Client Operator Training & Official JCR / TOC Signed', description: 'Taking-Over Certificate signed by client', satisfied: project.overallProgress >= 100, mandatory: true, evidenceType: 'SIGN_OFF' },
      ],
    },
  ];
}
