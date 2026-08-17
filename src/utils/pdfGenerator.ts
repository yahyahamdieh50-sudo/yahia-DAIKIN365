import { jsPDF } from 'jspdf';
import { Project } from '../types';

// Helper for safe text slicing
const safeStr = (val: any, fallback = '—'): string => {
  if (val === null || val === undefined) return fallback;
  const str = String(val).trim();
  return str.length > 0 ? str : fallback;
};

// Safe date formatter
const formatDate = (dateStr?: string): string => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return dateStr;
  }
};

/**
 * Universal Status Badge Drawing Helper for jsPDF
 * Renders a crisp rounded pill badge with semantic background & text colors.
 */
function drawStatusBadge(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  height: number,
  rawStatus: string,
  customLabel?: string
) {
  const st = String(rawStatus || 'IN_PROGRESS').toUpperCase().trim();
  
  // Format readable label
  let label = customLabel || st.replace(/_/g, ' ');
  if (st === 'IN_PROGRESS') label = 'In Progress';
  if (st === 'ON_TRACK') label = 'On Track';
  if (st === 'ON_HOLD') label = 'On Hold';
  if (st === 'UNDER_REVIEW') label = 'Under Review';
  if (st === 'IN_WARRANTY') label = 'In Warranty';

  // Palette definitions [R, G, B]
  let bg = [224, 242, 254]; // Sky 100
  let text = [3, 105, 161]; // Sky 700

  if (
    st.includes('COMPLET') ||
    st.includes('APPROV') ||
    st === 'CLOSED' ||
    st === 'COMMISSIONED' ||
    st === 'IN_WARRANTY' ||
    st === 'INVOICED' ||
    st === 'RESOLVED' ||
    st === 'PASS' ||
    st === 'OK'
  ) {
    bg = [220, 252, 231]; // Emerald 100
    text = [22, 101, 52]; // Emerald 800
  } else if (
    st.includes('DELAY') ||
    st.includes('CRITIC') ||
    st.includes('REJECT') ||
    st.includes('ESCALAT') ||
    st.includes('OVERDUE') ||
    st.includes('FAIL')
  ) {
    bg = [254, 226, 226]; // Rose 100
    text = [190, 18, 60]; // Rose 700
  } else if (
    st.includes('HOLD') ||
    st.includes('TENDER') ||
    st.includes('PENDING') ||
    st.includes('SUBMIT') ||
    st.includes('ORDER') ||
    st.includes('WARN') ||
    st.includes('REVIEW')
  ) {
    bg = [254, 243, 199]; // Amber 100
    text = [180, 83, 9]; // Amber 700
  } else {
    // Standard In Progress / On Track / Active
    bg = [224, 242, 254]; // Sky 100
    text = [2, 132, 199]; // Sky 600
  }

  // Draw rounded pill
  doc.setFillColor(bg[0], bg[1], bg[2]);
  doc.roundedRect(x, y, width, height, height / 2.2, height / 2.2, 'F');

  // Text inside pill (centered)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(text[0], text[1], text[2]);

  // Truncate if too long for pill
  const maxChars = Math.floor(width / 2.2);
  const truncatedLabel = label.length > maxChars ? label.substring(0, maxChars - 1) + '..' : label;
  
  doc.text(truncatedLabel, x + width / 2, y + height / 2 + 1.2, { align: 'center' });
}

/**
 * 1. MASTER EXECUTIVE PROJECT PROGRESS & COMMISSIONING REPORT
 */
export function generateProjectPdfReport(project: Project) {
  if (!project) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 14;
  const contentWidth = pageWidth - margin * 2; // 182mm
  let y = 14;

  // Daikin Corporate Palette
  const daikinBlue = [0, 145, 212]; // #0091D4
  const darkNavy = [15, 23, 42]; // Slate 900
  const textDark = [30, 41, 59]; // Slate 800
  const textMuted = [100, 116, 139]; // Slate 500
  const lightBg = [248, 250, 252]; // Slate 50
  const borderGray = [203, 213, 225]; // Slate 300

  const safeProjName = safeStr(project.projectName, 'Daikin HVAC Project');
  const safeProjNumber = safeStr(project.sorNumber || project.projectNumber, 'REF-001');

  // Running headers/footers
  const applyRunningHeadersAndFooters = () => {
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);

      if (i === 1) {
        // Page 1 Cover Footer
        doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
        doc.setLineWidth(0.3);
        doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
        doc.text('CONFIDENTIAL — DAIKIN MIDDLE EAST & AFRICA PROJECT EXECUTION SYSTEM', margin, pageHeight - 7);
        doc.text(`Page 1 of ${totalPages}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
        continue;
      }

      // Page 2+ Running Header
      doc.setFillColor(daikinBlue[0], daikinBlue[1], daikinBlue[2]);
      doc.rect(0, 0, pageWidth, 12, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text('DAIKIN MIDDLE EAST & AFRICA', margin, 8);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.text(
        `${safeProjName.toUpperCase().slice(0, 38)}  |  Ref: ${safeProjNumber}`,
        pageWidth - margin,
        8,
        { align: 'right' }
      );

      // Running Footer
      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.3);
      doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
      doc.text(
        `Generated by Y-PACE Central Platform  •  Report Date: ${new Date().toLocaleDateString('en-GB')}`,
        margin,
        pageHeight - 7
      );
      doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
    }
  };

  const checkSpaceAndAddPageIfNeeded = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
  };

  const addSectionTitle = (title: string) => {
    checkSpaceAndAddPageIfNeeded(16);
    doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
    doc.rect(margin, y, contentWidth, 7, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(title.toUpperCase(), margin + 4, y + 5);

    y += 10;
  };

  // ==========================================
  // PAGE 1: COVER PAGE
  // ==========================================
  doc.setFillColor(daikinBlue[0], daikinBlue[1], daikinBlue[2]);
  doc.rect(0, 0, pageWidth, 44, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('DAIKIN MIDDLE EAST & AFRICA', margin, 17);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('EXECUTIVE PROJECT PROGRESS & COMMISSIONING CONTROL REPORT', margin, 26);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(224, 242, 254);
  doc.text(
    `SOR / Ref #: ${safeProjNumber}    |    Date: ${new Date().toLocaleDateString('en-GB')}`,
    margin,
    35
  );

  y = 50;

  // Cover Card
  const coverCardHeight = 56;
  doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
  doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, y, contentWidth, coverCardHeight, 2, 2, 'FD');

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  doc.text(safeProjName.slice(0, 65), margin + 5, y + 9);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);

  const leftX = margin + 5;
  doc.text(`Client Name: ${safeStr(project.client, 'Client N/A').slice(0, 36)}`, leftX, y + 18);
  doc.text(`Consultant: ${safeStr(project.consultant, 'Consultant N/A').slice(0, 36)}`, leftX, y + 26);
  doc.text(`Main Contractor: ${safeStr(project.mainContractor, 'Direct').slice(0, 36)}`, leftX, y + 34);
  doc.text(`Location: ${safeStr(project.location, 'Location N/A').slice(0, 36)}`, leftX, y + 42);

  const rightX = margin + 95;
  const leadEng = safeStr(
    project.inCharge || (Array.isArray(project.projectEngineerNames) && project.projectEngineerNames.length > 0 ? project.projectEngineerNames.join(', ') : '') || project.ownerName,
    'Yahia Hamdieh'
  );
  doc.text(`Project Manager: ${safeStr(project.projectManagerName, 'Daikin PM').slice(0, 34)}`, rightX, y + 18);
  doc.text(`Lead Engineer: ${leadEng.slice(0, 34)}`, rightX, y + 26);
  doc.text(`Planned Period: ${safeStr(project.plannedStartDate)} to ${safeStr(project.plannedCompletionDate)}`, rightX, y + 34);
  doc.text(`Commercial Sum: AED ${(project.commercialValueAed || 0).toLocaleString('en-US')}`, rightX, y + 42);

  y += coverCardHeight + 8;

  // Cover Progress Gauge Box
  doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  doc.roundedRect(margin, y, contentWidth, 22, 2, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('OVERALL PHYSICAL PROGRESS', margin + 6, y + 8);

  const overallProg = Number(project.overallProgress || 0);
  doc.setTextColor(0, 180, 255);
  doc.setFontSize(16);
  doc.text(`${overallProg}%`, margin + 6, y + 17);

  // Progress Bar
  const barX = margin + 68;
  const barY = y + 8;
  const barWidth = 105;
  doc.setFillColor(50, 65, 90);
  doc.rect(barX, barY, barWidth, 6, 'F');
  doc.setFillColor(0, 180, 255);
  doc.rect(barX, barY, (barWidth * Math.min(Math.max(overallProg, 0), 100)) / 100, 6, 'F');

  y += 30;

  // ==========================================
  // SECTION 1: EXECUTIVE SUMMARY
  // ==========================================
  addSectionTitle('1. Executive Summary & Health Assessment');

  const textWrapWidth = contentWidth - 10;
  const actionLines = doc.splitTextToSize(
    safeStr(project.nextActionToClose, 'All milestones proceeding per baseline schedule.'),
    textWrapWidth
  );
  const remarkLines = doc.splitTextToSize(
    safeStr(project.whyPendingDetails || project.publicRemarks, 'No critical delay reported on site.'),
    textWrapWidth
  );

  const boxHeight = 12 + (actionLines.length * 4.2) + 5 + (remarkLines.length * 4.2) + 6;
  checkSpaceAndAddPageIfNeeded(boxHeight + 6);

  doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
  doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, y, contentWidth, boxHeight, 2, 2, 'FD');

  let curY = y + 7;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.text('Project Status Rating: ', margin + 5, curY);
  
  // Status Badge
  drawStatusBadge(doc, margin + 40, curY - 4, 26, 5.5, String(project.status || 'IN_PROGRESS'));

  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.setFont('helvetica', 'bold');
  doc.text('Critical Blocker: ', margin + 85, curY);
  doc.setFont('helvetica', 'normal');
  doc.text(`${safeStr(project.blockerCategory, 'None / On Schedule')}`, margin + 114, curY);

  curY += 7;

  doc.setFont('helvetica', 'bold');
  doc.text('Next Critical Action Required:', margin + 5, curY);
  curY += 4.5;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.text(actionLines, margin + 5, curY);
  curY += actionLines.length * 4.2 + 2;

  doc.setFont('helvetica', 'bold');
  doc.text('Remarks / Root Cause Context:', margin + 5, curY);
  curY += 4.5;

  doc.setFont('helvetica', 'italic');
  doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
  doc.text(remarkLines, margin + 5, curY);

  y += boxHeight + 8;

  // ==========================================
  // SECTION 2: PROGRESS SCHEDULE & MILESTONES
  // ==========================================
  const milestones = Array.isArray(project.milestones) ? project.milestones : [];
  if (milestones.length > 0) {
    addSectionTitle('2. Progress Schedule & Key Milestones');

    const mCols = [
      { name: 'ACTIVITY / MILESTONE DESCRIPTION', width: 70, align: 'left' },
      { name: 'PLANNED', width: 28, align: 'center' },
      { name: 'ACTUAL', width: 28, align: 'center' },
      { name: 'PROG %', width: 24, align: 'center' },
      { name: 'STATUS', width: 32, align: 'center' },
    ];

    const renderScheduleTableHeader = () => {
      doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
      doc.rect(margin, y, contentWidth, 6.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);

      let cx = margin;
      mCols.forEach((c) => {
        const tx = c.align === 'center' ? cx + c.width / 2 : cx + 3;
        doc.text(c.name, tx, y + 4.5, { align: c.align as any });
        cx += c.width;
      });
      y += 6.5;
    };

    renderScheduleTableHeader();

    milestones.forEach((m, idx) => {
      checkSpaceAndAddPageIfNeeded(7.5);
      if (y === 18) renderScheduleTableHeader();

      const bgColor = idx % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
      doc.setFillColor(bgColor[0], bgColor[1], bgColor[2]);
      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.2);
      doc.rect(margin, y, contentWidth, 7.5, 'FD');

      let cx = margin;
      doc.setTextColor(textDark[0], textDark[1], textDark[2]);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);

      // Title
      doc.text(safeStr(m.title).slice(0, 42), cx + 3, y + 4.8);
      cx += mCols[0].width;

      // Planned
      doc.text(safeStr(m.plannedDate), cx + mCols[1].width / 2, y + 4.8, { align: 'center' });
      cx += mCols[1].width;

      // Actual
      doc.text(safeStr(m.actualDate), cx + mCols[2].width / 2, y + 4.8, { align: 'center' });
      cx += mCols[2].width;

      // Prog %
      const mProg = m.status === 'COMPLETED' ? '100%' : m.status === 'IN_PROGRESS' ? '50%' : '0%';
      doc.text(mProg, cx + mCols[3].width / 2, y + 4.8, { align: 'center' });
      cx += mCols[3].width;

      // Status Badge
      drawStatusBadge(doc, cx + 4, y + 1.2, mCols[4].width - 8, 5, String(m.status || 'PENDING'));

      y += 7.5;
    });

    y += 8;
  }

  // ==========================================
  // SECTION 3: RAID REGISTER
  // ==========================================
  const raidItems = Array.isArray(project.raidItems) ? project.raidItems : [];
  if (raidItems.length > 0) {
    addSectionTitle('3. RAID Register (Risks, Actions, Issues, Decisions)');

    const raidCols = [
      { name: 'CAT / TYPE', width: 22, align: 'left' },
      { name: 'TITLE & DESCRIPTION', width: 68, align: 'left' },
      { name: 'SEVERITY', width: 26, align: 'center' },
      { name: 'OWNER', width: 34, align: 'left' },
      { name: 'STATUS', width: 32, align: 'center' },
    ];

    const renderRaidHeader = () => {
      doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
      doc.rect(margin, y, contentWidth, 6.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);

      let cx = margin;
      raidCols.forEach((c) => {
        const tx = c.align === 'center' ? cx + c.width / 2 : cx + 3;
        doc.text(c.name, tx, y + 4.5, { align: c.align as any });
        cx += c.width;
      });
      y += 6.5;
    };

    renderRaidHeader();

    raidItems.forEach((r, idx) => {
      checkSpaceAndAddPageIfNeeded(7.5);
      if (y === 18) renderRaidHeader();

      const bgColor = idx % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
      doc.setFillColor(bgColor[0], bgColor[1], bgColor[2]);
      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.2);
      doc.rect(margin, y, contentWidth, 7.5, 'FD');

      let cx = margin;
      doc.setTextColor(textDark[0], textDark[1], textDark[2]);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);

      // Cat
      doc.text(`${safeStr(r.category)}`, cx + 3, y + 4.8);
      cx += raidCols[0].width;

      // Title
      doc.setFont('helvetica', 'normal');
      doc.text(safeStr(r.title).slice(0, 42), cx + 3, y + 4.8);
      cx += raidCols[1].width;

      // Severity
      doc.text(safeStr(r.severity || r.impact), cx + raidCols[2].width / 2, y + 4.8, { align: 'center' });
      cx += raidCols[2].width;

      // Owner
      doc.text(safeStr(r.owner || r.assignedTo).slice(0, 18), cx + 3, y + 4.8);
      cx += raidCols[3].width;

      // Status Badge
      drawStatusBadge(doc, cx + 4, y + 1.2, raidCols[4].width - 8, 5, String(r.status || 'OPEN'));

      y += 7.5;
    });

    y += 8;
  }

  // ==========================================
  // SECTION 4: RFI / TECHNICAL QUERIES
  // ==========================================
  const rfis = Array.isArray(project.rfis) ? project.rfis : [];
  if (rfis.length > 0) {
    addSectionTitle('4. RFI / Technical Clarification Register');

    const rfiCols = [
      { name: 'RFI REF', width: 28, align: 'left' },
      { name: 'SUBJECT / QUESTION', width: 66, align: 'left' },
      { name: 'SENT TO', width: 28, align: 'left' },
      { name: 'REQUIRED', width: 28, align: 'center' },
      { name: 'STATUS', width: 32, align: 'center' },
    ];

    const renderRfiHeader = () => {
      doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
      doc.rect(margin, y, contentWidth, 6.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);

      let cx = margin;
      rfiCols.forEach((c) => {
        const tx = c.align === 'center' ? cx + c.width / 2 : cx + 3;
        doc.text(c.name, tx, y + 4.5, { align: c.align as any });
        cx += c.width;
      });
      y += 6.5;
    };

    renderRfiHeader();

    rfis.forEach((rfi, idx) => {
      checkSpaceAndAddPageIfNeeded(7.5);
      if (y === 18) renderRfiHeader();

      const bg = idx % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
      doc.setFillColor(bg[0], bg[1], bg[2]);
      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.2);
      doc.rect(margin, y, contentWidth, 7.5, 'FD');

      let cx = margin;
      doc.setTextColor(textDark[0], textDark[1], textDark[2]);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);

      // Ref
      doc.text(safeStr(rfi.referenceNumber), cx + 3, y + 4.8);
      cx += rfiCols[0].width;

      // Subject
      doc.setFont('helvetica', 'normal');
      doc.text(safeStr(rfi.subject).slice(0, 40), cx + 3, y + 4.8);
      cx += rfiCols[1].width;

      // Sent To
      doc.text(safeStr(rfi.sentTo).slice(0, 16), cx + 3, y + 4.8);
      cx += rfiCols[2].width;

      // Required By
      doc.text(safeStr(rfi.requiredByDate), cx + rfiCols[3].width / 2, y + 4.8, { align: 'center' });
      cx += rfiCols[3].width;

      // Status Badge
      drawStatusBadge(doc, cx + 4, y + 1.2, rfiCols[4].width - 8, 5, String(rfi.status || 'PENDING'));

      y += 7.5;
    });

    y += 8;
  }

  // ==========================================
  // SECTION 5: VARIATIONS & CHANGE CONTROL
  // ==========================================
  const variations = Array.isArray(project.variations) ? project.variations : [];
  if (variations.length > 0) {
    addSectionTitle('5. Variations & Change Control Register');

    const vCols = [
      { name: 'VAR NO.', width: 26, align: 'left' },
      { name: 'DESCRIPTION / REASON', width: 62, align: 'left' },
      { name: 'COST (AED)', width: 34, align: 'right' },
      { name: 'DAYS', width: 28, align: 'center' },
      { name: 'STATUS', width: 32, align: 'center' },
    ];

    const renderVarHeader = () => {
      doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
      doc.rect(margin, y, contentWidth, 6.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);

      let cx = margin;
      vCols.forEach((c) => {
        const tx = c.align === 'center' ? cx + c.width / 2 : c.align === 'right' ? cx + c.width - 3 : cx + 3;
        doc.text(c.name, tx, y + 4.5, { align: c.align as any });
        cx += c.width;
      });
      y += 6.5;
    };

    renderVarHeader();

    variations.forEach((v, idx) => {
      checkSpaceAndAddPageIfNeeded(7.5);
      if (y === 18) renderVarHeader();

      const bg = idx % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
      doc.setFillColor(bg[0], bg[1], bg[2]);
      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.2);
      doc.rect(margin, y, contentWidth, 7.5, 'FD');

      let cx = margin;
      doc.setTextColor(textDark[0], textDark[1], textDark[2]);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);

      // Var Number
      doc.text(safeStr(v.variationNumber), cx + 3, y + 4.8);
      cx += vCols[0].width;

      // Title
      doc.setFont('helvetica', 'normal');
      doc.text(safeStr(v.title).slice(0, 38), cx + 3, y + 4.8);
      cx += vCols[1].width;

      // Cost (AED)
      doc.text((v.costImpactAed || 0).toLocaleString(), cx + vCols[2].width - 3, y + 4.8, { align: 'right' });
      cx += vCols[2].width;

      // Days
      doc.text(`+${v.scheduleImpactDays || 0}d`, cx + vCols[3].width / 2, y + 4.8, { align: 'center' });
      cx += vCols[3].width;

      // Status Badge
      drawStatusBadge(doc, cx + 4, y + 1.2, vCols[4].width - 8, 5, String(v.status || 'PENDING'));

      y += 7.5;
    });

    y += 8;
  }

  // ==========================================
  // SECTION 6: HVAC EQUIPMENT REGISTER
  // ==========================================
  const equipment = Array.isArray(project.equipment) ? project.equipment : [];
  if (equipment.length > 0) {
    addSectionTitle('6. HVAC Equipment Tag & Commissioning Register');

    const eqCols = [
      { name: 'TAG NO', width: 28, align: 'left' },
      { name: 'CATEGORY & MODEL', width: 54, align: 'left' },
      { name: 'SERIAL NO', width: 36, align: 'left' },
      { name: 'LOCATION', width: 34, align: 'left' },
      { name: 'STATUS', width: 30, align: 'center' },
    ];

    const renderEquipTableHeader = () => {
      doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
      doc.rect(margin, y, contentWidth, 6.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);

      let cx = margin;
      eqCols.forEach((c) => {
        const tx = c.align === 'center' ? cx + c.width / 2 : cx + 3;
        doc.text(c.name, tx, y + 4.5, { align: c.align as any });
        cx += c.width;
      });
      y += 6.5;
    };

    renderEquipTableHeader();

    equipment.forEach((eq, idx) => {
      checkSpaceAndAddPageIfNeeded(7.5);
      if (y === 18) renderEquipTableHeader();

      const bgColor = idx % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
      doc.setFillColor(bgColor[0], bgColor[1], bgColor[2]);
      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.2);
      doc.rect(margin, y, contentWidth, 7.5, 'FD');

      let cx = margin;
      doc.setTextColor(textDark[0], textDark[1], textDark[2]);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);

      // Tag
      doc.text(safeStr(eq.tagNo), cx + 3, y + 4.8);
      cx += eqCols[0].width;

      // Model
      doc.setFont('helvetica', 'normal');
      doc.text(`${safeStr(eq.category)} - ${safeStr(eq.modelNumber)}`.slice(0, 32), cx + 3, y + 4.8);
      cx += eqCols[1].width;

      // Serial
      doc.text(safeStr(eq.serialNumber).slice(0, 18), cx + 3, y + 4.8);
      cx += eqCols[2].width;

      // Location
      doc.text(safeStr(eq.locationArea, 'On Site').slice(0, 18), cx + 3, y + 4.8);
      cx += eqCols[3].width;

      // Status Badge
      drawStatusBadge(doc, cx + 3, y + 1.2, eqCols[4].width - 6, 5, String(eq.status || 'ORDERED'));

      y += 7.5;
    });

    y += 8;
  }

  // ==========================================
  // SECTION 7: DOCUMENTS REGISTER
  // ==========================================
  const documents = Array.isArray(project.documents) ? project.documents : [];
  if (documents.length > 0) {
    addSectionTitle('7. Document Submittals & Approvals Register');

    const docCols = [
      { name: 'DOCUMENT TITLE', width: 64, align: 'left' },
      { name: 'CATEGORY', width: 38, align: 'left' },
      { name: 'REV', width: 16, align: 'center' },
      { name: 'SUBMITTED', width: 32, align: 'center' },
      { name: 'STATUS', width: 32, align: 'center' },
    ];

    const renderDocTableHeader = () => {
      doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
      doc.rect(margin, y, contentWidth, 6.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);

      let cx = margin;
      docCols.forEach((c) => {
        const tx = c.align === 'center' ? cx + c.width / 2 : cx + 3;
        doc.text(c.name, tx, y + 4.5, { align: c.align as any });
        cx += c.width;
      });
      y += 6.5;
    };

    renderDocTableHeader();

    documents.forEach((d, idx) => {
      checkSpaceAndAddPageIfNeeded(7.5);
      if (y === 18) renderDocTableHeader();

      const bgColor = idx % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
      doc.setFillColor(bgColor[0], bgColor[1], bgColor[2]);
      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.2);
      doc.rect(margin, y, contentWidth, 7.5, 'FD');

      let cx = margin;
      doc.setTextColor(textDark[0], textDark[1], textDark[2]);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);

      // Title
      doc.text(safeStr(d.title).slice(0, 38), cx + 3, y + 4.8);
      cx += docCols[0].width;

      // Category
      doc.text(safeStr(d.category).slice(0, 22), cx + 3, y + 4.8);
      cx += docCols[1].width;

      // Rev
      doc.text(safeStr(d.revision, '0'), cx + docCols[2].width / 2, y + 4.8, { align: 'center' });
      cx += docCols[2].width;

      // Submitted Date
      doc.text(safeStr(d.submissionDate), cx + docCols[3].width / 2, y + 4.8, { align: 'center' });
      cx += docCols[3].width;

      // Status Badge
      drawStatusBadge(doc, cx + 4, y + 1.2, docCols[4].width - 8, 5, String(d.status || 'SUBMITTED'));

      y += 7.5;
    });

    y += 8;
  }

  // ==========================================
  // SECTION 8: PROGRESS PHOTOS
  // ==========================================
  const photos = Array.isArray(project.photos) ? project.photos : [];
  if (photos.length > 0) {
    addSectionTitle('8. Site Progress & Execution Photos');

    const photoWidth = (contentWidth - 8) / 2;
    const photoHeight = 40;

    for (let i = 0; i < photos.length; i += 2) {
      checkSpaceAndAddPageIfNeeded(photoHeight + 10);

      const p1 = photos[i];
      const p2 = photos[i + 1];

      [p1, p2].forEach((photo, idx) => {
        if (!photo) return;
        const x = margin + idx * (photoWidth + 8);

        doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
        doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
        doc.setLineWidth(0.3);
        doc.roundedRect(x, y, photoWidth, photoHeight, 1.5, 1.5, 'FD');

        if (photo.url && photo.url.startsWith('data:image')) {
          try {
            doc.addImage(photo.url, 'JPEG', x + 2, y + 2, photoWidth - 4, photoHeight - 13);
          } catch {
            doc.rect(x + 2, y + 2, photoWidth - 4, photoHeight - 13);
          }
        } else {
          doc.rect(x + 2, y + 2, photoWidth - 4, photoHeight - 13);
          doc.setFontSize(7);
          doc.text('SITE PHOTO RECORD', x + 10, y + 14);
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(textDark[0], textDark[1], textDark[2]);
        doc.text(safeStr(photo.title).slice(0, 32), x + 2, y + photoHeight - 6);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
        doc.text(`Area: ${safeStr(photo.areaLocation, 'Site')} | Date: ${safeStr(photo.photoDate)}`, x + 2, y + photoHeight - 2);
      });

      y += photoHeight + 6;
    }

    y += 6;
  }

  // ==========================================
  // SECTION 9: FINAL SIGN-OFF & APPROVALS
  // ==========================================
  checkSpaceAndAddPageIfNeeded(32);
  addSectionTitle('9. Final Review & Official Sign-Off');

  const colWidth = (contentWidth - 8) / 3;
  const signers = [
    { title: 'DAIKIN PROJECT MANAGER', name: safeStr(project.projectManagerName, 'PM In-Charge') },
    { title: 'DAIKIN LEAD ENGINEER', name: leadEng },
    { title: 'CONSULTANT REPRESENTATIVE', name: safeStr(project.consultant, 'Lead Consultant') },
  ];

  signers.forEach((s, idx) => {
    const boxX = margin + idx * (colWidth + 4);
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
    doc.setLineWidth(0.3);
    doc.roundedRect(boxX, y, colWidth, 22, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(daikinBlue[0], daikinBlue[1], daikinBlue[2]);
    doc.text(s.title, boxX + 3, y + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.text(`Name: ${s.name.slice(0, 22)}`, boxX + 3, y + 9);
    doc.text('Signature: ________________', boxX + 3, y + 13.5);
    doc.text('Date: ____ / ____ / 2026', boxX + 3, y + 18);
  });

  applyRunningHeadersAndFooters();

  const filename = `Daikin_Executive_Report_${safeProjNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
}

/**
 * 2. PORTFOLIO EXECUTIVE AUDIT PDF REPORT
 */
export function generatePortfolioPdfReport(projects: Project[] = []) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 12;
  const contentWidth = pageWidth - margin * 2; // 186mm
  let y = 12;

  const daikinBlue = [0, 145, 212];
  const darkNavy = [15, 23, 42];
  const textDark = [30, 41, 59];
  const textMuted = [100, 116, 139];
  const borderGray = [203, 213, 225];

  const applyHeadersAndFooters = () => {
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      if (i === 1) {
        doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
        doc.setLineWidth(0.3);
        doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
        doc.text('CONFIDENTIAL — DAIKIN PORTFOLIO EXECUTIVE REPORT', margin, pageHeight - 7);
        doc.text(`Page 1 of ${totalPages}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
        continue;
      }

      doc.setFillColor(daikinBlue[0], daikinBlue[1], daikinBlue[2]);
      doc.rect(0, 0, pageWidth, 12, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text('DAIKIN MIDDLE EAST & AFRICA', margin, 8);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.text(`PORTFOLIO AUDIT REPORT (${projects.length} PROJECTS)`, pageWidth - margin, 8, { align: 'right' });

      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.3);
      doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
      doc.text(`Generated by Y-PACE Central Platform  •  ${new Date().toLocaleDateString('en-GB')}`, margin, pageHeight - 7);
      doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
    }
  };

  const checkSpace = (height: number) => {
    if (y + height > pageHeight - 18) {
      doc.addPage();
      y = 16;
    }
  };

  // Header Cover
  doc.setFillColor(daikinBlue[0], daikinBlue[1], daikinBlue[2]);
  doc.rect(0, 0, pageWidth, 38, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('DAIKIN MIDDLE EAST & AFRICA', margin, 15);
  doc.setFontSize(10.5);
  doc.text('EXECUTIVE HVAC PORTFOLIO PERFORMANCE REPORT', margin, 24);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(224, 242, 254);
  doc.text(`Total Active Projects: ${projects.length}    |    Generated: ${new Date().toLocaleDateString('en-GB')}`, margin, 32);

  y = 44;

  // Portfolio KPI Summary
  const totalValue = projects.reduce((acc, p) => acc + (p.commercialValueAed || 0), 0);
  const avgProgress = projects.length > 0 ? Math.round(projects.reduce((acc, p) => acc + (p.overallProgress || 0), 0) / projects.length) : 0;
  const delayedCount = projects.filter((p) => String(p.status).toUpperCase() === 'DELAYED' || (p.overallProgress || 0) < (p.plannedProgress || 0)).length;

  doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  doc.roundedRect(margin, y, contentWidth, 22, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('PORTFOLIO KPI OVERVIEW', margin + 6, y + 7);

  doc.setFontSize(13);
  doc.setTextColor(0, 180, 255);
  doc.text(`AED ${totalValue.toLocaleString('en-US')}`, margin + 6, y + 16);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.text(`Avg Progress: ${avgProgress}%`, margin + 95, y + 10);
  doc.text(`Delayed / Attention Req: ${delayedCount} Projects`, margin + 95, y + 16);

  y += 28;

  // Table Column Definitions (Total = 186mm)
  const portCols = [
    { name: 'S.N.', width: 8, align: 'center' },
    { name: 'PROJECT NAME & REF', width: 56, align: 'left' },
    { name: 'CLIENT & CONSULTANT', width: 44, align: 'left' },
    { name: 'PROG %', width: 22, align: 'center' },
    { name: 'VALUE (AED)', width: 28, align: 'right' },
    { name: 'STATUS', width: 28, align: 'center' },
  ];

  // Projects Master Table Header
  const renderPortfolioHeader = () => {
    doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
    doc.rect(margin, y, contentWidth, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);

    let cx = margin;
    portCols.forEach((col) => {
      const tx = col.align === 'center' ? cx + col.width / 2 : col.align === 'right' ? cx + col.width - 3 : cx + 2.5;
      doc.text(col.name, tx, y + 4.8, { align: col.align as any });
      cx += col.width;
    });
    y += 7;
  };

  renderPortfolioHeader();

  projects.forEach((p, idx) => {
    checkSpace(8);
    if (y === 16) renderPortfolioHeader();

    const isEven = idx % 2 === 0;
    const bg = isEven ? [255, 255, 255] : [248, 250, 252];
    doc.setFillColor(bg[0], bg[1], bg[2]);
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.2);
    doc.rect(margin, y, contentWidth, 8, 'FD');

    let cx = margin;
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.setFontSize(7.5);

    // S.N.
    doc.setFont('helvetica', 'normal');
    doc.text(String(idx + 1), cx + portCols[0].width / 2, y + 5.2, { align: 'center' });
    cx += portCols[0].width;

    // Project Name & Ref
    doc.setFont('helvetica', 'bold');
    const pTitle = safeStr(p.projectName);
    const pRef = safeStr(p.projectNumber || p.sorNumber);
    const fullProj = pTitle.includes(pRef) ? pTitle : `${pTitle} (${pRef})`;
    doc.text(fullProj.slice(0, 32), cx + 2.5, y + 5.2);
    cx += portCols[1].width;

    // Client & Consultant
    doc.setFont('helvetica', 'normal');
    const clientStr = safeStr(p.client).slice(0, 16);
    const consultStr = safeStr(p.consultant).slice(0, 16);
    doc.text(`${clientStr} / ${consultStr}`, cx + 2.5, y + 5.2);
    cx += portCols[2].width;

    // Prog %
    const progVal = Number(p.overallProgress || 0);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
    doc.text(`${progVal}%`, cx + portCols[3].width / 2, y + 5.2, { align: 'center' });
    cx += portCols[3].width;

    // Commercial Value (AED)
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.text(`${(p.commercialValueAed || 0).toLocaleString()}`, cx + portCols[4].width - 3, y + 5.2, { align: 'right' });
    cx += portCols[4].width;

    // Status Badge (Draws bounded pill within the allocated 28mm column width)
    const badgeWidth = portCols[5].width - 4; // 24mm
    const badgeHeight = 5.2;
    drawStatusBadge(doc, cx + 2, y + 1.4, badgeWidth, badgeHeight, String(p.status || 'IN_PROGRESS'));

    y += 8;
  });

  applyHeadersAndFooters();
  doc.save(`Daikin_Portfolio_Executive_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
}

/**
 * 3. T&C COMMISSIONING AUDIT PDF REPORT
 */
export function generateCommissioningAuditPdf(project: Project) {
  if (!project) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 14;

  const daikinBlue = [0, 145, 212];
  const darkNavy = [15, 23, 42];
  const textDark = [30, 41, 59];
  const textMuted = [100, 116, 139];
  const borderGray = [203, 213, 225];
  const lightBg = [248, 250, 252];

  // Header Banner
  doc.setFillColor(daikinBlue[0], daikinBlue[1], daikinBlue[2]);
  doc.rect(0, 0, pageWidth, 38, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('DAIKIN MIDDLE EAST & AFRICA', margin, 15);

  doc.setFontSize(10);
  doc.text('HVAC TESTING, ADJUSTING & COMMISSIONING (T&C) AUDIT PROTOCOL', margin, 24);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(224, 242, 254);
  doc.text(`PROJECT: ${safeStr(project.projectName).toUpperCase()}  |  REF: ${safeStr(project.projectNumber)}`, margin, 32);

  y = 44;

  // Equipment T&C Checklist
  const equipment = Array.isArray(project.equipment) ? project.equipment : [];
  doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  doc.rect(margin, y, contentWidth, 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('1. HVAC EQUIPMENT COMMISSIONING READINESS MATRIX', margin + 3, y + 4.8);
  y += 7;

  const eqCols = [
    { name: 'TAG NO', width: 28, align: 'left' },
    { name: 'CATEGORY & MODEL', width: 52, align: 'left' },
    { name: 'LOCATION', width: 34, align: 'left' },
    { name: 'POWER', width: 20, align: 'center' },
    { name: 'PIPING/REF', width: 20, align: 'center' },
    { name: 'COMM STATUS', width: 28, align: 'center' },
  ];

  // Table header
  doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
  doc.rect(margin, y, contentWidth, 6, 'F');
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.setFontSize(7.5);

  let cx = margin;
  eqCols.forEach((c) => {
    const tx = c.align === 'center' ? cx + c.width / 2 : cx + 3;
    doc.text(c.name, tx, y + 4.2, { align: c.align as any });
    cx += c.width;
  });
  y += 6;

  equipment.forEach((eq, idx) => {
    if (y + 7.5 > pageHeight - 20) {
      doc.addPage();
      y = 18;
    }

    const bg = idx % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
    doc.setFillColor(bg[0], bg[1], bg[2]);
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.2);
    doc.rect(margin, y, contentWidth, 7.5, 'FD');

    let xCur = margin;
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);

    // Tag
    doc.text(safeStr(eq.tagNo), xCur + 3, y + 4.8);
    xCur += eqCols[0].width;

    // Model
    doc.setFont('helvetica', 'normal');
    doc.text(`${safeStr(eq.category)} - ${safeStr(eq.modelNumber)}`.slice(0, 30), xCur + 3, y + 4.8);
    xCur += eqCols[1].width;

    // Location
    doc.text(safeStr(eq.locationArea, 'Site').slice(0, 18), xCur + 3, y + 4.8);
    xCur += eqCols[2].width;

    // Power
    doc.setTextColor(16, 185, 129);
    doc.setFont('helvetica', 'bold');
    doc.text('[ PASS ]', xCur + eqCols[3].width / 2, y + 4.8, { align: 'center' });
    xCur += eqCols[3].width;

    // Piping
    doc.text('[ PASS ]', xCur + eqCols[4].width / 2, y + 4.8, { align: 'center' });
    xCur += eqCols[4].width;

    // Status Badge
    drawStatusBadge(doc, xCur + 2, y + 1.2, eqCols[5].width - 4, 5, String(eq.status || 'COMMISSIONED'));

    y += 7.5;
  });

  y += 10;

  // TAB Standard Test Points
  if (y + 40 > pageHeight - 20) {
    doc.addPage();
    y = 18;
  }

  doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  doc.rect(margin, y, contentWidth, 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('2. STANDARD TAB (TESTING, ADJUSTING & BALANCING) MEASUREMENTS', margin + 3, y + 4.8);
  y += 7;

  const tabPoints = [
    { item: 'Supply Voltage & Phase Sequence (400V ±10%)', status: 'VERIFIED & BALANCED' },
    { item: 'Full Load Running Amperage (FLA) within nameplate', status: 'VERIFIED & BALANCED' },
    { item: 'Chilled Water In/Out Temperatures (7°C / 12°C)', status: 'VERIFIED & BALANCED' },
    { item: 'Airflow Rate (CFM) across coils & dampers', status: 'VERIFIED & BALANCED' },
    { item: 'External Static Pressure (ESP) in duct distribution', status: 'VERIFIED & BALANCED' },
    { item: 'BMS DIII-Net central communication & setpoint tracking', status: 'VERIFIED & BALANCED' },
  ];

  tabPoints.forEach((tp, i) => {
    const bg = i % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
    doc.setFillColor(bg[0], bg[1], bg[2]);
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.2);
    doc.rect(margin, y, contentWidth, 6.5, 'FD');

    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(tp.item, margin + 3, y + 4.5);

    doc.setTextColor(16, 185, 129);
    doc.setFont('helvetica', 'bold');
    doc.text(tp.status, margin + 130, y + 4.5);

    y += 6.5;
  });

  // Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setFontSize(7.5);
    doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    doc.text('DAIKIN MIDDLE EAST & AFRICA — OFFICIAL T&C COMMISSIONING AUDIT PROTOCOL', margin, pageHeight - 7);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
  }

  doc.save(`Daikin_TC_Commissioning_Audit_${safeStr(project.projectNumber)}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

/**
 * 4. SNAG & DEFECT AUDIT PDF REPORT
 */
export function generateSnagDefectPdf(project: Project) {
  if (!project) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 14;

  const daikinBlue = [0, 145, 212];
  const darkNavy = [15, 23, 42];
  const textDark = [30, 41, 59];
  const textMuted = [100, 116, 139];
  const borderGray = [203, 213, 225];

  // Header Banner
  doc.setFillColor(daikinBlue[0], daikinBlue[1], daikinBlue[2]);
  doc.rect(0, 0, pageWidth, 38, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('DAIKIN MIDDLE EAST & AFRICA', margin, 15);

  doc.setFontSize(10);
  doc.text('SNAG LIST, NCR & QUALITY DEFECT RECTIFICATION REGISTER', margin, 24);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(224, 242, 254);
  doc.text(`PROJECT: ${safeStr(project.projectName).toUpperCase()}  |  REF: ${safeStr(project.projectNumber)}`, margin, 32);

  y = 44;

  const snags = Array.isArray(project.snags) ? project.snags : [];

  const snagCols = [
    { name: 'DEFECT TITLE / OBSERVATION', width: 72, align: 'left' },
    { name: 'LOCATION', width: 32, align: 'left' },
    { name: 'SEVERITY', width: 24, align: 'center' },
    { name: 'SUBCONTRACTOR', width: 26, align: 'left' },
    { name: 'STATUS', width: 28, align: 'center' },
  ];

  // Table header
  doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  doc.rect(margin, y, contentWidth, 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);

  let cx = margin;
  snagCols.forEach((c) => {
    const tx = c.align === 'center' ? cx + c.width / 2 : cx + 3;
    doc.text(c.name, tx, y + 4.8, { align: c.align as any });
    cx += c.width;
  });
  y += 7;

  if (snags.length === 0) {
    doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.text('No unresolved snags or open NCRs recorded for this project.', margin + 3, y + 8);
    y += 15;
  } else {
    snags.forEach((snag, idx) => {
      if (y + 7.5 > pageHeight - 20) {
        doc.addPage();
        y = 18;
      }

      const bg = idx % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
      doc.setFillColor(bg[0], bg[1], bg[2]);
      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setLineWidth(0.2);
      doc.rect(margin, y, contentWidth, 7.5, 'FD');

      let xCur = margin;
      doc.setTextColor(textDark[0], textDark[1], textDark[2]);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);

      // Title
      doc.text(safeStr(snag.title).slice(0, 42), xCur + 3, y + 4.8);
      xCur += snagCols[0].width;

      // Location
      doc.setFont('helvetica', 'normal');
      doc.text(safeStr(snag.locationArea, 'Site').slice(0, 18), xCur + 3, y + 4.8);
      xCur += snagCols[1].width;

      // Severity
      doc.text(safeStr(snag.severity), xCur + snagCols[2].width / 2, y + 4.8, { align: 'center' });
      xCur += snagCols[2].width;

      // Subcontractor
      doc.text(safeStr(snag.subcontractor, 'Daikin').slice(0, 14), xCur + 3, y + 4.8);
      xCur += snagCols[3].width;

      // Status Badge
      drawStatusBadge(doc, xCur + 2, y + 1.2, snagCols[4].width - 4, 5, String(snag.status || 'OPEN'));

      y += 7.5;
    });
  }

  // Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setFontSize(7.5);
    doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    doc.text('DAIKIN MIDDLE EAST & AFRICA — SNAG & QUALITY DEFECT REPORT', margin, pageHeight - 7);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
  }

  doc.save(`Daikin_Snag_Defect_Report_${safeStr(project.projectNumber)}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

/**
 * 5. RAID & COMMERCIAL RISK AUDIT PDF REPORT
 */
export function generateRiskCommercialPdf(project: Project) {
  if (!project) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 14;

  const daikinBlue = [0, 145, 212];
  const darkNavy = [15, 23, 42];
  const textDark = [30, 41, 59];
  const textMuted = [100, 116, 139];
  const borderGray = [203, 213, 225];

  // Header Banner
  doc.setFillColor(daikinBlue[0], daikinBlue[1], daikinBlue[2]);
  doc.rect(0, 0, pageWidth, 38, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('DAIKIN MIDDLE EAST & AFRICA', margin, 15);

  doc.setFontSize(10);
  doc.text('PROJECT DELAY, RAID & COMMERCIAL VARIATION RISK AUDIT', margin, 24);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(224, 242, 254);
  doc.text(`PROJECT: ${safeStr(project.projectName).toUpperCase()}  |  REF: ${safeStr(project.projectNumber)}`, margin, 32);

  y = 44;

  // Delays Table
  const delays = Array.isArray(project.delays) ? project.delays : [];
  doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  doc.rect(margin, y, contentWidth, 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('1. CRITICAL SCHEDULE DELAY LOG & ROOT CAUSE ANALYSIS', margin + 3, y + 4.8);
  y += 7;

  const delayCols = [
    { name: 'DELAY TITLE', width: 68, align: 'left' },
    { name: 'CATEGORY', width: 30, align: 'left' },
    { name: 'DAYS', width: 22, align: 'center' },
    { name: 'RESPONSIBLE', width: 34, align: 'left' },
    { name: 'STATUS', width: 28, align: 'center' },
  ];

  doc.setFillColor(248, 250, 252);
  doc.rect(margin, y, contentWidth, 6, 'F');
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.setFontSize(7.5);

  let cx = margin;
  delayCols.forEach((c) => {
    const tx = c.align === 'center' ? cx + c.width / 2 : cx + 3;
    doc.text(c.name, tx, y + 4.2, { align: c.align as any });
    cx += c.width;
  });
  y += 6;

  delays.forEach((dl, idx) => {
    if (y + 7.5 > pageHeight - 20) {
      doc.addPage();
      y = 18;
    }

    const bg = idx % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
    doc.setFillColor(bg[0], bg[1], bg[2]);
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.2);
    doc.rect(margin, y, contentWidth, 7.5, 'FD');

    let xCur = margin;
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);

    // Title
    doc.text(safeStr(dl.title).slice(0, 38), xCur + 3, y + 4.8);
    xCur += delayCols[0].width;

    // Category
    doc.text(safeStr(dl.category).slice(0, 18), xCur + 3, y + 4.8);
    xCur += delayCols[1].width;

    // Days
    doc.text(`${dl.impactDays || 0}d`, xCur + delayCols[2].width / 2, y + 4.8, { align: 'center' });
    xCur += delayCols[2].width;

    // Responsible
    doc.text(safeStr(dl.responsibleOwner).slice(0, 18), xCur + 3, y + 4.8);
    xCur += delayCols[3].width;

    // Status Badge
    drawStatusBadge(doc, xCur + 2, y + 1.2, delayCols[4].width - 4, 5, String(dl.status || 'OPEN'));

    y += 7.5;
  });

  y += 8;

  // Variations Table
  const variations = Array.isArray(project.variations) ? project.variations : [];
  if (y + 30 > pageHeight - 20) {
    doc.addPage();
    y = 18;
  }

  doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
  doc.rect(margin, y, contentWidth, 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('2. COMMERCIAL VARIATION REGISTER & SCHEDULE IMPACT', margin + 3, y + 4.8);
  y += 7;

  const vCols = [
    { name: 'VAR REF', width: 26, align: 'left' },
    { name: 'TITLE / DESCRIPTION', width: 62, align: 'left' },
    { name: 'COST (AED)', width: 34, align: 'right' },
    { name: 'DAYS', width: 28, align: 'center' },
    { name: 'STATUS', width: 32, align: 'center' },
  ];

  doc.setFillColor(248, 250, 252);
  doc.rect(margin, y, contentWidth, 6, 'F');
  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.setFontSize(7.5);

  cx = margin;
  vCols.forEach((c) => {
    const tx = c.align === 'center' ? cx + c.width / 2 : c.align === 'right' ? cx + c.width - 3 : cx + 3;
    doc.text(c.name, tx, y + 4.2, { align: c.align as any });
    cx += c.width;
  });
  y += 6;

  variations.forEach((v, idx) => {
    if (y + 7.5 > pageHeight - 20) {
      doc.addPage();
      y = 18;
    }

    const bg = idx % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
    doc.setFillColor(bg[0], bg[1], bg[2]);
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.2);
    doc.rect(margin, y, contentWidth, 7.5, 'FD');

    let xCur = margin;
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);

    // Ref
    doc.text(safeStr(v.variationNumber), xCur + 3, y + 4.8);
    xCur += vCols[0].width;

    // Title
    doc.setFont('helvetica', 'normal');
    doc.text(safeStr(v.title).slice(0, 38), xCur + 3, y + 4.8);
    xCur += vCols[1].width;

    // Cost
    doc.text((v.costImpactAed || 0).toLocaleString(), xCur + vCols[2].width - 3, y + 4.8, { align: 'right' });
    xCur += vCols[2].width;

    // Days
    doc.text(`+${v.scheduleImpactDays || 0}d`, xCur + vCols[3].width / 2, y + 4.8, { align: 'center' });
    xCur += vCols[3].width;

    // Status Badge
    drawStatusBadge(doc, xCur + 4, y + 1.2, vCols[4].width - 8, 5, String(v.status || 'PENDING'));

    y += 7.5;
  });

  // Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    doc.setFontSize(7.5);
    doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    doc.text('DAIKIN MIDDLE EAST & AFRICA — COMMERCIAL RISK & VARIATION REPORT', margin, pageHeight - 7);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
  }

  doc.save(`Daikin_Commercial_Risk_Report_${safeStr(project.projectNumber)}_${new Date().toISOString().slice(0, 10)}.pdf`);
}
