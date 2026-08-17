import ExcelJS from 'exceljs';
import { Project, SubmissionDocument, SubmissionCategory } from '../types';

/**
 * Generates an executive Daikin styled multi-sheet Document Control & Submissions Register Excel workbook.
 */
export async function generateSubmissionRegisterExcel(
  project: Project,
  documents: SubmissionDocument[]
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Daikin Document Control & Quality Center';
  workbook.lastModifiedBy = 'Daikin Execution & Engineering Team';
  workbook.created = new Date();
  workbook.modified = new Date();

  // Branding Color Palette
  const DAIKIN_BLUE = 'FF0091D4';
  const DARK_NAVY = 'FF0F172A';
  const HEADER_FILL = 'FFF1F5F9';
  const BORDER_COLOR = 'FFCBD5E1';

  // Status Styling Fills & Text
  const STATUS_STYLES: Record<string, { fill: string; fontColor: string }> = {
    APPROVED: { fill: 'FFDCFCE7', fontColor: 'FF166534' },
    APPROVED_WITH_COMMENTS: { fill: 'FFD1FAE5', fontColor: 'FF065F46' },
    UNDER_REVIEW: { fill: 'FFFEF3C7', fontColor: 'FF92400E' },
    PENDING: { fill: 'FFFEF9C3', fontColor: 'FF854D0E' },
    RESUBMISSION_REQUIRED: { fill: 'FFFEE2E2', fontColor: 'FF991B1B' },
    REJECTED: { fill: 'FFFEE2E2', fontColor: 'FF991B1B' },
    HOLD: { fill: 'FFF3E8FF', fontColor: 'FF6B21A8' },
    CLOSED: { fill: 'FFE0E7FF', fontColor: 'FF3730A3' },
    NOT_SUBMITTED: { fill: 'FFF1F5F9', fontColor: 'FF475569' },
  };

  const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: BORDER_COLOR } },
    left: { style: 'thin', color: { argb: BORDER_COLOR } },
    bottom: { style: 'thin', color: { argb: BORDER_COLOR } },
    right: { style: 'thin', color: { argb: BORDER_COLOR } },
  };

  // =========================================================================
  // SHEET 1: MASTER SUBMISSION & DOCUMENT REGISTER
  // =========================================================================
  const masterSheet = workbook.addWorksheet('Master Submissions Register', {
    views: [{ showGridLines: true, state: 'frozen', ySplit: 5 }],
  });

  // Header Banner
  masterSheet.mergeCells('A1:L1');
  const titleCell = masterSheet.getCell('A1');
  titleCell.value = 'DAIKIN MIDDLE EAST & AFRICA — SUBMISSIONS & DOCUMENT CONTROL REGISTER';
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DAIKIN_BLUE } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  masterSheet.getRow(1).height = 30;

  // Project Info Subheading
  masterSheet.mergeCells('A2:L2');
  const subCell = masterSheet.getCell('A2');
  subCell.value = `Project: ${project.projectName}  |  Ref: ${project.sorNumber || project.projectNumber}  |  Client: ${project.client}  |  In-Charge: ${project.ownerName || project.inCharge || 'Yahia Hamdieh'}  |  Exported: ${new Date().toLocaleDateString('en-GB')}`;
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFFFFFFF' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DARK_NAVY } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  masterSheet.getRow(2).height = 22;

  // KPI Summary Bar
  masterSheet.mergeCells('A3:L3');
  const kpiCell = masterSheet.getCell('A3');
  const total = documents.length;
  const approved = documents.filter(d => d.currentStatus === 'APPROVED' || d.currentStatus === 'APPROVED_WITH_COMMENTS' || d.currentStatus === 'CLOSED').length;
  const underReview = documents.filter(d => d.currentStatus === 'UNDER_REVIEW' || d.currentStatus === 'PENDING').length;
  const rejected = documents.filter(d => d.currentStatus === 'REJECTED' || d.currentStatus === 'RESUBMISSION_REQUIRED').length;
  const approvalRate = total > 0 ? Math.round((approved / total) * 100) : 0;

  kpiCell.value = `TOTAL LOGGED: ${total}   |   APPROVED / CLOSED: ${approved} (${approvalRate}%)   |   UNDER REVIEW: ${underReview}   |   REJECTED / RESUBMIT: ${rejected}`;
  kpiCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
  kpiCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
  kpiCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  masterSheet.getRow(3).height = 20;

  masterSheet.addRow([]); // Blank spacer

  // Table Headers
  const tableHeaders = [
    'S.N.',
    'Category',
    'Reference No.',
    'Discipline',
    'Item / Description of Submittal',
    'Current Rev',
    'First Submitted',
    'Latest Submission',
    'Consultant Reply Date',
    'Days Pending',
    'Status',
    'Actual Status & Remarks',
  ];

  const headerRow = masterSheet.addRow(tableHeaders);
  headerRow.height = 26;
  headerRow.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = thinBorder;
  });

  // Table Data Rows
  documents.forEach((doc, idx) => {
    const statusKey = String(doc.currentStatus || 'PENDING').toUpperCase();
    const style = STATUS_STYLES[statusKey] || { fill: 'FFF1F5F9', fontColor: 'FF334155' };

    const row = masterSheet.addRow([
      doc.sn || idx + 1,
      doc.category,
      doc.referenceNumber,
      doc.discipline || 'HVAC',
      doc.item,
      doc.currentRevision || 'Rev.00',
      doc.firstSubmissionDate || '-',
      doc.latestSubmissionDate || '-',
      doc.latestReplyDate || '-',
      doc.daysPending !== undefined ? doc.daysPending : '-',
      doc.currentStatus.replace(/_/g, ' '),
      `${doc.actualStatus ? `[${doc.actualStatus}] ` : ''}${doc.remarks || ''}`,
    ]);

    row.height = 22;
    row.eachCell((cell, colNum) => {
      cell.border = thinBorder;
      cell.font = { name: 'Calibri', size: 9 };
      if (colNum === 1 || colNum === 6 || colNum === 7 || colNum === 8 || colNum === 9 || colNum === 10) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else if (colNum === 2 || colNum === 3 || colNum === 4) {
        cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
      } else if (colNum === 11) {
        // Status Column with Color Pill
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: style.fill } };
        cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: style.fontColor } };
      } else {
        cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
      }
    });
  });

  // Column Widths
  masterSheet.columns = [
    { width: 8 },  // S.N.
    { width: 18 }, // Category
    { width: 22 }, // Ref No
    { width: 14 }, // Discipline
    { width: 44 }, // Description
    { width: 14 }, // Rev
    { width: 16 }, // First Sub Date
    { width: 16 }, // Latest Sub Date
    { width: 18 }, // Reply Date
    { width: 14 }, // Days Pending
    { width: 22 }, // Status
    { width: 42 }, // Remarks
  ];

  // =========================================================================
  // SHEET 2: REVISION AUDIT TRAIL (ALL REVISIONS)
  // =========================================================================
  const revSheet = workbook.addWorksheet('Revision Audit Trail', {
    views: [{ showGridLines: true, state: 'frozen', ySplit: 4 }],
  });

  revSheet.mergeCells('A1:J1');
  const revTitle = revSheet.getCell('A1');
  revTitle.value = 'DAIKIN MEA — SUBMISSION REVISION HISTORY & CONSULTANT RESPONSES';
  revTitle.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  revTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DAIKIN_BLUE } };
  revTitle.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  revSheet.getRow(1).height = 28;

  revSheet.mergeCells('A2:J2');
  const revSub = revSheet.getCell('A2');
  revSub.value = `Project: ${project.projectName} (${project.projectNumber})  |  Historical Revision Entries Log`;
  revSub.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFFFFFFF' } };
  revSub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: DARK_NAVY } };
  revSub.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  revSheet.getRow(2).height = 20;

  revSheet.addRow([]); // Blank spacer

  const revHeaders = [
    'Ref Number',
    'Category',
    'Item Description',
    'Revision',
    'Sub No.',
    'Submission Date',
    'Consultant Reply Date',
    'Status Outcome',
    'Consultant Technical Comments',
    'Submitted By',
  ];

  const revHeaderRow = revSheet.addRow(revHeaders);
  revHeaderRow.height = 24;
  revHeaderRow.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E293B' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = thinBorder;
  });

  documents.forEach((doc) => {
    (doc.revisions || []).forEach((rev) => {
      const statusKey = String(rev.status || 'PENDING').toUpperCase();
      const style = STATUS_STYLES[statusKey] || { fill: 'FFF1F5F9', fontColor: 'FF334155' };

      const rRow = revSheet.addRow([
        doc.referenceNumber,
        doc.category,
        doc.item,
        rev.revisionNumber || 'Rev.00',
        rev.submissionNumber || 1,
        rev.submissionDate || '-',
        rev.replyDate || '-',
        (rev.actualStatus || rev.status).replace(/_/g, ' '),
        rev.consultantComments || '-',
        rev.submittedBy || doc.createdBy || 'Yahia Hamdieh',
      ]);

      rRow.height = 22;
      rRow.eachCell((cell, colNum) => {
        cell.border = thinBorder;
        cell.font = { name: 'Calibri', size: 9 };
        if (colNum === 4 || colNum === 5 || colNum === 6 || colNum === 7) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        } else if (colNum === 8) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: style.fill } };
          cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: style.fontColor } };
        } else {
          cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
        }
      });
    });
  });

  revSheet.columns = [
    { width: 22 }, // Ref No
    { width: 18 }, // Category
    { width: 36 }, // Item
    { width: 12 }, // Rev
    { width: 10 }, // Sub No
    { width: 16 }, // Sub Date
    { width: 18 }, // Reply Date
    { width: 22 }, // Status
    { width: 44 }, // Consultant Comments
    { width: 18 }, // Submitted by
  ];

  // =========================================================================
  // EXPORT FILE DOWNLOAD TRIGGER
  // =========================================================================
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  const safeProjectName = project.projectName.replace(/[^a-zA-Z0-9_-]/g, '_');
  anchor.download = `Daikin_Document_Control_Register_${safeProjectName}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  anchor.click();
  window.URL.revokeObjectURL(url);
}
