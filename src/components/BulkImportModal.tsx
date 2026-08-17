import React, { useState } from 'react';
import { Project, User } from '../types';
import {
  downloadCsvTemplate,
  autoMapHeaders,
  parseRawTableData,
  validateAndProcessImport,
  ColumnMapping,
  ParsedImportResult,
  CANONICAL_FIELDS,
} from '../utils/csvImportUtils';
import {
  FileSpreadsheet,
  Upload,
  Clipboard,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRight,
  RefreshCw,
  X,
  FileDown,
  UserCheck,
  ShieldCheck,
  Info,
} from 'lucide-react';

interface BulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  existingProjects: Project[];
  onImportSuccess: (newProjects: Project[], auditDetails: string) => void;
}

export function BulkImportModal({
  isOpen,
  onClose,
  currentUser,
  existingProjects,
  onImportSuccess,
}: BulkImportModalProps) {
  const [step, setStep] = useState<'INPUT' | 'MAPPING' | 'PREVIEW'>('INPUT');
  const [pastedText, setPastedText] = useState('');
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [mappings, setMappings] = useState<ColumnMapping[]>([]);
  const [parsedResult, setParsedResult] = useState<ParsedImportResult | null>(null);

  // Assignment preferences
  const [assignToMe, setAssignToMe] = useState(true);
  const [customAssignedName, setCustomAssignedName] = useState(currentUser.name);

  const handleParseInput = () => {
    if (!pastedText.trim()) {
      alert('Please paste project data from Excel/CSV or upload a file first.');
      return;
    }

    const rows = parseRawTableData(pastedText);
    if (rows.length === 0) {
      alert('Unable to parse table rows. Please ensure your text contains valid columns and rows.');
      return;
    }

    const headers = Object.keys(rows[0] || {});
    const autoMappings = autoMapHeaders(headers);

    setRawRows(rows);
    setRawHeaders(headers);
    setMappings(autoMappings);

    // Proceed to Mapping step
    setStep('MAPPING');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setPastedText(content);
      }
    };
    reader.readAsText(file);
  };

  const handleMappingChange = (rawHeader: string, newMappedField: string) => {
    setMappings((prev) =>
      prev.map((m) => (m.rawHeader === rawHeader ? { ...m, mappedField: newMappedField } : m))
    );
  };

  const handleProcessValidation = () => {
    const result = validateAndProcessImport(
      rawRows,
      mappings,
      existingProjects,
      currentUser.email,
      assignToMe ? currentUser.name : customAssignedName
    );

    setParsedResult(result);
    setStep('PREVIEW');
  };

  const handleConfirmImport = () => {
    if (!parsedResult || parsedResult.validProjects.length === 0) {
      alert('No valid projects selected to import.');
      return;
    }

    const auditSummary = `Bulk import by ${currentUser.name} (${currentUser.email}): ${parsedResult.validProjects.length} projects imported/updated successfully.`;
    onImportSuccess(parsedResult.validProjects, auditSummary);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-sky-500/10 border border-sky-500/20 rounded-xl text-sky-400">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100 flex items-center space-x-2">
                <span>Bulk Project Import & Paste Tracker</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                  Daikin Y-PACE
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Copy directly from Excel, Google Sheets, or CSV to onboard or update project portfolios
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wizard Steps Indicator */}
        <div className="px-6 py-3 bg-slate-950/40 border-b border-slate-800 flex items-center justify-between text-xs font-semibold text-slate-400">
          <div className={`flex items-center space-x-2 ${step === 'INPUT' ? 'text-sky-400 font-bold' : ''}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === 'INPUT' ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-400'}`}>1</span>
            <span>Paste / Upload</span>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-700" />
          <div className={`flex items-center space-x-2 ${step === 'MAPPING' ? 'text-sky-400 font-bold' : ''}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === 'MAPPING' ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-400'}`}>2</span>
            <span>Column Mapping</span>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-700" />
          <div className={`flex items-center space-x-2 ${step === 'PREVIEW' ? 'text-sky-400 font-bold' : ''}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === 'PREVIEW' ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-400'}`}>3</span>
            <span>Validate & Confirm</span>
          </div>
        </div>

        {/* Step 1: Input */}
        {step === 'INPUT' && (
          <div className="p-6 space-y-5 overflow-y-auto flex-1">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-sky-950/30 border border-sky-500/20 p-4 rounded-xl">
              <div className="flex items-start space-x-3">
                <Info className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-sky-200">Paste directly from your spreadsheet</h4>
                  <p className="text-[11px] text-sky-300/80">
                    Copy columns from Excel or Google Sheets (e.g. Project No, Name, Client, Start Date, Completion, Progress %) and paste below.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={downloadCsvTemplate}
                className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded-lg transition-colors flex items-center space-x-1.5 shadow"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Download CSV Template</span>
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-200 flex items-center space-x-2">
                  <Clipboard className="w-4 h-4 text-sky-400" />
                  <span>PASTE MY PROJECT LIST HERE</span>
                </label>
                <label className="cursor-pointer px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs font-semibold flex items-center space-x-1.5 border border-slate-700 transition-colors">
                  <Upload className="w-3.5 h-3.5 text-slate-400" />
                  <span>Upload .CSV File</span>
                  <input type="file" accept=".csv,.txt,.tsv" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>

              <textarea
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder={`Project Number\tProject Name\tClient\tConsultant\tStart Date\tCompletion Date\tProgress %\nSOR-2026-101\tLafzeyyah Tower Chiller Upgrade\tLafzeyyah Prop.\tKhatib & Alami\t2026-08-15\t2026-11-30\t45%\nSOR-2026-102\tMarina Mall AHU EC Fan\tEmaar Malls\tDaikin Eng.\t2026-08-20\t2026-10-15\t75%`}
                rows={10}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-500 leading-relaxed shadow-inner"
              />
            </div>

            <div className="flex items-center space-x-2 pt-2 border-t border-slate-800/80">
              <input
                type="checkbox"
                id="assignToMe"
                checked={assignToMe}
                onChange={(e) => setAssignToMe(e.target.checked)}
                className="rounded border-slate-700 text-sky-500 focus:ring-sky-500/20 bg-slate-950"
              />
              <label htmlFor="assignToMe" className="text-xs text-slate-300 font-medium flex items-center space-x-1.5 cursor-pointer">
                <UserCheck className="w-4 h-4 text-sky-400" />
                <span>Automatically assign all imported projects to my account ({currentUser.name})</span>
              </label>
            </div>
          </div>
        )}

        {/* Step 2: Mapping */}
        {step === 'MAPPING' && (
          <div className="p-6 space-y-5 overflow-y-auto flex-1">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
              <h3 className="text-xs font-bold text-slate-200 mb-1">Confirm Column Mapping</h3>
              <p className="text-[11px] text-slate-400">
                Match each column from your pasted data to the corresponding Daikin project field.
              </p>
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-4 px-3 py-2 bg-slate-950 rounded-lg text-xs font-bold text-slate-400">
                <span>DETECTED HEADER IN YOUR DATA</span>
                <span>DAIKIN SYSTEM FIELD</span>
              </div>

              {mappings.map((m, idx) => (
                <div key={idx} className="grid grid-cols-2 gap-4 items-center px-3 py-2 bg-slate-900/60 border border-slate-800 rounded-xl">
                  <span className="text-xs font-mono font-bold text-sky-300 truncate">{m.rawHeader}</span>
                  <select
                    value={m.mappedField}
                    onChange={(e) => handleMappingChange(m.rawHeader, e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                  >
                    <option value="">-- Ignore / Do Not Import --</option>
                    {CANONICAL_FIELDS.map((f) => (
                      <option key={f.key} value={f.key}>
                        {f.label} {f.required ? '*' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: Preview & Validation */}
        {step === 'PREVIEW' && parsedResult && (
          <div className="p-6 space-y-5 overflow-y-auto flex-1">
            {/* KPI Summary Banner */}
            <div className="grid grid-cols-4 gap-3">
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl">
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Total Rows</span>
                <span className="text-lg font-bold text-slate-100 font-mono">{parsedResult.totalRows}</span>
              </div>
              <div className="p-3 bg-emerald-950/30 border border-emerald-500/30 rounded-xl">
                <span className="text-[10px] font-bold text-emerald-400 block uppercase">Valid Projects</span>
                <span className="text-lg font-bold text-emerald-300 font-mono">{parsedResult.validProjects.length}</span>
              </div>
              <div className="p-3 bg-amber-950/30 border border-amber-500/30 rounded-xl">
                <span className="text-[10px] font-bold text-amber-400 block uppercase font-mono">Duplicates Warning</span>
                <span className="text-lg font-bold text-amber-300 font-mono">{parsedResult.duplicates.length}</span>
              </div>
              <div className="p-3 bg-rose-950/30 border border-rose-500/30 rounded-xl">
                <span className="text-[10px] font-bold text-rose-400 block uppercase">Critical Errors</span>
                <span className="text-lg font-bold text-rose-300 font-mono">{parsedResult.errors.length}</span>
              </div>
            </div>

            {/* Errors List if any */}
            {parsedResult.errors.length > 0 && (
              <div className="bg-rose-950/20 border border-rose-500/30 rounded-xl p-4 space-y-2">
                <h4 className="text-xs font-bold text-rose-300 flex items-center space-x-1.5">
                  <XCircle className="w-4 h-4 text-rose-400" />
                  <span>Validation Errors Detected ({parsedResult.errors.length})</span>
                </h4>
                <p className="text-[11px] text-rose-300/80">
                  Rows with errors will be skipped automatically during import:
                </p>
                <div className="max-h-32 overflow-y-auto space-y-1.5 text-[11px] font-mono">
                  {parsedResult.errors.map((err, idx) => (
                    <div key={idx} className="bg-rose-950/50 p-2 rounded border border-rose-500/20 text-rose-200">
                      Row {err.rowNumber}: <span className="font-bold">{err.errorMessage}</span> — {err.suggestedCorrection}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Valid Projects Preview Table */}
            <div>
              <h4 className="text-xs font-bold text-slate-200 mb-2">Projects Ready to Import ({parsedResult.validProjects.length})</h4>
              <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-x-auto max-h-60">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 border-b border-slate-800 text-slate-400 font-bold sticky top-0">
                    <tr>
                      <th className="p-3">Project No</th>
                      <th className="p-3">Project Name</th>
                      <th className="p-3">Client</th>
                      <th className="p-3">Engineer</th>
                      <th className="p-3">Completion</th>
                      <th className="p-3">Progress</th>
                      <th className="p-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {parsedResult.validProjects.map((p, idx) => (
                      <tr key={idx} className="hover:bg-slate-900/50">
                        <td className="p-3 font-mono font-bold text-sky-400">{p.projectNumber}</td>
                        <td className="p-3 font-semibold text-slate-100">{p.projectName}</td>
                        <td className="p-3">{p.client}</td>
                        <td className="p-3">{p.inCharge}</td>
                        <td className="p-3 font-mono">{p.plannedCompletionDate}</td>
                        <td className="p-3 font-mono font-bold text-emerald-400">{p.overallProgress}%</td>
                        <td className="p-3 text-right">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            VALID
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Modal Footer Controls */}
        <div className="p-5 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
          {step === 'INPUT' && (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleParseInput}
                disabled={!pastedText.trim()}
                className="px-5 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-lg shadow-sky-600/20 flex items-center space-x-2 transition-all"
              >
                <span>Continue to Column Mapping</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}

          {step === 'MAPPING' && (
            <>
              <button
                type="button"
                onClick={() => setStep('INPUT')}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs transition-colors"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleProcessValidation}
                className="px-5 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-sky-600/20 flex items-center space-x-2 transition-all"
              >
                <span>Validate & Process</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}

          {step === 'PREVIEW' && (
            <>
              <button
                type="button"
                onClick={() => setStep('MAPPING')}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs transition-colors"
              >
                Back to Mapping
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={!parsedResult || parsedResult.validProjects.length === 0}
                className="px-6 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-emerald-600/20 flex items-center space-x-2 transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm & Import {parsedResult?.validProjects.length || 0} Projects</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
