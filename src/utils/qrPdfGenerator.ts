import { jsPDF } from 'jspdf';
import { Project, HvacEquipment } from '../types';

export function generateEquipmentQrPdf(
  project: Project,
  equipmentList: HvacEquipment[] = [],
  qrDataUrls: Record<string, string> = {}
) {
  if (!project || !equipmentList || equipmentList.length === 0) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 10;

  // Colors
  const daikinBlue = [0, 145, 212]; // #0091D4
  const darkNavy = [15, 23, 42]; // Slate 900
  const cardBg = [255, 255, 255];
  const borderGray = [203, 213, 225]; // Slate 300
  const textDark = [30, 41, 59];
  const textMuted = [100, 116, 139];

  // Grid Layout Params: 2 cols x 3 rows = 6 tags per A4 page
  const cols = 2;
  const rows = 3;
  const itemsPerPage = cols * rows;

  const availableWidth = pageWidth - (margin * 2); // 190mm
  const cardGapX = 6;
  const cardWidth = (availableWidth - cardGapX) / cols; // 92mm

  const headerHeight = 22;
  const footerHeight = 12;
  const startY = margin + headerHeight;
  const availableHeight = pageHeight - startY - margin - footerHeight; // ~243mm
  const cardGapY = 6;
  const cardHeight = (availableHeight - (cardGapY * (rows - 1))) / rows; // ~77mm

  const safeProjName = String(project.projectName || 'Daikin Project');
  const safeProjNumber = String(project.projectNumber || 'REF');

  const drawHeader = (pageNum: number, totalPages: number) => {
    doc.setFillColor(daikinBlue[0], daikinBlue[1], daikinBlue[2]);
    doc.rect(0, 0, pageWidth, 18, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('DAIKIN MIDDLE EAST & AFRICA', margin, 11);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('OFFICIAL HVAC EQUIPMENT QR ASSET TAGS', margin, 15.5);

    const projText = `Project: ${safeProjName} (${safeProjNumber})`;
    const subText = `Generated: ${new Date().toLocaleDateString('en-GB')} | Page ${pageNum} of ${totalPages}`;
    
    doc.text(projText.substring(0, 45), pageWidth - margin, 11, { align: 'right' });
    doc.text(subText, pageWidth - margin, 15.5, { align: 'right' });
  };

  const drawFooter = () => {
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 10, pageWidth - margin, pageHeight - 10);

    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    doc.text(
      'Daikin Enterprise HVAC Project Asset Management & Site QR Labeling System',
      margin,
      pageHeight - 6
    );
    doc.text(
      `Confidential Property of Daikin MEA • Ref: ${safeProjNumber}`,
      pageWidth - margin,
      pageHeight - 6,
      { align: 'right' }
    );
  };

  const totalPages = Math.ceil(equipmentList.length / itemsPerPage) || 1;

  equipmentList.forEach((eq, index) => {
    const pageIndex = Math.floor(index / itemsPerPage);
    const itemIndexOnPage = index % itemsPerPage;

    if (itemIndexOnPage === 0) {
      if (index > 0) doc.addPage();
      drawHeader(pageIndex + 1, totalPages);
      drawFooter();
    }

    const col = itemIndexOnPage % cols;
    const row = Math.floor(itemIndexOnPage / cols);

    const x = margin + col * (cardWidth + cardGapX);
    const y = startY + row * (cardHeight + cardGapY);

    // Card Outer Box
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setFillColor(cardBg[0], cardBg[1], cardBg[2]);
    doc.setLineWidth(0.4);
    doc.roundedRect(x, y, cardWidth, cardHeight, 2, 2, 'FD');

    // Card Top Header Strip
    doc.setFillColor(daikinBlue[0], daikinBlue[1], daikinBlue[2]);
    doc.rect(x, y, cardWidth, 8, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(`DAIKIN HVAC ASSET • ${String(eq.category || 'EQUIPMENT')}`, x + 3, y + 5.5);

    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text(`TAG: ${String(eq.tagNo || '—')}`, x + cardWidth - 25, y + 5.5);

    // QR Code Image
    const qrSize = 34; // 34mm x 34mm
    const qrX = x + 3;
    const qrY = y + 11;

    const qrDataUrl = qrDataUrls[eq.id];
    if (qrDataUrl) {
      try {
        doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
      } catch {
        doc.rect(qrX, qrY, qrSize, qrSize);
        doc.setFontSize(6);
        doc.text('QR CODE', qrX + 8, qrY + 18);
      }
    } else {
      doc.rect(qrX, qrY, qrSize, qrSize);
    }

    // Equipment Details Column (Right of QR code)
    const textX = qrX + qrSize + 4;
    let textY = y + 13;

    // Tag No (Large)
    doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(String(eq.tagNo || 'TAG'), textX, textY);
    textY += 4.5;

    // Category / Model
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(daikinBlue[0], daikinBlue[1], daikinBlue[2]);
    doc.text(`${String(eq.category || 'HVAC')} | ${String(eq.modelNumber || 'Model')}`, textX, textY);
    textY += 4;

    // Serial Number (if available)
    if (eq.serialNumber) {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
      doc.text(`S/N: ${String(eq.serialNumber)}`, textX, textY);
      textY += 3.5;
    }

    // Location / Area
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.text(`Location: ${String(eq.locationArea || 'On Site')}`, textX, textY);
    textY += 3.5;

    // Status
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
    doc.text(`Status: ${String(eq.status || 'ORDERED').replace(/_/g, ' ')}`, textX, textY);
    textY += 3.5;

    // Dates if available
    if (eq.commissioningDate) {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
      doc.text(`Comm. Date: ${String(eq.commissioningDate)}`, textX, textY);
      textY += 3.5;
    }

    // Card Footer Strip inside Card
    const cardFooterY = y + cardHeight - 6;
    doc.setFillColor(241, 245, 249); // Slate 100
    doc.rect(x, cardFooterY, cardWidth, 6, 'F');

    doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.text(
      'SCAN FOR LIVE COMMISSIONING STATUS & TECHNICAL DATA',
      x + 3,
      cardFooterY + 4
    );
  });

  const sanitizedFileName = safeProjName.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`${sanitizedFileName}_HVAC_Equipment_QRCodes.pdf`);
}

/**
 * Service Utility to compile selected HVAC equipment details, specifications,
 * commissioning verification steps, and QR codes into formatted A4 Commissioning Checklist PDFs.
 */
export function generateBulkCommissioningChecklistPdf(
  project: Project,
  equipmentList: HvacEquipment[] = [],
  qrDataUrls: Record<string, string> = {}
) {
  if (!project || !equipmentList || equipmentList.length === 0) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 12;

  // Color Palette
  const daikinBlue = [0, 145, 212];
  const darkNavy = [15, 23, 42];
  const lightBg = [248, 250, 252];
  const borderGray = [203, 213, 225];
  const textDark = [30, 41, 59];
  const textMuted = [100, 116, 139];

  const safeProjName = String(project.projectName || 'Daikin Project');
  const safeProjNumber = String(project.projectNumber || 'REF');

  equipmentList.forEach((eq, index) => {
    if (index > 0) doc.addPage();

    // 1. Top Brand Header
    doc.setFillColor(daikinBlue[0], daikinBlue[1], daikinBlue[2]);
    doc.rect(0, 0, pageWidth, 20, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('DAIKIN MIDDLE EAST & AFRICA', margin, 11);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('OFFICIAL FIELD COMMISSIONING CHECKLIST & ASSET PROTOCOL', margin, 16);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(`PROJECT: ${safeProjName.toUpperCase()}`, pageWidth - margin, 11, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`Ref No: ${safeProjNumber} | Date: ${new Date().toLocaleDateString('en-GB')}`, pageWidth - margin, 16, { align: 'right' });

    let y = 26;

    // 2. Equipment Header Card with QR Code Box
    doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.4);
    doc.roundedRect(margin, y, pageWidth - (margin * 2), 40, 2, 2, 'FD');

    // QR Code Image (Left side of card)
    const qrSize = 34;
    const qrX = margin + 3;
    const qrY = y + 3;

    const qrDataUrl = qrDataUrls[eq.id];
    if (qrDataUrl) {
      try {
        doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
      } catch {
        doc.rect(qrX, qrY, qrSize, qrSize);
        doc.setFontSize(6);
        doc.text('QR CODE', qrX + 8, qrY + 18);
      }
    } else {
      doc.rect(qrX, qrY, qrSize, qrSize);
    }

    // Equipment Primary Specs (Right of QR)
    const specX = qrX + qrSize + 5;
    let specY = y + 7;

    doc.setTextColor(darkNavy[0], darkNavy[1], darkNavy[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`EQUIPMENT TAG: ${String(eq.tagNo || 'TAG')}`, specX, specY);

    specY += 5;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(daikinBlue[0], daikinBlue[1], daikinBlue[2]);
    doc.text(`Category: ${String(eq.category || 'HVAC')}  |  Model: ${String(eq.modelNumber || 'Model')}`, specX, specY);

    specY += 5;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.setFontSize(8.5);
    doc.text(`Serial Number: ${String(eq.serialNumber || 'N/A')}`, specX, specY);
    doc.text(`Location / Area: ${String(eq.locationArea || 'On Site')}`, specX + 70, specY);

    specY += 5;
    doc.text(`Current Status: ${String(eq.status || 'ORDERED').replace(/_/g, ' ')}`, specX, specY);
    doc.text(`Installation Date: ${String(eq.installationDate || 'Pending')}`, specX + 70, specY);

    specY += 5;
    doc.text(`System Type: Daikin Direct Expansion / Chilled Water`, specX, specY);
    doc.text(`Consultant: ${String(project.consultant || 'Daikin Engineering')}`, specX + 70, specY);

    y += 45;

    // 3. Pre-Commissioning Inspection Section Header
    doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
    doc.rect(margin, y, pageWidth - (margin * 2), 6, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('1. PRE-COMMISSIONING & MECHANICAL INSPECTION CHECKLIST', margin + 3, y + 4.2);

    y += 8;

    // Inspection Items Grid Table
    const preCommItems = [
      'Equipment mounted level on anti-vibration isolators/pads',
      'Electrical power connected & phase rotation verified',
      'Chilled water / refrigerant piping leak-tested & pressure held',
      'Ductwork connections tight & dampers set to design position',
      'Condensate drain line trapped and gravity flow confirmed',
      'Filters clean, undamaged, and correctly seated',
      'Control wiring connected to BMS / DIII-Net central controller',
      'Brank/Safety cutouts, high/low pressure switches operational',
    ];

    doc.setFontSize(8);
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.2);

    preCommItems.forEach((item, i) => {
      const itemY = y + (i * 6);
      doc.rect(margin + 2, itemY - 3.5, 4, 4);
      doc.setFont('helvetica', 'normal');
      doc.text(item, margin + 9, itemY);
      
      doc.setFont('helvetica', 'bold');
      doc.text('[ PASS ]   [ FAIL ]   [ N/A ]', pageWidth - margin - 42, itemY);

      doc.line(margin, itemY + 1.5, pageWidth - margin, itemY + 1.5);
    });

    y += (preCommItems.length * 6) + 5;

    // 4. Testing, Adjusting & Balancing (TAB) Parameters Section Header
    doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
    doc.rect(margin, y, pageWidth - (margin * 2), 6, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('2. OPERATIONAL & TAB (TESTING, ADJUSTING & BALANCING) DATA', margin + 3, y + 4.2);

    y += 8;

    // TAB Data Table Header
    doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
    doc.rect(margin, y - 2, pageWidth - (margin * 2), 6, 'F');
    doc.setTextColor(textDark[0], textDark[1], textDark[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('PARAMETER / TEST POINT', margin + 3, y + 2);
    doc.text('DESIGN VALUE', margin + 75, y + 2);
    doc.text('ACTUAL MEASURED', margin + 115, y + 2);
    doc.text('STATUS / REMARKS', margin + 155, y + 2);

    y += 6;

    const tabRows = [
      { param: 'Supply Voltage (L1-L2 / L2-L3 / L3-L1)', design: '400V ± 10%', actual: '____ V' },
      { param: 'Running Amperage (FLA)', design: 'Per Nameplate', actual: '____ A' },
      { param: 'Chilled Water Supply / Return Temp', design: '7.0°C / 12.0°C', actual: '____ °C' },
      { param: 'Airflow Rate (CFM / L/s)', design: 'Design CFM', actual: '____ CFM' },
      { param: 'External Static Pressure (ESP)', design: 'Design Pa', actual: '____ Pa' },
      { param: 'Suction / Discharge Pressure', design: 'Design Bar', actual: '____ Bar' },
    ];

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);

    tabRows.forEach((row, i) => {
      const rowY = y + (i * 6);
      doc.text(row.param, margin + 3, rowY);
      doc.text(row.design, margin + 75, rowY);
      doc.text(row.actual, margin + 115, rowY);
      doc.text('[  ] OK    [  ] RE-CHECK', margin + 155, rowY);

      doc.line(margin, rowY + 1.5, pageWidth - margin, rowY + 1.5);
    });

    y += (tabRows.length * 6) + 6;

    // 5. Notes & Defect Punch List Box
    doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
    doc.rect(margin, y, pageWidth - (margin * 2), 6, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('3. SITE ENGINEER NOTES & REMARKS / DEFECT PUNCH LIST', margin + 3, y + 4.2);

    y += 8;
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
    doc.rect(margin, y, pageWidth - (margin * 2), 18, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    doc.text('Note any minor site observations, noise levels, filter replacements, or balancing adjustments required:', margin + 3, y + 4);

    y += 24;

    // 6. Sign-off & Approval Section
    doc.setFillColor(darkNavy[0], darkNavy[1], darkNavy[2]);
    doc.rect(margin, y, pageWidth - (margin * 2), 6, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('4. FORMAL COMMISSIONING WITNESS & SIGN-OFF APPROVAL', margin + 3, y + 4.2);

    y += 9;

    const colWidth = (pageWidth - (margin * 2) - 8) / 3;

    // 3 Sign-off Columns
    const signers = [
      { title: 'DAIKIN COMMISSIONING ENGINEER', name: 'Eng. ' },
      { title: 'MEP CONTRACTOR REPRESENTATIVE', name: 'Eng. ' },
      { title: 'CONSULTANT INSPECTOR', name: 'Eng. ' },
    ];

    signers.forEach((s, idx) => {
      const boxX = margin + idx * (colWidth + 4);
      doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
      doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
      doc.roundedRect(boxX, y, colWidth, 24, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(daikinBlue[0], daikinBlue[1], daikinBlue[2]);
      doc.text(s.title, boxX + 2, y + 4.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(textDark[0], textDark[1], textDark[2]);
      doc.text(`Name: ${s.name}_________________`, boxX + 2, y + 9.5);
      doc.text('Signature: ______________________', boxX + 2, y + 14.5);
      doc.text('Date: ____ / ____ / 2026', boxX + 2, y + 19.5);
    });

    // 7. Footer line
    doc.setDrawColor(borderGray[0], borderGray[1], borderGray[2]);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 10, pageWidth - margin, pageHeight - 10);

    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    doc.text(
      'Daikin Middle East & Africa • Official Site Commissioning & QA Protocol Document',
      margin,
      pageHeight - 6
    );
    doc.text(
      `Scan QR Code on unit or visit site portal to register digital verification`,
      pageWidth - margin - 80,
      pageHeight - 6
    );
  });

  const sanitizedFileName = safeProjName.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`${sanitizedFileName}_Bulk_Commissioning_Checklists.pdf`);
}
