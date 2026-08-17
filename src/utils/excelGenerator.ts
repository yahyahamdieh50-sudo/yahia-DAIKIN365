import ExcelJS from 'exceljs';
import { Project } from '../types';

/**
 * Generates a multi-sheet, beautifully styled, fully editable Excel workbook for a project.
 */
export async function generateProjectExcelReport(project: Project): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Daikin Y-PACE System';
  workbook.lastModifiedBy = 'Daikin Project Management Platform';
  workbook.created = new Date();
  workbook.modified = new Date();

  // Color Constants (Daikin Branding)
  const DAIKIN_BLUE_HEX = 'FF0091D4';
  const DARK_NAVY_HEX = 'FF0F172A';
  const LIGHT_GRAY_FILL = 'FFF8FAFC';
  const HEADER_GRAY_FILL = 'FFE2E8F0';
  const BORDER_COLOR_HEX = 'FFCBD5E1';

  // Status Fills
  const GREEN_FILL = 'FFDCFCE7'; // Completed
  const GREEN_TEXT = 'FF166534';
  const BLUE_FILL = 'FFE0F2FE'; // In Progress
  const BLUE_TEXT = 'FF075985';
  const AMBER_FILL = 'FFFEF3C7'; // Pending / Attention
  const AMBER_TEXT = 'FF92400E';
  const RED_FILL = 'FFFEE2E2'; // Delayed / Critical
  const RED_TEXT = 'FF991B1B';
  const GREY_FILL = 'FFF1F5F9'; // Not Started
  const GREY_TEXT = 'FF475569';

  // Helper for thin borders
  const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: BORDER_COLOR_HEX } },
    left: { style: 'thin', color: { argb: BORDER_COLOR_HEX } },
    bottom: { style: 'thin', color: { argb: BORDER_COLOR_HEX } },
    right: { style: 'thin', color: { argb: BORDER_COLOR_HEX } },
  };

  // ==========================================
  // SHEET 1: DASHBOARD
  // ==========================================
  const dashSheet = workbook.addWorksheet('Dashboard', {
    views: [{ showGridLines: true, state: 'frozen', ySplit: 4 }],
  });

  // Title Row
  dashSheet.mergeCells('A1:G1');
  const titleCell = dashSheet.getCell('A1');
  titleCell.value = 'DAIKIN MIDDLE EAST & AFRICA — PROJECT CONTROL DASHBOARD';
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DAIKIN_BLUE_HEX } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  dashSheet.getRow(1).height = 28;

  // Subtitle / Info Row
  dashSheet.mergeCells('A2:G2');
  const subCell = dashSheet.getCell('A2');
  subCell.value = `Project: ${project.projectName} (${project.sorNumber || project.projectNumber})  |  Client: ${project.client}  |  Generated: ${new Date().toLocaleDateString('en-GB')}`;
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFFFFFFF' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DARK_NAVY_HEX } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  dashSheet.getRow(2).height = 20;

  dashSheet.getRow(3).height = 10; // Spacer

  // Metric Cards Table Header
  const dashHeaderRow = dashSheet.getRow(4);
  dashHeaderRow.values = [
    'PROJECT METRIC / KPI',
    'CURRENT VALUE',
    'BENCHMARK / TARGET',
    'STATUS INDICATOR',
    'RESPONSIBLE',
    'LAST UPDATED',
    'REMARKS / COMMENTS',
  ];
  dashHeaderRow.font = { name: 'Calibri', size: 10, bold: true, color: { argb: DARK_NAVY_HEX } };
  dashHeaderRow.height = 22;

  dashHeaderRow.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_GRAY_FILL } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = thinBorder;
  });

  // Compute stats
  const totalMilestones = project.milestones.length;
  const completedMilestones = project.milestones.filter((m) => m.status === 'COMPLETED').length;
  const inProgMilestones = project.milestones.filter((m) => m.status === 'IN_PROGRESS').length;
  const delayedMilestones = project.milestones.filter((m) => m.status === 'DELAYED').length;
  const pendingMilestones = project.milestones.filter((m) => m.status === 'PENDING').length;

  const totalEq = project.equipment.length;
  const commissionedEq = project.equipment.filter((e) => e.status === 'COMMISSIONED' || e.status === 'IN_WARRANTY').length;

  const openSnags = project.snags ? project.snags.filter((s) => s.status !== 'CLOSED').length : 0;
  const pendingWIRs = project.documents.filter((d) => d.category === 'WIR' && d.status !== 'APPROVED').length;
  const pendingMIRs = project.documents.filter((d) => d.category === 'MIR' && d.status !== 'APPROVED').length;
  const pendingMSRAs = project.documents.filter((d) => d.category === 'Method Statement' && d.status !== 'APPROVED').length;

  const dashRowsData = [
    ['Overall Physical Progress', `${project.overallProgress}%`, '100.0%', project.overallProgress >= project.plannedProgress ? 'ON TRACK' : 'DELAYED', project.projectManagerName, new Date().toLocaleDateString('en-GB'), 'Physical progress based on completed milestones'],
    ['Planned vs Actual Progress Gap', `${(project.overallProgress - project.plannedProgress).toFixed(1)}%`, '0.0%', project.overallProgress >= project.plannedProgress ? 'AHEAD / ON TIME' : 'BEHIND SCHEDULE', project.projectManagerName, new Date().toLocaleDateString('en-GB'), 'Variance between baseline schedule and site actuals'],
    ['Total Project Activities / Milestones', totalMilestones, `${totalMilestones} Tasks`, 'ACTIVE', project.projectEngineerNames.join(', ') || 'PE Team', new Date().toLocaleDateString('en-GB'), `${completedMilestones} completed, ${inProgMilestones} ongoing, ${delayedMilestones} delayed`],
    ['HVAC Major Equipment Commissioned', `${commissionedEq} / ${totalEq}`, `${totalEq} Units`, commissionedEq === totalEq ? 'READY' : 'IN PROGRESS', project.inCharge || 'Lead Engineer', new Date().toLocaleDateString('en-GB'), `${totalEq - commissionedEq} units pending commissioning`],
    ['Open Site Snags', openSnags, '0 Open', openSnags === 0 ? 'CLEAR' : 'ATTENTION', project.projectEngineerNames[0] || 'Daikin QA', new Date().toLocaleDateString('en-GB'), openSnags > 0 ? `${openSnags} outstanding punch list items` : 'Zero open snags'],
    ['Pending WIR Inspections', pendingWIRs, '0 Pending', pendingWIRs === 0 ? 'APPROVED' : 'ACTION REQ.', project.consultant, new Date().toLocaleDateString('en-GB'), 'Work Inspection Requests awaiting consultant signoff'],
    ['Pending MIR Material Inspections', pendingMIRs, '0 Pending', pendingMIRs === 0 ? 'APPROVED' : 'ACTION REQ.', project.consultant, new Date().toLocaleDateString('en-GB'), 'Material Inspection Requests awaiting site delivery check'],
    ['Pending Method Statements (MSRA)', pendingMSRAs, '0 Pending', pendingMSRAs === 0 ? 'APPROVED' : 'ACTION REQ.', project.projectManagerName, new Date().toLocaleDateString('en-GB'), 'Safety & installation procedure approval status'],
    ['Commercial Value (AED)', project.commercialValueAed || 0, 'Contract Sum', 'ACTIVE', project.client, new Date().toLocaleDateString('en-GB'), `Remaining unbilled: AED ${(project.remainingValueAed || 0).toLocaleString()}`],
    ['Project Criticality / Blocker', project.blockerCategory || 'None', 'Clear Path', project.status, project.inCharge || 'PM', new Date().toLocaleDateString('en-GB'), project.nextActionToClose || 'On track'],
  ];

  dashRowsData.forEach((rData, idx) => {
    const row = dashSheet.addRow(rData);
    row.height = 20;

    row.eachCell((cell, colNum) => {
      cell.font = { name: 'Calibri', size: 9.5 };
      cell.border = thinBorder;
      cell.alignment = { vertical: 'middle', horizontal: colNum === 1 || colNum === 7 ? 'left' : 'center' };

      if (idx % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_GRAY_FILL } };
      }

      // Highlight Status column (Col 4)
      if (colNum === 4) {
        const val = String(cell.value).toUpperCase();
        cell.font = { name: 'Calibri', size: 9, bold: true };
        if (val.includes('ON TRACK') || val.includes('AHEAD') || val.includes('APPROVED') || val.includes('CLEAR') || val.includes('READY')) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREEN_FILL } };
          cell.font = { ...cell.font, color: { argb: GREEN_TEXT } };
        } else if (val.includes('IN PROGRESS') || val.includes('ACTIVE')) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BLUE_FILL } };
          cell.font = { ...cell.font, color: { argb: BLUE_TEXT } };
        } else if (val.includes('ATTENTION') || val.includes('ACTION')) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AMBER_FILL } };
          cell.font = { ...cell.font, color: { argb: AMBER_TEXT } };
        } else if (val.includes('DELAYED') || val.includes('BEHIND') || val.includes('CRITICAL')) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: RED_FILL } };
          cell.font = { ...cell.font, color: { argb: RED_TEXT } };
        }
      }
    });
  });

  // Auto column widths for Dashboard
  dashSheet.columns = [
    { width: 35 },
    { width: 18 },
    { width: 18 },
    { width: 22 },
    { width: 25 },
    { width: 15 },
    { width: 45 },
  ];

  // ==========================================
  // SHEET 2: PROJECT SUMMARY
  // ==========================================
  const sumSheet = workbook.addWorksheet('Project Summary', {
    views: [{ showGridLines: true }],
  });

  sumSheet.mergeCells('A1:E1');
  const sumTitleCell = sumSheet.getCell('A1');
  sumTitleCell.value = 'PROJECT SUMMARY & COMMERCIAL PROFILE';
  sumTitleCell.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  sumTitleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DAIKIN_BLUE_HEX } };
  sumTitleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sumSheet.getRow(1).height = 24;

  const summaryFields = [
    ['Project Name:', project.projectName, 'Project Number / SOR:', project.sorNumber || project.projectNumber],
    ['Client Name:', project.client, 'Consultant Name:', project.consultant],
    ['Main Contractor:', project.mainContractor || 'Direct', 'Location / Site:', project.location],
    ['Project Manager:', project.projectManagerName, 'Project Engineer(s):', project.projectEngineerNames.join(', ') || 'Yahia'],
    ['Engineer In-Charge:', project.inCharge || 'Yahia', 'Criticality Rating:', project.criticality || 'Normal'],
    ['Planned Start Date:', project.plannedStartDate, 'Planned Completion:', project.plannedCompletionDate],
    ['Actual Start Date:', project.actualStartDate || 'Pending', 'Forecast Completion:', project.forecastCompletionDate || project.plannedCompletionDate],
    ['Overall Progress %:', `${project.overallProgress}%`, 'Project Status:', project.status],
    ['Commercial Value (AED):', project.commercialValueAed || 0, 'Remaining Unbilled (AED):', project.remainingValueAed || 0],
    ['Key Blocker Category:', project.blockerCategory || 'None', 'Next Action to Close:', project.nextActionToClose || 'On Track'],
    ['Remarks / Why Pending:', project.whyPendingDetails || 'No pending items', 'Public Remarks:', project.publicRemarks || 'None'],
  ];

  summaryFields.forEach((rowPair, idx) => {
    const rIdx = idx + 3;
    const row = sumSheet.getRow(rIdx);
    row.values = [rowPair[0], rowPair[1], '', rowPair[2], rowPair[3]];
    row.height = 20;

    sumSheet.getCell(`A${rIdx}`).font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: DARK_NAVY_HEX } };
    sumSheet.getCell(`A${rIdx}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_GRAY_FILL } };
    sumSheet.getCell(`A${rIdx}`).border = thinBorder;

    sumSheet.getCell(`B${rIdx}`).font = { name: 'Calibri', size: 9.5 };
    sumSheet.getCell(`B${rIdx}`).border = thinBorder;

    sumSheet.getCell(`D${rIdx}`).font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: DARK_NAVY_HEX } };
    sumSheet.getCell(`D${rIdx}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_GRAY_FILL } };
    sumSheet.getCell(`D${rIdx}`).border = thinBorder;

    sumSheet.getCell(`E${rIdx}`).font = { name: 'Calibri', size: 9.5 };
    sumSheet.getCell(`E${rIdx}`).border = thinBorder;
  });

  sumSheet.columns = [
    { width: 25 },
    { width: 35 },
    { width: 5 },
    { width: 25 },
    { width: 45 },
  ];

  // ==========================================
  // SHEET 3: PROJECT SCHEDULE
  // ==========================================
  const schedSheet = workbook.addWorksheet('Project Schedule', {
    views: [{ showGridLines: true, state: 'frozen', ySplit: 2 }],
  });

  // Table Title
  schedSheet.mergeCells('A1:O1');
  const schedTitle = schedSheet.getCell('A1');
  schedTitle.value = `PROJECT DETAILED MASTER SCHEDULE — ${project.projectName.toUpperCase()}`;
  schedTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  schedTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DAIKIN_BLUE_HEX } };
  schedTitle.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  schedSheet.getRow(1).height = 25;

  // Header Row
  const schedHeaderRow = schedSheet.getRow(2);
  schedHeaderRow.values = [
    'Activity ID',
    'Activity Description',
    'Category / Workstream',
    'Responsible Person',
    'Planned Start',
    'Planned Finish',
    'Actual Start',
    'Actual Finish',
    'Duration (Days)',
    'Progress %',
    'Status',
    'Priority',
    'Dependency',
    'Delay Days',
    'Remarks / Action Required',
  ];
  schedHeaderRow.height = 24;

  schedHeaderRow.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DARK_NAVY_HEX } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = thinBorder;
  });

  // Add Milestones as Rows
  project.milestones.forEach((m, idx) => {
    const rowNum = idx + 3;
    const row = schedSheet.getRow(rowNum);

    const progVal = m.status === 'COMPLETED' ? 1.0 : m.status === 'IN_PROGRESS' ? 0.5 : 0;

    row.values = [
      `ACT-${String(idx + 1).padStart(3, '0')}`,
      m.title,
      'HVAC Execution',
      m.assignedTo || project.inCharge || project.projectEngineerNames[0] || 'Daikin Team',
      m.plannedDate || project.plannedStartDate,
      m.plannedDate || project.plannedCompletionDate,
      m.actualDate || (m.status === 'COMPLETED' || m.status === 'IN_PROGRESS' ? m.plannedDate : ''),
      m.actualDate || (m.status === 'COMPLETED' ? m.plannedDate : ''),
      7, // Estimated duration 7 days
      progVal,
      m.status,
      m.status === 'DELAYED' ? 'HIGH' : 'NORMAL',
      idx > 0 ? `ACT-${String(idx).padStart(3, '0')}` : 'None',
      { formula: `=IF(OR(ISBLANK(F${rowNum}),F${rowNum}=""),0,IF(G${rowNum}>F${rowNum},G${rowNum}-F${rowNum},0))` },
      m.status === 'DELAYED' ? 'Critical delay - mitigation required' : 'Proceeding per plan',
    ];

    row.height = 20;

    row.eachCell((cell, colNum) => {
      cell.font = { name: 'Calibri', size: 9 };
      cell.border = thinBorder;
      cell.alignment = { vertical: 'middle', horizontal: colNum === 2 || colNum === 15 ? 'left' : 'center' };

      // Format Progress % as Percentage 0%
      if (colNum === 10) {
        cell.numFmt = '0.0%';
      }

      // Status Styling
      if (colNum === 11) {
        cell.font = { name: 'Calibri', size: 9, bold: true };
        const statusVal = String(cell.value).toUpperCase();
        if (statusVal === 'COMPLETED') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREEN_FILL } };
          cell.font = { ...cell.font, color: { argb: GREEN_TEXT } };
        } else if (statusVal === 'IN_PROGRESS') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BLUE_FILL } };
          cell.font = { ...cell.font, color: { argb: BLUE_TEXT } };
        } else if (statusVal === 'PENDING') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AMBER_FILL } };
          cell.font = { ...cell.font, color: { argb: AMBER_TEXT } };
        } else if (statusVal === 'DELAYED') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: RED_FILL } };
          cell.font = { ...cell.font, color: { argb: RED_TEXT } };
        } else {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREY_FILL } };
          cell.font = { ...cell.font, color: { argb: GREY_TEXT } };
        }
      }
    });
  });

  // Enable Auto-filter on Schedule Sheet
  const totalRows = project.milestones.length + 2;
  schedSheet.autoFilter = `A2:O${totalRows}`;

  // Column Widths for Schedule Sheet
  schedSheet.columns = [
    { width: 12 }, // ID
    { width: 45 }, // Description
    { width: 18 }, // Category
    { width: 22 }, // Responsible
    { width: 14 }, // Planned Start
    { width: 14 }, // Planned Finish
    { width: 14 }, // Actual Start
    { width: 14 }, // Actual Finish
    { width: 12 }, // Duration
    { width: 12 }, // Progress %
    { width: 15 }, // Status
    { width: 12 }, // Priority
    { width: 14 }, // Dependency
    { width: 12 }, // Delay Days
    { width: 35 }, // Remarks
  ];

  // Export Buffer & Trigger Download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const sanitizedName = project.projectName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `${sanitizedName}_Daikin_Project_Control_${project.sorNumber || project.projectNumber}.xlsx`;

  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function generatePortfolioExcelReport(projects: Project[]): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Daikin Y-PACE System';
  workbook.created = new Date();

  const DAIKIN_BLUE_HEX = 'FF0091D4';
  const DARK_NAVY_HEX = 'FF0F172A';
  const HEADER_GRAY_FILL = 'FFE2E8F0';
  const BORDER_COLOR_HEX = 'FFCBD5E1';

  const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: BORDER_COLOR_HEX } },
    left: { style: 'thin', color: { argb: BORDER_COLOR_HEX } },
    bottom: { style: 'thin', color: { argb: BORDER_COLOR_HEX } },
    right: { style: 'thin', color: { argb: BORDER_COLOR_HEX } },
  };

  const sheet = workbook.addWorksheet('Portfolio Master');

  sheet.mergeCells('A1:K1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = 'DAIKIN MIDDLE EAST & AFRICA — EXECUTIVE PORTFOLIO MASTER REGISTER';
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DAIKIN_BLUE_HEX } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(1).height = 28;

  const headerRow = sheet.getRow(3);
  headerRow.values = [
    'PROJECT NUMBER',
    'PROJECT NAME',
    'CLIENT',
    'CONSULTANT',
    'PROJECT MANAGER',
    'STATUS',
    'ACTUAL %',
    'PLANNED %',
    'VALUE (AED)',
    'BLOCKER CATEGORY',
    'NEXT ACTION',
  ];
  headerRow.font = { name: 'Calibri', size: 10, bold: true, color: { argb: DARK_NAVY_HEX } };
  headerRow.height = 22;

  headerRow.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_GRAY_FILL } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = thinBorder;
  });

  projects.forEach((p) => {
    const row = sheet.addRow([
      p.projectNumber,
      p.projectName,
      p.client,
      p.consultant,
      p.projectManagerName,
      p.status,
      `${p.overallProgress}%`,
      `${p.plannedProgress}%`,
      p.commercialValueAed || 0,
      p.blockerCategory || '—',
      p.nextActionToClose || '—',
    ]);
    row.height = 20;
    row.eachCell((cell) => {
      cell.border = thinBorder;
      cell.font = { name: 'Calibri', size: 9 };
    });
  });

  sheet.columns = [
    { width: 16 }, { width: 35 }, { width: 22 }, { width: 22 }, { width: 20 },
    { width: 15 }, { width: 12 }, { width: 12 }, { width: 18 }, { width: 22 }, { width: 35 }
  ];

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const filename = `Daikin_Portfolio_Master_Register_${new Date().toISOString().slice(0, 10)}.xlsx`;

  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

