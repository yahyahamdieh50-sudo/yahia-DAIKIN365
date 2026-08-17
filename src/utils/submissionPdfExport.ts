import { jsPDF } from 'jspdf';
import { Project, SubmissionDocument } from '../types';

export function generateSubmissionRegisterPdf(
  project: Project,
  documents: SubmissionDocument[] = [],
  activeCategoryFilter: string = 'ALL'
) {
  if (!project) return;

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 297mm (landscape)
  const pageHeight = doc.internal.pageSize.getHeight(); // 210mm
  const margin = 12;
  const contentWidth = pageWidth - margin * 2; // 273mm

  const daikinBlue = [0, 145, 212];
  const darkNavy = [15, 23, 42];
  const textDark = [30, 41, 59];
  const textMuted = [100, 116, 139];
  const borderGray = [203, 213, 225];
  const headerFill = [241, 245, 249];

  let y = 14;

  const safeProjName = String(project.projectName || 'Daikin Project');
  const safeProjNumber = String(project.sorNumber || project.projectNumber || 'REF');

  // Header Banner
  doc.setFillColor(daikinBlue[0], daikinBlue[1], daikinBlue[2]);
  doc.rect(margin, y, contentWidth, 18, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('DAIKIN MIDDLE EAST & AFRICA', margin + 6, y + 7.5);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('ENGINEERING SUBMISSION & DOCUMENT CONTROL REGISTER', margin + 6, y + 13.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(
    `DATE: ${new Date().toLocaleDateString('en-GB')} | DOC REF: DAIKIN-DCR-${safeProjNumber}`,
    pageWidth - margin - 6,
    y + 10.5,
    { align: 'right' }
  );

  y += 22;

  // Project Info Card
  doc.setFillColor(headerFill[0], headerFill[1], headerFill[2]);
  doc.roundedRect(margin, y, contentWidth, 16, 2, 2, 'F');
  doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
  doc.setLineWidth(0.2);
  doc.roundedRect(margin, y, contentWidth, 16, 2, 2, 'D');

  doc.setTextColor(textDark[0], textDark[1], textDark[2]);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text(`Project Name:`, margin + 4, y + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`${safeProjName}`, margin + 28, y + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.text(`Client / Consultant:`, margin + 110, y + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`${String(project.client || 'Client')} / ${String(project.consultant || 'Lead Consultant')}`, margin + 144, y + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.text(`In-Charge:`, margin + 4, y + 11.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`${String(project.ownerName || project.inCharge || 'Yahia Hamdieh')}`, margin + 28, y + 11.5);

  doc.setFont('helvetica', 'bold');
  doc.text(`Filter Category:`, margin + 110, y + 11.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`${activeCategoryFilter === 'ALL' ? 'All Document Categories' : activeCategoryFilter} (${documents.length} Items)`, margin + 144, y + 11.5);

  y += 20;

  // Table Column Specifications (Total = 273mm)
  const cols = [
    { name: 'S.N.', width: 10, align: 'center' },
    { name: 'Category', width: 28, align: 'left' },
    { name: 'Reference No.', width: 34, align: 'left' },
    { name: 'Item / Submittal Title', width: 68, align: 'left' },
    { name: 'Rev', width: 12, align: 'center' },
    { name: 'First Sub.', width: 20, align: 'center' },
    { name: 'Latest Sub.', width: 20, align: 'center' },
    { name: 'Reply Date', width: 20, align: 'center' },
    { name: 'Status', width: 26, align: 'center' },
    { name: 'Actual Status / Remarks', width: 35, align: 'left' },
  ];

  // Draw Table Header
  const drawTableHeader = () => {
    doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
    doc.rect(margin, y, contentWidth, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);

    let curX = margin;
    cols.forEach((col) => {
      const textX = col.align === 'center' ? curX + col.width / 2 : curX + 2;
      doc.text(col.name, textX, y + 4.8, { align: col.align as any });
      curX += col.width;
    });
    y += 7;
  };

  drawTableHeader();

  // Table Body Rows
  documents.forEach((docItem, index) => {
    // Check if new page is needed
    if (y + 8 > pageHeight - 14) {
      doc.addPage();
      y = 14;

      // Repeat compact header on page 2+
      doc.setFillColor(daikinBlue[0], daikinBlue[1], daikinBlue[2]);
      doc.rect(margin, y, contentWidth, 8, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text(`DAIKIN MEA — DOCUMENT REGISTER: ${safeProjName.toUpperCase()}`, margin + 4, y + 5.5);
      doc.setFont('helvetica', 'normal');
      doc.text(`Ref: ${safeProjNumber} | Page ${doc.getNumberOfPages()}`, pageWidth - margin - 4, y + 5.5, { align: 'right' });
      y += 11;

      drawTableHeader();
    }

    // Row Background (Alternating)
    const isEven = index % 2 === 0;
    doc.setFillColor(isEven ? 255 : 248, isEven ? 255 : 250, isEven ? 255 : 252);
    doc.rect(margin, y, contentWidth, 7.5, 'F');

    // Bottom Border
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.1);
    doc.line(margin, y + 7.5, pageWidth - margin, y + 7.5);

    let curX = margin;
    doc.setFontSize(7);
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);

    // S.N.
    doc.setFont('helvetica', 'normal');
    doc.text(String(index + 1), curX + cols[0].width / 2, y + 5, { align: 'center' });
    curX += cols[0].width;

    // Category
    doc.text(String(docItem.category || 'General').substring(0, 18), curX + 2, y + 5);
    curX += cols[1].width;

    // Ref No
    doc.setFont('helvetica', 'bold');
    doc.text(String(docItem.referenceNumber || 'REF'), curX + 2, y + 5);
    doc.setFont('helvetica', 'normal');
    curX += cols[2].width;

    // Title
    const rawTitle = String(docItem.item || 'Document Title');
    const truncatedTitle = rawTitle.length > 42 ? rawTitle.substring(0, 40) + '...' : rawTitle;
    doc.text(truncatedTitle, curX + 2, y + 5);
    curX += cols[3].width;

    // Rev
    doc.text(String(docItem.currentRevision || 'Rev.00'), curX + cols[4].width / 2, y + 5, { align: 'center' });
    curX += cols[4].width;

    // First Sub
    doc.text(String(docItem.firstSubmissionDate || '-'), curX + cols[5].width / 2, y + 5, { align: 'center' });
    curX += cols[5].width;

    // Latest Sub
    doc.text(String(docItem.latestSubmissionDate || '-'), curX + cols[6].width / 2, y + 5, { align: 'center' });
    curX += cols[6].width;

    // Reply Date
    doc.text(String(docItem.latestReplyDate || '-'), curX + cols[7].width / 2, y + 5, { align: 'center' });
    curX += cols[7].width;

    // Status Pill
    const st = String(docItem.currentStatus || 'PENDING').toUpperCase();
    if (st.includes('APPROV') || st === 'CLOSED') {
      doc.setFillColor(220, 252, 231);
      doc.setTextColor(22, 101, 52);
    } else if (st.includes('REJECT') || st.includes('RESUBMIT')) {
      doc.setFillColor(254, 226, 226);
      doc.setTextColor(153, 27, 27);
    } else {
      doc.setFillColor(254, 243, 199);
      doc.setTextColor(146, 64, 14);
    }
    doc.roundedRect(curX + 2, y + 1.2, cols[8].width - 4, 5, 1, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    const shortStatus = st.replace(/_/g, ' ');
    doc.text(shortStatus.length > 14 ? shortStatus.substring(0, 12) + '..' : shortStatus, curX + cols[8].width / 2, y + 4.7, { align: 'center' });
    curX += cols[8].width;

    // Remarks
    doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    const remarkText = String(docItem.actualStatus || docItem.remarks || '-');
    doc.text(remarkText.length > 26 ? remarkText.substring(0, 24) + '...' : remarkText, curX + 2, y + 5);

    y += 7.5;
  });

  // Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.2);
    doc.line(margin, pageHeight - 9, pageWidth - margin, pageHeight - 9);

    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    doc.text('DAIKIN MIDDLE EAST & AFRICA — CONFIDENTIAL PROJECT EXECUTION REGISTER', margin, pageHeight - 5);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 5, { align: 'right' });
  }

  // Save PDF
  const safeFileName = safeProjName.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`Daikin_Document_Register_${safeFileName}_${new Date().toISOString().slice(0, 10)}.pdf`);
}
