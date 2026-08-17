import React, { useState } from 'react';
import { Project } from '../types';
import {
  generateProjectPdfReport,
  generatePortfolioPdfReport,
  generateCommissioningAuditPdf,
  generateSnagDefectPdf,
  generateRiskCommercialPdf,
} from '../utils/pdfGenerator';
import { generateProjectExcelReport, generatePortfolioExcelReport } from '../utils/excelGenerator';
import {
  X,
  FileDown,
  FileSpreadsheet,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Cpu,
  Download,
  Sparkles,
  Check,
  Building
} from 'lucide-react';

interface ReportCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: Project[];
  selectedProject?: Project | null;
}

export function ReportCenterModal({
  isOpen,
  onClose,
  projects,
  selectedProject: initialSelectedProject,
}: ReportCenterModalProps) {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    initialSelectedProject ? initialSelectedProject.id : 'PORTFOLIO'
  );
  const [reportType, setReportType] = useState<
    'EXECUTIVE_PDF' | 'MASTER_EXCEL' | 'COMMISSIONING_PDF' | 'SNAG_PDF' | 'RISK_PDF' | 'EQUIPMENT_EXCEL'
  >('EXECUTIVE_PDF');
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloadSuccessMessage, setDownloadSuccessMessage] = useState<string | null>(null);

  const currentProject = projects.find((p) => p.id === selectedProjectId);

  const handleDownload = async (
    overrideType?: 'EXECUTIVE_PDF' | 'MASTER_EXCEL' | 'COMMISSIONING_PDF' | 'SNAG_PDF' | 'RISK_PDF' | 'EQUIPMENT_EXCEL'
  ) => {
    const typeToUse = overrideType || reportType;
    setIsGenerating(true);
    setDownloadSuccessMessage(null);

    setTimeout(async () => {
      try {
        if (selectedProjectId === 'PORTFOLIO') {
          if (typeToUse === 'MASTER_EXCEL' || typeToUse === 'EQUIPMENT_EXCEL') {
            await generatePortfolioExcelReport(projects);
          } else {
            generatePortfolioPdfReport(projects);
          }
          setDownloadSuccessMessage(`Portfolio ${typeToUse.includes('EXCEL') ? 'Excel' : 'PDF'} Report generated & downloaded successfully!`);
        } else if (currentProject) {
          if (typeToUse === 'MASTER_EXCEL' || typeToUse === 'EQUIPMENT_EXCEL') {
            await generateProjectExcelReport(currentProject);
          } else if (typeToUse === 'COMMISSIONING_PDF') {
            generateCommissioningAuditPdf(currentProject);
          } else if (typeToUse === 'SNAG_PDF') {
            generateSnagDefectPdf(currentProject);
          } else if (typeToUse === 'RISK_PDF') {
            generateRiskCommercialPdf(currentProject);
          } else {
            generateProjectPdfReport(currentProject);
          }
          setDownloadSuccessMessage(`Report for "${currentProject.projectName}" generated & downloaded successfully!`);
        }
      } catch (err: any) {
        console.error('Report generation error:', err);
        alert('Error generating report file. Please try again.');
      } finally {
        setIsGenerating(false);
      }
    }, 300);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-[#0073e6] p-5 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="p-2.5 bg-white/10 rounded-xl border border-white/20">
              <BarChart3 className="w-6 h-6 text-sky-300" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">DAIKIN EXECUTIVE REPORT CENTER</h2>
              <p className="text-xs text-sky-200">
                Generate and download official PDF & Excel reports instantly
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/70 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6 space-y-5 overflow-y-auto custom-scrollbar flex-1 text-xs">
          {/* Success Toast */}
          {downloadSuccessMessage && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 flex items-center space-x-2 rtl:space-x-reverse animate-fade-in font-medium">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <span>{downloadSuccessMessage}</span>
            </div>
          )}

          {/* Step 1: Select Scope */}
          <div>
            <label className="block font-bold text-slate-800 mb-2 uppercase tracking-wider text-[11px] flex items-center space-x-1.5 rtl:space-x-reverse">
              <Building className="w-3.5 h-3.5 text-[#0073e6]" />
              <span>1. Select Report Target / Scope</span>
            </label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:ring-2 focus:ring-[#0073e6] transition-all"
            >
              <option value="PORTFOLIO">🌐 Entire HVAC Portfolio (All {projects.length} Active Projects)</option>
              <optgroup label="Individual Projects">
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.projectNumber} — {p.projectName} ({p.overallProgress}%)
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Step 2: Choose Report Type */}
          <div>
            <label className="block font-bold text-slate-800 mb-2 uppercase tracking-wider text-[11px] flex items-center space-x-1.5 rtl:space-x-reverse">
              <Sparkles className="w-3.5 h-3.5 text-[#0073e6]" />
              <span>2. Choose Report Format & Detail Level</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  id: 'EXECUTIVE_PDF',
                  title: 'Executive Progress Report',
                  fmt: 'PDF',
                  icon: FileDown,
                  color: 'text-sky-600 bg-sky-50 border-sky-200',
                  desc: 'Comprehensive project progress, milestones, delay analysis & photo records.',
                },
                {
                  id: 'MASTER_EXCEL',
                  title: 'Project Master Register',
                  fmt: 'EXCEL',
                  icon: FileSpreadsheet,
                  color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
                  desc: 'Multi-sheet workbook with live schedule, equipment matrix & document logs.',
                },
                {
                  id: 'COMMISSIONING_PDF',
                  title: 'T&C Commissioning Audit',
                  fmt: 'PDF',
                  icon: CheckCircle2,
                  color: 'text-indigo-600 bg-indigo-50 border-indigo-200',
                  desc: 'Detailed equipment readiness, water quality, and pre-startup checklists.',
                },
                {
                  id: 'SNAG_PDF',
                  title: 'Snag & NCR Defect Report',
                  fmt: 'PDF',
                  icon: AlertTriangle,
                  color: 'text-rose-600 bg-rose-50 border-rose-200',
                  desc: 'Defect register categorized by area, severity rating, and contractor ownership.',
                },
                {
                  id: 'RISK_PDF',
                  title: 'Delays & Commercial Risk',
                  fmt: 'PDF',
                  icon: FileText,
                  color: 'text-amber-600 bg-amber-50 border-amber-200',
                  desc: 'Critical path schedule impact, remaining unbilled value & root cause actions.',
                },
                {
                  id: 'EQUIPMENT_EXCEL',
                  title: 'HVAC Equipment & QR Audit',
                  fmt: 'EXCEL',
                  icon: Cpu,
                  color: 'text-purple-600 bg-purple-50 border-purple-200',
                  desc: 'Serialized equipment tags, installation stages, and QR security log.',
                },
              ].map((rpt) => {
                const Icon = rpt.icon;
                const isSelected = reportType === rpt.id;
                return (
                  <div
                    key={rpt.id}
                    onClick={() => setReportType(rpt.id as any)}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'border-[#0073e6] bg-blue-50/60 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <div className={`p-2 rounded-lg border ${rpt.color}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900">{rpt.title}</h4>
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                            {rpt.fmt} FORMAT
                          </span>
                        </div>
                      </div>
                      <div
                        className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                          isSelected ? 'border-[#0073e6] bg-[#0073e6] text-white' : 'border-slate-300'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug mb-3">{rpt.desc}</p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setReportType(rpt.id as any);
                        handleDownload(rpt.id as any);
                      }}
                      className="w-full py-1.5 px-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-[11px] flex items-center justify-center space-x-1.5 rtl:space-x-reverse transition-colors"
                    >
                      <Download className="w-3 h-3 text-sky-400" />
                      <span>Download {rpt.fmt} Now</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-xl"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isGenerating}
            onClick={() => handleDownload()}
            className="px-6 py-2.5 bg-[#0073e6] hover:bg-[#005bb5] text-white font-bold text-xs rounded-xl shadow-md flex items-center space-x-2 rtl:space-x-reverse transition-all disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{isGenerating ? 'Generating Report File...' : 'Download Selected Report'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
