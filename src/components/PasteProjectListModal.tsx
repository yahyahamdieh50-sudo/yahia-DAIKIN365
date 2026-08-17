import React, { useState, useRef, useMemo } from 'react';
import { Project, User, ProjectMember } from '../types';
import { INITIAL_USERS } from '../data/initialData';
import {
  ColumnMappingDefinition,
  AVAILABLE_FIELDS,
  ParsedWorksheet,
  ParsedImportRow,
  parseExcelFile,
  parseCsvFile,
  parsePastedExcelText,
  processImportMatrix,
  downloadSampleExcelTemplate,
} from '../utils/excelImportUtils';
import {
  X,
  Upload,
  FileSpreadsheet,
  FileText,
  Clipboard,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Sparkles,
  UserCheck,
  ArrowRight,
  RefreshCw,
  Search,
  Filter,
  Download,
  Check,
  ChevronRight,
  Layers,
  ArrowUpRight,
  Info,
  SlidersHorizontal,
  FolderPlus,
  ShieldCheck,
  Eye,
  Edit3,
  Users,
} from 'lucide-react';

interface PasteProjectListModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  allUsers?: User[];
  existingProjects: Project[];
  onImportProjects: (importedProjects: Partial<Project>[], options?: { duplicateAction: string }) => Promise<void> | void;
}

type InputMethod = 'EXCEL_FILE' | 'CSV_FILE' | 'PASTE_TEXT';
type ImportStep = 'INPUT' | 'MAP_AND_PREVIEW' | 'CONFIRMING';

export function PasteProjectListModal({
  isOpen,
  onClose,
  currentUser,
  allUsers = INITIAL_USERS,
  existingProjects,
  onImportProjects,
}: PasteProjectListModalProps) {
  // Navigation & Step State
  const [inputMethod, setInputMethod] = useState<InputMethod>('EXCEL_FILE');
  const [step, setStep] = useState<ImportStep>('INPUT');
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // File & Sheet State
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [availableSheets, setAvailableSheets] = useState<ParsedWorksheet[]>([]);
  const [selectedSheetIndex, setSelectedSheetIndex] = useState<number>(0);
  const [pastedText, setPastedText] = useState<string>('');
  const [hasHeaders, setHasHeaders] = useState<boolean>(true);

  // Column Mappings State: headerName -> fieldKey
  const [columnMappings, setColumnMappings] = useState<Record<string, string>>({});

  // Assignment & Duplicate Strategy Settings
  const [assignStrategy, setAssignStrategy] = useState<'AUTO' | 'ME' | 'USER' | 'UNASSIGNED'>('AUTO');
  const [designatedUserId, setDesignatedUserId] = useState<string>(currentUser.id);
  const [duplicateStrategy, setDuplicateStrategy] = useState<'UPDATE' | 'SKIP' | 'CREATE_NEW'>('UPDATE');

  // Preview Filter, Search, and Column Mode
  const [previewFilter, setPreviewFilter] = useState<'ALL' | 'NEW' | 'UPDATE' | 'WARNING' | 'ERROR'>('ALL');
  const [previewSearch, setPreviewSearch] = useState<string>('');
  const [selectedDiffRow, setSelectedDiffRow] = useState<ParsedImportRow | null>(null);
  const [showMappingDrawer, setShowMappingDrawer] = useState<boolean>(false);
  const [tableViewMode, setTableViewMode] = useState<'STANDARD' | 'FULL_HVAC'>('STANDARD');

  // File Input Ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentSheet: ParsedWorksheet | undefined = availableSheets[selectedSheetIndex];

  // Process rows whenever sheet, mappings, assignment strategy, or users change
  const processedRows: ParsedImportRow[] = useMemo(() => {
    if (!currentSheet || !currentSheet.headers || !currentSheet.dataMatrix) return [];
    return processImportMatrix(
      currentSheet.headers,
      currentSheet.dataMatrix,
      columnMappings,
      existingProjects,
      allUsers,
      currentUser,
      assignStrategy,
      designatedUserId
    );
  }, [currentSheet, columnMappings, existingProjects, allUsers, currentUser, assignStrategy, designatedUserId]);

  // Summary Metrics & Engineer Distribution
  const metrics = useMemo(() => {
    const total = processedRows.length;
    const included = processedRows.filter((r) => r.isIncluded);
    const validCount = processedRows.filter((r) => r.validationStatus === 'VALID' || r.validationStatus === 'WARNING').length;
    const newCount = included.filter((r) => r.duplicateType === 'NEW').length;
    const updateCount = included.filter((r) => r.duplicateType === 'UPDATE_EXISTING').length;
    const possibleDuplicatesCount = processedRows.filter((r) => r.duplicateType === 'UPDATE_EXISTING' || r.duplicateType === 'DUPLICATE_IN_FILE').length;
    const missingOwnersCount = included.filter((r) => !r.resolvedOwner && !r.mappedProject.inCharge).length;
    const warningCount = included.filter((r) => r.validationStatus === 'WARNING').length;
    const errorCount = processedRows.filter((r) => r.validationStatus === 'ERROR').length;
    const totalValAed = included.reduce((acc, r) => acc + (r.mappedProject.commercialValueAed || 0), 0);

    // Engineer Breakdown
    const engineerCounts: Record<string, number> = {
      Yahia: 0,
      Munawar: 0,
      Syed: 0,
      Vaisakh: 0,
      Nasr: 0,
      Unassigned: 0,
    };

    included.forEach((r) => {
      const ownerName = (r.resolvedOwner?.name || r.mappedProject.inCharge || r.mappedProject.ownerName || '').toLowerCase();
      if (ownerName.includes('yahia')) {
        engineerCounts.Yahia = (engineerCounts.Yahia || 0) + 1;
      } else if (ownerName.includes('munaw') || ownerName.includes('thayyil')) {
        engineerCounts.Munawar = (engineerCounts.Munawar || 0) + 1;
      } else if (ownerName.includes('syed') || ownerName.includes('nawed')) {
        engineerCounts.Syed = (engineerCounts.Syed || 0) + 1;
      } else if (ownerName.includes('vaisakh') || ownerName.includes('hariharan')) {
        engineerCounts.Vaisakh = (engineerCounts.Vaisakh || 0) + 1;
      } else if (ownerName.includes('nasr') || ownerName.includes('ammari')) {
        engineerCounts.Nasr = (engineerCounts.Nasr || 0) + 1;
      } else {
        engineerCounts.Unassigned = (engineerCounts.Unassigned || 0) + 1;
      }
    });

    return {
      total,
      validCount,
      includedCount: included.length,
      newCount,
      updateCount,
      possibleDuplicatesCount,
      missingOwnersCount,
      warningCount,
      errorCount,
      totalValAed,
      engineerCounts,
    };
  }, [processedRows]);

  // Handle Excel File Drop / Selection
  const handleExcelFileUpload = async (file: File) => {
    setIsProcessingFile(true);
    setErrorMessage(null);
    try {
      const result = await parseExcelFile(file);
      setUploadedFileName(file.name);
      setAvailableSheets(result.sheets);
      setSelectedSheetIndex(0);
      setColumnMappings(result.sheets[0].autoMappings);
      setStep('MAP_AND_PREVIEW');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to parse Excel file.');
    } finally {
      setIsProcessingFile(false);
    }
  };

  // Handle CSV File Drop / Selection
  const handleCsvFileUpload = async (file: File) => {
    setIsProcessingFile(true);
    setErrorMessage(null);
    try {
      const result = await parseCsvFile(file);
      setUploadedFileName(file.name);
      setAvailableSheets(result.sheets);
      setSelectedSheetIndex(0);
      setColumnMappings(result.sheets[0].autoMappings);
      setStep('MAP_AND_PREVIEW');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to parse CSV file.');
    } finally {
      setIsProcessingFile(false);
    }
  };

  // Handle Pasted Text Parsing
  const handlePastedTextParse = () => {
    if (!pastedText.trim()) return;
    setIsProcessingFile(true);
    setErrorMessage(null);
    try {
      const result = parsePastedExcelText(pastedText, hasHeaders);
      setUploadedFileName('Pasted Clipboard Content');
      setAvailableSheets(result.sheets);
      setSelectedSheetIndex(0);
      setColumnMappings(result.sheets[0].autoMappings);
      setStep('MAP_AND_PREVIEW');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to parse pasted text.');
    } finally {
      setIsProcessingFile(false);
    }
  };

  // Switch Active Worksheet in Multi-Sheet Excel
  const handleSelectSheet = (idx: number) => {
    setSelectedSheetIndex(idx);
    if (availableSheets[idx]) {
      setColumnMappings(availableSheets[idx].autoMappings);
    }
  };

  // Update Individual Column Mapping
  const handleUpdateMapping = (header: string, fieldKey: string) => {
    setColumnMappings((prev) => ({
      ...prev,
      [header]: fieldKey,
    }));
  };

  // Confirm and Execute Import
  const handleExecuteImport = async () => {
    const includedRows = processedRows.filter((r) => r.isIncluded);
    if (includedRows.length === 0) {
      setErrorMessage('No valid projects selected to import.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payloadList = includedRows.map((r) => r.mappedProject);
      await onImportProjects(payloadList, { duplicateAction: duplicateStrategy });
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred during import.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered rows for the preview table
  const displayRows = useMemo(() => {
    return processedRows.filter((r) => {
      if (previewFilter === 'NEW' && r.duplicateType !== 'NEW') return false;
      if (previewFilter === 'UPDATE' && r.duplicateType !== 'UPDATE_EXISTING') return false;
      if (previewFilter === 'WARNING' && r.validationStatus !== 'WARNING') return false;

      if (previewSearch.trim()) {
        const q = previewSearch.toLowerCase().trim();
        const p = r.mappedProject;
        const match =
          (p.projectNumber && p.projectNumber.toLowerCase().includes(q)) ||
          (p.projectName && p.projectName.toLowerCase().includes(q)) ||
          (p.location && p.location.toLowerCase().includes(q)) ||
          (p.client && p.client.toLowerCase().includes(q)) ||
          (p.inCharge && p.inCharge.toLowerCase().includes(q)) ||
          (p.ownerName && p.ownerName.toLowerCase().includes(q));
        if (!match) return false;
      }

      return true;
    });
  }, [processedRows, previewFilter, previewSearch]);

  const samplePasteText = `SOR #\tProject Name\tQuarter\tLocation\tClient\tCriticality\tProgress %\tStatus\tIn-Charge\tProject Value (AED)\tEquipment\tBlocker\tNext Action
5S49454\tAbu Dhabi Media Zone Authority Chillers\tQ3 FY26\tAbu Dhabi\ttwofour54 Media Zone\tH\t75%\tON_TRACK\tYahia Hamdieh\t840000\t2x Daikin Water-Cooled Chillers\tConsultant MIR sign-off\tConduct final joint witnessed load test
5S50912\tFujairah Mall Chiller Plant Upgrade\tQ3 FY26\tFujairah\tFujairah Real Estate\tM\t45%\tATTENTION_REQUIRED\tMunawar Ali\t450000\t3x Daikin Air-Cooled Screw Chillers\tElectrical cable pull\tIssue escalation notice to MEP contractor
5S51104\tAl Ain Hospital FAHU Replacement\tQ4 FY26\tAl Ain\tSEHA Abu Dhabi\tH\t60%\tON_TRACK\tSyed Nawed Ali\t320000\t4x Hygienic FAHU with Heat Recovery\tAcoustic attenuator approval\tSubmit revised calculation sheet
5S51220\tDubai Marina Residential VRV Refit\tQ3 FY26\tDubai\tEmaar Properties\tL\t90%\tCOMPLETED\tVaisakh Hariharan\t180000\t12x Daikin VRV IV+ Heat Recovery\tTOC invoice pending\tCollect signed completion certificate`;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/70 z-50 flex items-center justify-center p-3 sm:p-4 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full flex flex-col overflow-hidden max-h-[92vh] border border-slate-200">
        {/* MODAL HEADER */}
        <div className="px-6 py-4 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="p-2.5 bg-[#0073e6]/20 border border-blue-500/40 rounded-xl text-[#0073e6]">
              <FileSpreadsheet className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <h2 className="text-base font-bold text-white tracking-wide">
                  Project Import Center
                </h2>
                <span className="px-2.5 py-0.5 text-[10px] font-mono font-bold bg-blue-500/20 text-blue-300 rounded-full border border-blue-400/30">
                  Excel / CSV / Paste
                </span>
                {step === 'MAP_AND_PREVIEW' && (
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-500/20 text-emerald-300 rounded-full border border-emerald-500/30">
                    {metrics.includedCount} Projects Ready
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Import projects from Excel files, CSV files, or copy-paste directly. Automatically detects columns, maps user ownership, and handles duplicates.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <button
              onClick={downloadSampleExcelTemplate}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 border border-slate-700 transition-colors"
              title="Download standard Excel format template"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Download Template</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ERROR BANNER */}
        {errorMessage && (
          <div className="bg-rose-50 border-b border-rose-200 px-6 py-2.5 text-xs text-rose-800 flex items-center justify-between">
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button onClick={() => setErrorMessage(null)} className="text-rose-500 hover:text-rose-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STEP 1: INPUT SOURCE SELECTION */}
        {step === 'INPUT' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
            {/* Input Method Selector Tabs */}
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={() => setInputMethod('EXCEL_FILE')}
                className={`p-4 rounded-xl border flex flex-col items-center justify-center space-y-2 text-center transition-all ${
                  inputMethod === 'EXCEL_FILE'
                    ? 'bg-blue-50/80 border-[#0073e6] shadow-sm text-blue-950 font-bold'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100/60 font-medium'
                }`}
              >
                <div className={`p-2.5 rounded-xl ${inputMethod === 'EXCEL_FILE' ? 'bg-[#0073e6] text-white' : 'bg-slate-100 text-slate-500'}`}>
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs block font-bold">1. Upload Excel File</span>
                  <span className="text-[11px] text-slate-500 font-normal">.xlsx, .xls (Multi-sheet supported)</span>
                </div>
              </button>

              <button
                onClick={() => setInputMethod('CSV_FILE')}
                className={`p-4 rounded-xl border flex flex-col items-center justify-center space-y-2 text-center transition-all ${
                  inputMethod === 'CSV_FILE'
                    ? 'bg-blue-50/80 border-[#0073e6] shadow-sm text-blue-950 font-bold'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100/60 font-medium'
                }`}
              >
                <div className={`p-2.5 rounded-xl ${inputMethod === 'CSV_FILE' ? 'bg-[#0073e6] text-white' : 'bg-slate-100 text-slate-500'}`}>
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs block font-bold">2. Upload CSV File</span>
                  <span className="text-[11px] text-slate-500 font-normal">.csv (Comma, tab, semicolon)</span>
                </div>
              </button>

              <button
                onClick={() => setInputMethod('PASTE_TEXT')}
                className={`p-4 rounded-xl border flex flex-col items-center justify-center space-y-2 text-center transition-all ${
                  inputMethod === 'PASTE_TEXT'
                    ? 'bg-blue-50/80 border-[#0073e6] shadow-sm text-blue-950 font-bold'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100/60 font-medium'
                }`}
              >
                <div className={`p-2.5 rounded-xl ${inputMethod === 'PASTE_TEXT' ? 'bg-[#0073e6] text-white' : 'bg-slate-100 text-slate-500'}`}>
                  <Clipboard className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs block font-bold">3. Paste from Excel / Sheets</span>
                  <span className="text-[11px] text-slate-500 font-normal">Direct copy-paste from clipboard</span>
                </div>
              </button>
            </div>

            {/* TAB 1: EXCEL FILE UPLOAD */}
            {inputMethod === 'EXCEL_FILE' && (
              <div className="space-y-4">
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      handleExcelFileUpload(e.dataTransfer.files[0]);
                    }
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 hover:border-[#0073e6] rounded-2xl p-10 bg-white hover:bg-blue-50/30 transition-all cursor-pointer flex flex-col items-center justify-center text-center space-y-3 shadow-xs group"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx, .xls, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleExcelFileUpload(e.target.files[0]);
                      }
                    }}
                    className="hidden"
                  />
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 group-hover:bg-[#0073e6] group-hover:text-white text-[#0073e6] border border-blue-200 flex items-center justify-center transition-all shadow-xs">
                    {isProcessingFile ? (
                      <RefreshCw className="w-7 h-7 animate-spin" />
                    ) : (
                      <Upload className="w-7 h-7" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {isProcessingFile ? 'Parsing Excel File...' : 'Click to Upload or Drag & Drop Excel File'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Supports Microsoft Excel (.xlsx, .xls). Worksheets with project rows will be detected automatically.
                    </p>
                  </div>
                  <div className="flex items-center space-x-2 text-[11px] text-slate-400">
                    <span>Max 25MB</span>
                    <span>•</span>
                    <span>All standard HVAC & ERP formats accepted</span>
                  </div>
                </div>

                <div className="flex items-center justify-between bg-blue-50/80 border border-blue-200 rounded-xl p-4 text-xs text-blue-950">
                  <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
                    <Sparkles className="w-4 h-4 text-[#0073e6] shrink-0" />
                    <span>
                      Don't have an Excel file ready? Download our standard pre-formatted template with sample Daikin project rows.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={downloadSampleExcelTemplate}
                    className="shrink-0 px-3 py-1.5 bg-white border border-blue-300 hover:bg-blue-100 text-[#0073e6] font-bold rounded-lg text-xs transition-colors flex items-center space-x-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Excel Template</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: CSV FILE UPLOAD */}
            {inputMethod === 'CSV_FILE' && (
              <div className="space-y-4">
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      handleCsvFileUpload(e.dataTransfer.files[0]);
                    }
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 hover:border-[#0073e6] rounded-2xl p-10 bg-white hover:bg-blue-50/30 transition-all cursor-pointer flex flex-col items-center justify-center text-center space-y-3 shadow-xs group"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv, text/csv"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleCsvFileUpload(e.target.files[0]);
                      }
                    }}
                    className="hidden"
                  />
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 group-hover:bg-[#0073e6] group-hover:text-white text-[#0073e6] border border-blue-200 flex items-center justify-center transition-all shadow-xs">
                    {isProcessingFile ? (
                      <RefreshCw className="w-7 h-7 animate-spin" />
                    ) : (
                      <Upload className="w-7 h-7" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {isProcessingFile ? 'Parsing CSV File...' : 'Click to Upload or Drag & Drop CSV File'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Supports comma-separated (.csv), tab-separated, and semicolon-delimited files.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: PASTE FROM EXCEL */}
            {inputMethod === 'PASTE_TEXT' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between bg-blue-50/80 border border-blue-200 rounded-xl p-3.5 text-xs text-blue-950">
                  <div className="flex items-start space-x-2.5 rtl:space-x-reverse">
                    <Sparkles className="w-4 h-4 text-[#0073e6] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">Direct Clipboard Paste:</span>
                      Select rows in Microsoft Excel or Google Sheets, press <kbd className="px-1.5 py-0.5 bg-white border border-blue-300 rounded font-mono text-[10px]">Ctrl+C</kbd>, then paste into the box below.
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          if (navigator.clipboard && navigator.clipboard.readText) {
                            const text = await navigator.clipboard.readText();
                            if (text) {
                              setPastedText(text);
                            }
                          }
                        } catch (e) {
                          console.warn('Clipboard read permission denied or unavailable:', e);
                        }
                      }}
                      className="px-3 py-1.5 bg-[#0073e6] hover:bg-blue-600 text-white font-bold rounded-lg text-xs transition-colors flex items-center space-x-1"
                    >
                      <Clipboard className="w-3.5 h-3.5" />
                      <span>Paste from Clipboard</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPastedText(samplePasteText)}
                      className="px-3 py-1.5 bg-white border border-blue-300 hover:bg-blue-100 text-[#0073e6] font-bold rounded-lg text-xs transition-colors"
                    >
                      Load Sample Data
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Paste Excel Rows Here:
                  </label>
                  <textarea
                    rows={9}
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder={`SOR #\tProject Name\tQuarter\tLocation\tProgress %\tStatus\tIn-Charge\tProject Value (AED)\n5S49454\tAbu Dhabi Media Zone\tQ3 FY26\tAbu Dhabi\t75%\tON_TRACK\tYahia Hamdieh\t840000`}
                    className="w-full font-mono text-xs p-4 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#0073e6] focus:border-[#0073e6] outline-none transition-all shadow-inner"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center space-x-2 rtl:space-x-reverse text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasHeaders}
                      onChange={(e) => setHasHeaders(e.target.checked)}
                      className="w-4 h-4 text-[#0073e6] rounded border-slate-300 focus:ring-[#0073e6]"
                    />
                    <span>First row contains column headers (SOR #, Name, Client, In-Charge...)</span>
                  </label>

                  <button
                    disabled={!pastedText.trim() || isProcessingFile}
                    onClick={handlePastedTextParse}
                    className="px-5 py-2.5 bg-[#0073e6] hover:bg-blue-600 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/20 flex items-center space-x-2 rtl:space-x-reverse transition-all"
                  >
                    <span>Analyze & Map Columns</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* In-Charge & Ownership Setting Card (Step 1 Quick Setting) */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="flex items-center space-x-2 rtl:space-x-reverse font-bold text-xs text-slate-900">
                  <UserCheck className="w-4 h-4 text-[#0073e6]" />
                  <span>Project In-Charge / Responsibility Default for Imported Rows:</span>
                </div>
                <span className="text-[11px] text-slate-500 font-medium">Auto-assigned upon import</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <label className={`flex items-start space-x-2.5 rtl:space-x-reverse p-2.5 rounded-xl border cursor-pointer transition-all ${assignStrategy === 'AUTO' ? 'bg-blue-50/70 border-[#0073e6] text-blue-950 font-bold' : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-medium'}`}>
                  <input
                    type="radio"
                    name="step1AssignStrategy"
                    checked={assignStrategy === 'AUTO'}
                    onChange={() => setAssignStrategy('AUTO')}
                    className="text-[#0073e6] focus:ring-[#0073e6] mt-0.5"
                  />
                  <div>
                    <span className="block text-xs">Auto-Detect from In-Charge column</span>
                    <span className="text-[10px] text-slate-500 font-normal">Reads In-Charge / Engineer column from spreadsheet</span>
                  </div>
                </label>

                <label className={`flex items-start space-x-2.5 rtl:space-x-reverse p-2.5 rounded-xl border cursor-pointer transition-all ${assignStrategy === 'ME' ? 'bg-blue-50/70 border-[#0073e6] text-blue-950 font-bold' : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-medium'}`}>
                  <input
                    type="radio"
                    name="step1AssignStrategy"
                    checked={assignStrategy === 'ME'}
                    onChange={() => setAssignStrategy('ME')}
                    className="text-[#0073e6] focus:ring-[#0073e6] mt-0.5"
                  />
                  <div>
                    <span className="block text-xs">Assign all rows to {currentUser.name}</span>
                    <span className="text-[10px] text-slate-500 font-normal">Sets logged-in account as sole project manager/engineer</span>
                  </div>
                </label>

                <label className={`flex items-start space-x-2.5 rtl:space-x-reverse p-2.5 rounded-xl border cursor-pointer transition-all ${assignStrategy === 'USER' ? 'bg-blue-50/70 border-[#0073e6] text-blue-950 font-bold' : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-medium'}`}>
                  <input
                    type="radio"
                    name="step1AssignStrategy"
                    checked={assignStrategy === 'USER'}
                    onChange={() => setAssignStrategy('USER')}
                    className="text-[#0073e6] focus:ring-[#0073e6] mt-0.5"
                  />
                  <div className="w-full">
                    <span className="block text-xs">Assign all rows to selected engineer:</span>
                    <select
                      value={designatedUserId}
                      onChange={(e) => {
                        setAssignStrategy('USER');
                        setDesignatedUserId(e.target.value);
                      }}
                      className="mt-1 w-full text-[11px] p-1 bg-white border border-slate-300 rounded font-semibold text-slate-800"
                    >
                      {allUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.role})
                        </option>
                      ))}
                    </select>
                  </div>
                </label>
              </div>
            </div>

            {/* Quick 1-Click Guide Box */}
            <div className="bg-slate-900 text-white rounded-xl p-4 text-xs space-y-2 border border-slate-800">
              <div className="flex items-center space-x-2 rtl:space-x-reverse font-bold text-blue-400">
                <Sparkles className="w-4 h-4 text-[#0073e6]" />
                <span>How to paste full Excel list at once with Project In-Charge:</span>
              </div>
              <ol className="list-decimal list-inside space-y-1 text-slate-300 text-[11px] leading-relaxed">
                <li>In Microsoft Excel or Google Sheets, select all columns including header row and press <kbd className="px-1 py-0.2 bg-slate-800 border border-slate-700 rounded text-white font-mono">Ctrl+C</kbd>.</li>
                <li>Ensure your sheet has an <strong>In-Charge</strong> or <strong>Engineer</strong> column (e.g., <em>Yahia</em>, <em>Munawar</em>, <em>Syed</em>, <em>Vaisakh</em>, <em>Nasr</em>).</li>
                <li>Click <strong>Paste from Clipboard</strong> or press <kbd className="px-1 py-0.2 bg-slate-800 border border-slate-700 rounded text-white font-mono">Ctrl+V</kbd> in the box above.</li>
                <li>Click <strong>Analyze & Map Columns</strong> to review the preview matrix, then click <strong>Import Projects</strong> to load all records into your workspace at once!</li>
              </ol>
            </div>
          </div>
        )}

        {/* STEP 2: MAP & PREVIEW */}
        {step === 'MAP_AND_PREVIEW' && (
          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/50">
            {/* Top Toolbar & Summary KPI Bar (6 Exact Categories) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Rows</span>
                <span className="text-base font-extrabold text-slate-900">{metrics.total}</span>
              </div>

              <div className="bg-white p-3 rounded-xl border border-emerald-200 shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-emerald-600 block">Valid Projects</span>
                <div className="flex items-center space-x-1.5 rtl:space-x-reverse">
                  <span className="text-base font-extrabold text-emerald-700">{metrics.validCount}</span>
                  <span className="text-[10px] px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded font-semibold">
                    Ready
                  </span>
                </div>
              </div>

              <div className="bg-white p-3 rounded-xl border border-amber-200 shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-amber-600 block">Existing Projects</span>
                <div className="flex items-center space-x-1.5 rtl:space-x-reverse">
                  <span className="text-base font-extrabold text-amber-700">{metrics.updateCount}</span>
                  <span className="text-[10px] px-1.5 py-0.2 bg-amber-100 text-amber-800 rounded font-semibold">
                    Matched
                  </span>
                </div>
              </div>

              <div className="bg-white p-3 rounded-xl border border-purple-200 shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-purple-600 block">Possible Duplicates</span>
                <span className="text-base font-extrabold text-purple-800">{metrics.possibleDuplicatesCount}</span>
              </div>

              <div className="bg-white p-3 rounded-xl border border-orange-200 shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-orange-600 block">Missing Owners</span>
                <span className="text-base font-extrabold text-orange-700">{metrics.missingOwnersCount}</span>
              </div>

              <div className="bg-white p-3 rounded-xl border border-rose-200 shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-rose-600 block">Errors</span>
                <div className="flex items-center space-x-1.5 rtl:space-x-reverse">
                  <span className="text-base font-extrabold text-rose-700">{metrics.errorCount}</span>
                  {metrics.errorCount > 0 && (
                    <span className="text-[10px] px-1.5 py-0.2 bg-rose-100 text-rose-800 rounded font-semibold">
                      Needs Fix
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* ENGINEER DISTRIBUTION CONFIRMATION BANNER */}
            <div className="bg-slate-900 text-white p-3.5 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
                <div className="p-1.5 bg-blue-500/20 text-blue-400 rounded-lg">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-black tracking-wider uppercase text-slate-100 block">
                    {metrics.includedCount} PROJECTS DETECTED
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Portfolio Value: <strong className="text-white font-mono">{metrics.totalValAed.toLocaleString('en-US')} AED</strong>
                  </span>
                </div>
              </div>

              {/* Engineer Breakdown Badges */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <div className="px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-lg flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-400" />
                  <span className="font-semibold text-slate-200">Yahia:</span>
                  <span className="font-mono font-bold text-white">{metrics.engineerCounts.Yahia}</span>
                </div>
                <div className="px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-lg flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="font-semibold text-slate-200">Munawar:</span>
                  <span className="font-mono font-bold text-white">{metrics.engineerCounts.Munawar}</span>
                </div>
                <div className="px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-lg flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span className="font-semibold text-slate-200">Syed:</span>
                  <span className="font-mono font-bold text-white">{metrics.engineerCounts.Syed}</span>
                </div>
                <div className="px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-lg flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-purple-400" />
                  <span className="font-semibold text-slate-200">Vaisakh:</span>
                  <span className="font-mono font-bold text-white">{metrics.engineerCounts.Vaisakh}</span>
                </div>
                <div className="px-2.5 py-1 bg-slate-800 border border-slate-700 rounded-lg flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-400" />
                  <span className="font-semibold text-slate-200">Nasr:</span>
                  <span className="font-mono font-bold text-white">{metrics.engineerCounts.Nasr}</span>
                </div>
                {metrics.engineerCounts.Unassigned > 0 && (
                  <div className="px-2.5 py-1 bg-orange-950/80 border border-orange-700/80 text-orange-200 rounded-lg flex items-center space-x-1.5">
                    <span className="w-2 h-2 rounded-full bg-orange-400" />
                    <span className="font-semibold">Unassigned:</span>
                    <span className="font-mono font-bold text-white">{metrics.engineerCounts.Unassigned}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Sheet Selector & Quick Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
              <div className="flex items-center space-x-3 rtl:space-x-reverse">
                <div className="text-xs">
                  <span className="text-slate-500">Source: </span>
                  <span className="font-bold text-slate-800">{uploadedFileName}</span>
                </div>

                {availableSheets.length > 1 && (
                  <div className="flex items-center space-x-1 text-xs">
                    <span className="text-slate-500 font-medium">Sheet:</span>
                    <select
                      value={selectedSheetIndex}
                      onChange={(e) => handleSelectSheet(Number(e.target.value))}
                      className="p-1 px-2 bg-slate-100 border border-slate-300 rounded-lg font-bold text-slate-800 text-xs"
                    >
                      {availableSheets.map((s, idx) => (
                        <option key={idx} value={idx}>
                          {s.sheetName} ({s.rowCount} rows)
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                {/* 23-Column View Toggle */}
                <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
                  <button
                    type="button"
                    onClick={() => setTableViewMode('STANDARD')}
                    className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                      tableViewMode === 'STANDARD'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Standard View
                  </button>
                  <button
                    type="button"
                    onClick={() => setTableViewMode('FULL_HVAC')}
                    className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                      tableViewMode === 'FULL_HVAC'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Full HVAC (23 Columns)
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowMappingDrawer(!showMappingDrawer)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg border flex items-center space-x-1.5 transition-colors ${
                    showMappingDrawer
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Column Mappings ({Object.values(columnMappings).filter((v) => v !== 'ignore').length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStep('INPUT')}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900 border border-slate-300 rounded-lg bg-white"
                >
                  ← Choose Different File
                </button>
              </div>
            </div>

            {/* COLUMN MAPPING DRAWER */}
            {showMappingDrawer && (
              <div className="bg-slate-900 text-white p-4 rounded-xl space-y-3 border border-slate-800 animate-fade-in">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center space-x-2 text-xs font-bold text-slate-200">
                    <SlidersHorizontal className="w-4 h-4 text-blue-400" />
                    <span>Auto-Detected Column Header Mappings</span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Match each Excel column with the correct Daikin project field.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-56 overflow-y-auto pr-1">
                  {currentSheet?.headers.map((h, hIdx) => {
                    const currentMapping = columnMappings[h] || 'ignore';
                    return (
                      <div key={hIdx} className="bg-slate-800/90 p-2 rounded-lg border border-slate-700 text-xs">
                        <div className="text-[11px] font-semibold text-slate-300 truncate mb-1" title={h}>
                          {h}
                        </div>
                        <select
                          value={currentMapping}
                          onChange={(e) => handleUpdateMapping(h, e.target.value)}
                          className="w-full text-[11px] font-bold p-1.5 bg-slate-900 text-white border border-slate-600 rounded focus:ring-1 focus:ring-blue-400 outline-none"
                        >
                          <option value="ignore">— Ignore Column —</option>
                          {AVAILABLE_FIELDS.map((f) => (
                            <option key={f.fieldKey} value={f.fieldKey}>
                              {f.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* USER ASSIGNMENT & DUPLICATE RULES */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {/* Assignment Setting Card */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex items-center space-x-2 rtl:space-x-reverse font-bold text-slate-900">
                  <UserCheck className="w-4 h-4 text-[#0073e6]" />
                  <span>Project Ownership & Responsibility:</span>
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center space-x-2 rtl:space-x-reverse cursor-pointer p-1.5 rounded hover:bg-slate-50">
                    <input
                      type="radio"
                      name="assignStrategy"
                      checked={assignStrategy === 'AUTO'}
                      onChange={() => setAssignStrategy('AUTO')}
                      className="text-[#0073e6] focus:ring-[#0073e6]"
                    />
                    <span className="font-semibold text-slate-800">
                      Smart Auto-Map (Recommended): Read In-Charge / Owner column
                    </span>
                  </label>

                  <label className="flex items-center space-x-2 rtl:space-x-reverse cursor-pointer p-1.5 rounded hover:bg-slate-50">
                    <input
                      type="radio"
                      name="assignStrategy"
                      checked={assignStrategy === 'ME'}
                      onChange={() => setAssignStrategy('ME')}
                      className="text-[#0073e6] focus:ring-[#0073e6]"
                    />
                    <span>Assign all rows to My Account ({currentUser.name})</span>
                  </label>

                  <label className="flex items-center space-x-2 rtl:space-x-reverse cursor-pointer p-1.5 rounded hover:bg-slate-50">
                    <input
                      type="radio"
                      name="assignStrategy"
                      checked={assignStrategy === 'USER'}
                      onChange={() => setAssignStrategy('USER')}
                      className="text-[#0073e6] focus:ring-[#0073e6]"
                    />
                    <span>Assign all rows to Selected Team Member</span>
                  </label>

                  {assignStrategy === 'USER' && (
                    <div className="pl-6 pt-1">
                      <select
                        value={designatedUserId}
                        onChange={(e) => setDesignatedUserId(e.target.value)}
                        className="w-full text-xs p-2 bg-slate-50 border border-slate-300 rounded-lg font-semibold text-slate-800"
                      >
                        {allUsers.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name} ({u.email}) — {u.role}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {/* Duplicate Handling Card */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex items-center space-x-2 rtl:space-x-reverse font-bold text-slate-900">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Existing Project Duplicate Action:</span>
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center space-x-2 rtl:space-x-reverse cursor-pointer p-1.5 rounded hover:bg-slate-50">
                    <input
                      type="radio"
                      name="duplicateStrategy"
                      checked={duplicateStrategy === 'UPDATE'}
                      onChange={() => setDuplicateStrategy('UPDATE')}
                      className="text-[#0073e6] focus:ring-[#0073e6]"
                    />
                    <span className="font-semibold text-slate-800">
                      Update existing projects & sync progress / values ({metrics.updateCount} matches)
                    </span>
                  </label>

                  <label className="flex items-center space-x-2 rtl:space-x-reverse cursor-pointer p-1.5 rounded hover:bg-slate-50">
                    <input
                      type="radio"
                      name="duplicateStrategy"
                      checked={duplicateStrategy === 'SKIP'}
                      onChange={() => setDuplicateStrategy('SKIP')}
                      className="text-[#0073e6] focus:ring-[#0073e6]"
                    />
                    <span>Skip existing projects (Insert new only: +{metrics.newCount})</span>
                  </label>

                  <label className="flex items-center space-x-2 rtl:space-x-reverse cursor-pointer p-1.5 rounded hover:bg-slate-50">
                    <input
                      type="radio"
                      name="duplicateStrategy"
                      checked={duplicateStrategy === 'CREATE_NEW'}
                      onChange={() => setDuplicateStrategy('CREATE_NEW')}
                      className="text-[#0073e6] focus:ring-[#0073e6]"
                    />
                    <span>Create duplicate copies as separate projects</span>
                  </label>
                </div>
              </div>
            </div>

            {/* PREVIEW TABLE WITH FILTERS */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs space-y-0">
              {/* Table Header Filter Bar */}
              <div className="p-3 bg-slate-100/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center space-x-1.5 rtl:space-x-reverse">
                  <button
                    onClick={() => setPreviewFilter('ALL')}
                    className={`px-2.5 py-1 rounded-lg font-bold text-xs ${
                      previewFilter === 'ALL' ? 'bg-[#0073e6] text-white' : 'bg-white text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    All ({processedRows.length})
                  </button>
                  <button
                    onClick={() => setPreviewFilter('NEW')}
                    className={`px-2.5 py-1 rounded-lg font-bold text-xs ${
                      previewFilter === 'NEW' ? 'bg-emerald-600 text-white' : 'bg-white text-emerald-700 hover:bg-emerald-50'
                    }`}
                  >
                    New (+{metrics.newCount})
                  </button>
                  <button
                    onClick={() => setPreviewFilter('UPDATE')}
                    className={`px-2.5 py-1 rounded-lg font-bold text-xs ${
                      previewFilter === 'UPDATE' ? 'bg-amber-600 text-white' : 'bg-white text-amber-700 hover:bg-amber-50'
                    }`}
                  >
                    Updates ({metrics.updateCount})
                  </button>
                  {metrics.warningCount > 0 && (
                    <button
                      onClick={() => setPreviewFilter('WARNING')}
                      className={`px-2.5 py-1 rounded-lg font-bold text-xs ${
                        previewFilter === 'WARNING' ? 'bg-orange-600 text-white' : 'bg-white text-orange-700 hover:bg-orange-50'
                      }`}
                    >
                      Warnings ({metrics.warningCount})
                    </button>
                  )}
                  {metrics.errorCount > 0 && (
                    <button
                      onClick={() => setPreviewFilter('ERROR')}
                      className={`px-2.5 py-1 rounded-lg font-bold text-xs ${
                        previewFilter === 'ERROR' ? 'bg-rose-600 text-white' : 'bg-white text-rose-700 hover:bg-rose-50'
                      }`}
                    >
                      Errors ({metrics.errorCount})
                    </button>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search preview rows..."
                      value={previewSearch}
                      onChange={(e) => setPreviewSearch(e.target.value)}
                      className="pl-8 pr-3 py-1 bg-white border border-slate-300 rounded-lg text-xs outline-none focus:ring-1 focus:ring-[#0073e6]"
                    />
                  </div>
                </div>
              </div>

              {/* Data Table */}
              <div className="overflow-x-auto max-h-[380px]">
                <table className="w-full text-xs text-left rtl:text-right whitespace-nowrap">
                  <thead className="bg-slate-900 text-white sticky top-0 z-10 text-[11px] font-bold">
                    {tableViewMode === 'FULL_HVAC' ? (
                      <tr>
                        <th className="px-3 py-2.5 w-10 text-center">#</th>
                        <th className="px-3 py-2.5 min-w-[100px]">Action</th>
                        <th className="px-3 py-2.5 min-w-[180px]">Project</th>
                        <th className="px-3 py-2.5 min-w-[110px]">SOR / Project #</th>
                        <th className="px-3 py-2.5 min-w-[90px]">Quarter</th>
                        <th className="px-3 py-2.5 min-w-[110px]">Location</th>
                        <th className="px-3 py-2.5 min-w-[90px]">Criticality</th>
                        <th className="px-3 py-2.5 min-w-[90px]">Progress</th>
                        <th className="px-3 py-2.5 min-w-[140px]">In-Charge</th>
                        <th className="px-3 py-2.5 min-w-[120px]">Project Value</th>
                        <th className="px-3 py-2.5 min-w-[160px]">Equipment</th>
                        <th className="px-3 py-2.5 min-w-[130px]">Subcontractor</th>
                        <th className="px-3 py-2.5 min-w-[120px]">Payment Terms</th>
                        <th className="px-3 py-2.5 min-w-[120px]">Coating / Pumps</th>
                        <th className="px-3 py-2.5 min-w-[100px]">CSM</th>
                        <th className="px-3 py-2.5 min-w-[100px]">Buyback</th>
                        <th className="px-3 py-2.5 min-w-[140px]">Subc Inv Pending</th>
                        <th className="px-3 py-2.5 min-w-[140px]">Completion & Invoices</th>
                        <th className="px-3 py-2.5 min-w-[160px]">Tasks & Remarks</th>
                        <th className="px-3 py-2.5 min-w-[150px]">Issues at Site</th>
                        <th className="px-3 py-2.5 min-w-[130px]">Variations</th>
                        <th className="px-3 py-2.5 min-w-[100px]">Status</th>
                        <th className="px-3 py-2.5 min-w-[120px]">Remaining Value</th>
                        <th className="px-3 py-2.5 min-w-[130px]">Blocker</th>
                        <th className="px-3 py-2.5 min-w-[160px]">Next Action</th>
                        <th className="px-3 py-2.5 text-center min-w-[80px]">Diff</th>
                      </tr>
                    ) : (
                      <tr>
                        <th className="px-3 py-2.5 w-10 text-center">#</th>
                        <th className="px-3 py-2.5 min-w-[110px]">Action Status</th>
                        <th className="px-3 py-2.5 min-w-[100px]">SOR / Project #</th>
                        <th className="px-3 py-2.5 min-w-[200px]">Project Name</th>
                        <th className="px-3 py-2.5 min-w-[120px]">Location</th>
                        <th className="px-3 py-2.5 min-w-[140px]">In-Charge / Owner</th>
                        <th className="px-3 py-2.5 min-w-[90px]">Progress</th>
                        <th className="px-3 py-2.5 min-w-[100px]">Status</th>
                        <th className="px-3 py-2.5 min-w-[120px]">Value (AED)</th>
                        <th className="px-3 py-2.5 min-w-[160px]">Next Action</th>
                        <th className="px-3 py-2.5 text-center min-w-[80px]">Diff</th>
                      </tr>
                    )}
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {displayRows.length === 0 ? (
                      <tr>
                        <td colSpan={tableViewMode === 'FULL_HVAC' ? 26 : 11} className="py-8 text-center text-slate-400">
                          No matching rows in preview.
                        </td>
                      </tr>
                    ) : (
                      displayRows.map((r, idx) => {
                        const p = r.mappedProject;
                        const isUpdate = r.duplicateType === 'UPDATE_EXISTING';
                        const isWarning = r.validationStatus === 'WARNING';
                        const isError = r.validationStatus === 'ERROR';

                        if (tableViewMode === 'FULL_HVAC') {
                          return (
                            <tr
                              key={idx}
                              className={`hover:bg-slate-50 transition-colors ${
                                isError ? 'bg-rose-50/70' : isUpdate ? 'bg-amber-50/40' : isWarning ? 'bg-orange-50/30' : ''
                              }`}
                            >
                              <td className="px-3 py-2 text-center text-slate-400 font-mono text-[10px]">
                                {r.rowNumber}
                              </td>
                              <td className="px-3 py-2">
                                {isError ? (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
                                    Error
                                  </span>
                                ) : isUpdate ? (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                    Update
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                    New
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-2 font-medium text-slate-800 max-w-[200px] truncate" title={p.projectName}>
                                {p.projectName}
                              </td>
                              <td className="px-3 py-2 font-mono font-bold text-slate-900">
                                {p.projectNumber}
                              </td>
                              <td className="px-3 py-2 text-slate-600">{p.quarter || '—'}</td>
                              <td className="px-3 py-2 text-slate-600">{p.location || '—'}</td>
                              <td className="px-3 py-2 font-bold text-slate-700">{p.criticality || 'M'}</td>
                              <td className="px-3 py-2 font-mono font-bold text-slate-700">{p.overallProgress || 0}%</td>
                              <td className="px-3 py-2 font-semibold text-slate-800">
                                {r.resolvedOwner?.name || p.inCharge || p.ownerName || 'Unassigned'}
                              </td>
                              <td className="px-3 py-2 font-mono text-slate-700">
                                {p.commercialValueAed ? `${p.commercialValueAed.toLocaleString('en-US')} AED` : '—'}
                              </td>
                              <td className="px-3 py-2 text-slate-600 max-w-[180px] truncate" title={p.equipmentSummary}>
                                {p.equipmentSummary || '—'}
                              </td>
                              <td className="px-3 py-2 text-slate-600">{p.subcontractor || '—'}</td>
                              <td className="px-3 py-2 text-slate-600">{p.paymentTerms || '—'}</td>
                              <td className="px-3 py-2 text-slate-600">{p.coatingPumps || '—'}</td>
                              <td className="px-3 py-2 text-slate-600">{p.csm || '—'}</td>
                              <td className="px-3 py-2 text-slate-600">{p.buyback || '—'}</td>
                              <td className="px-3 py-2 text-slate-600">{p.subcInvoicePending || '—'}</td>
                              <td className="px-3 py-2 text-slate-600">{p.completionInvoices || '—'}</td>
                              <td className="px-3 py-2 text-slate-600 max-w-[180px] truncate" title={p.tasksRemarks}>
                                {p.tasksRemarks || '—'}
                              </td>
                              <td className="px-3 py-2 text-slate-600 max-w-[180px] truncate" title={p.issuesAtSite}>
                                {p.issuesAtSite || '—'}
                              </td>
                              <td className="px-3 py-2 text-slate-600">{p.variationsSummary || '—'}</td>
                              <td className="px-3 py-2 font-bold text-slate-700">{p.status}</td>
                              <td className="px-3 py-2 font-mono text-slate-700">
                                {p.remainingValueAed ? `${p.remainingValueAed.toLocaleString('en-US')} AED` : '—'}
                              </td>
                              <td className="px-3 py-2 text-slate-600">{p.blockerCategory || '—'}</td>
                              <td className="px-3 py-2 text-slate-600 max-w-[180px] truncate" title={p.nextActionToClose}>
                                {p.nextActionToClose || '—'}
                              </td>
                              <td className="px-3 py-2 text-center">
                                {isUpdate && r.diffSummary && Object.keys(r.diffSummary).length > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedDiffRow(r)}
                                    className="px-2 py-0.5 bg-amber-200/80 hover:bg-amber-300 text-amber-900 text-[10px] font-bold rounded"
                                  >
                                    Diff ({Object.keys(r.diffSummary).length})
                                  </button>
                                ) : (
                                  <span className="text-slate-300 text-[10px]">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        }

                        return (
                          <tr
                            key={idx}
                            className={`hover:bg-slate-50 transition-colors ${
                              isError ? 'bg-rose-50/70' : isUpdate ? 'bg-amber-50/40' : isWarning ? 'bg-orange-50/30' : ''
                            }`}
                          >
                            <td className="px-3 py-2 text-center text-slate-400 font-mono text-[10px]">
                              {r.rowNumber}
                            </td>

                            <td className="px-3 py-2">
                              {isError ? (
                                <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
                                  <AlertCircle className="w-3 h-3 text-rose-600" />
                                  <span>Error</span>
                                </span>
                              ) : isUpdate ? (
                                <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300/60">
                                  <RefreshCw className="w-3 h-3 text-amber-700" />
                                  <span>Update</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300/60">
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span>New</span>
                                </span>
                              )}
                            </td>

                            <td className="px-3 py-2 font-mono font-bold text-slate-900 truncate max-w-[120px]">
                              {p.projectNumber}
                            </td>

                            <td className="px-3 py-2 font-medium text-slate-800 truncate max-w-[220px]" title={p.projectName}>
                              {p.projectName}
                            </td>

                            <td className="px-3 py-2 text-slate-600 truncate max-w-[120px]">
                              {p.location || '—'}
                            </td>

                            <td className="px-3 py-2">
                              <div className="flex items-center space-x-1.5 rtl:space-x-reverse">
                                <span className="font-semibold text-slate-800">
                                  {r.resolvedOwner?.name || p.inCharge || p.ownerName || 'Unassigned'}
                                </span>
                                {r.resolvedOwner && (
                                  <span className="px-1 py-0.2 text-[9px] bg-blue-100 text-blue-800 rounded font-mono">
                                    {r.resolvedOwner.memberCode || 'Mapped'}
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-3 py-2">
                              <div className="flex items-center space-x-1.5">
                                <div className="w-10 bg-slate-200 rounded-full h-1.5">
                                  <div
                                    className={`h-1.5 rounded-full ${
                                      (p.overallProgress || 0) >= 90
                                        ? 'bg-emerald-500'
                                        : (p.overallProgress || 0) >= 50
                                        ? 'bg-blue-500'
                                        : 'bg-amber-500'
                                    }`}
                                    style={{ width: `${p.overallProgress || 0}%` }}
                                  />
                                </div>
                                <span className="font-mono font-bold text-slate-700 text-[11px]">
                                  {p.overallProgress || 0}%
                                </span>
                              </div>
                            </td>

                            <td className="px-3 py-2">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  p.status === 'COMPLETED'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : p.status === 'DELAYED'
                                    ? 'bg-rose-100 text-rose-800'
                                    : p.status === 'ATTENTION_REQUIRED'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-blue-100 text-blue-800'
                                }`}
                              >
                                {p.status}
                              </span>
                            </td>

                            <td className="px-3 py-2 font-mono text-slate-700">
                              {p.commercialValueAed ? `${p.commercialValueAed.toLocaleString('en-US')} AED` : '—'}
                            </td>

                            <td className="px-3 py-2 text-slate-500 text-[11px] truncate max-w-[180px]" title={p.nextActionToClose}>
                              {p.nextActionToClose || '—'}
                            </td>

                            <td className="px-3 py-2 text-center">
                              {isUpdate && r.diffSummary && Object.keys(r.diffSummary).length > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => setSelectedDiffRow(r)}
                                  className="px-2 py-0.5 bg-amber-200/80 hover:bg-amber-300 text-amber-900 text-[10px] font-bold rounded flex items-center space-x-1 mx-auto"
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>{Object.keys(r.diffSummary).length} diffs</span>
                                </button>
                              ) : (
                                <span className="text-slate-300 text-[10px]">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* DIFF INSPECTION POPUP MODAL */}
            {selectedDiffRow && (
              <div className="fixed inset-0 z-60 bg-slate-900/60 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl border border-slate-200 space-y-4 animate-fade-in">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">
                        Project Update Changes (Diff)
                      </h4>
                      <p className="text-xs text-slate-500">
                        {selectedDiffRow.mappedProject.projectName} ({selectedDiffRow.mappedProject.projectNumber})
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedDiffRow(null)}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {selectedDiffRow.diffSummary &&
                      Object.entries(selectedDiffRow.diffSummary).map(([field, diff]) => {
                        const { oldVal, newVal } = diff as { oldVal: any; newVal: any };
                        return (
                          <div key={field} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                            <span className="font-bold text-slate-700 block capitalize mb-1">
                              {field.replace(/([A-Z])/g, ' $1')}
                            </span>
                            <div className="grid grid-cols-2 gap-2 text-[11px]">
                              <div className="bg-rose-50 p-1.5 rounded border border-rose-200 text-rose-900">
                                <span className="text-[10px] text-rose-500 block font-bold">Current Value:</span>
                                <span className="truncate block">{String(oldVal ?? '—')}</span>
                              </div>
                              <div className="bg-emerald-50 p-1.5 rounded border border-emerald-200 text-emerald-900">
                                <span className="text-[10px] text-emerald-500 block font-bold">Import Value:</span>
                                <span className="truncate block font-semibold">{String(newVal ?? '—')}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      onClick={() => setSelectedDiffRow(null)}
                      className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl"
                    >
                      Close Diff Review
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MODAL FOOTER */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 rounded-xl border border-slate-300 hover:bg-white transition-colors"
            >
              Cancel
            </button>

            {step === 'MAP_AND_PREVIEW' && (metrics.errorCount > 0 || metrics.warningCount > 0) && (
              <button
                type="button"
                onClick={() => setPreviewFilter(metrics.errorCount > 0 ? 'ERROR' : 'WARNING')}
                className="px-3.5 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors flex items-center space-x-1.5"
              >
                <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                <span>Review Errors & Warnings ({metrics.errorCount + metrics.warningCount})</span>
              </button>
            )}
          </div>

          {step === 'MAP_AND_PREVIEW' && (
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <span className="text-xs text-slate-500 font-medium">
                Ready to commit: <span className="font-bold text-slate-800">{metrics.includedCount} project(s)</span>
              </span>
              <button
                disabled={isSubmitting || metrics.includedCount === 0}
                onClick={handleExecuteImport}
                className="px-6 py-2.5 bg-[#0073e6] hover:bg-blue-600 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/20 flex items-center space-x-2 rtl:space-x-reverse transition-all"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Importing & Syncing Data...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                    <span>Import Projects ({metrics.includedCount})</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
