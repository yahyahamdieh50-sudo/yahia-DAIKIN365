import React, { useState, useEffect, useMemo } from 'react';
import { User, Project } from '../types';
import { DaikinLogo } from './DaikinLogo';
import { normalizeProjects, normalizeProject } from '../utils/projectNormalizer';
import {
  Sparkles,
  Send,
  Bot,
  FileText,
  CheckCircle2,
  AlertTriangle,
  X,
  RefreshCw,
  ShieldCheck,
  Zap,
  Copy,
  Check,
  ArrowRight,
  HelpCircle,
  FileCheck2,
  FolderKanban,
  Trash2,
  SlidersHorizontal,
  PlusCircle,
  Activity,
  Droplets,
  Gauge,
  Cpu,
  Fan,
  ThermometerSnowflake,
  Layers,
  Clock,
  ExternalLink
} from 'lucide-react';

interface AiProjectAssistantModalProps {
  currentUser: User;
  projects: Project[];
  selectedProject?: Project | null;
  onClose: () => void;
  onSelectProject?: (project: Project) => void;
  onAddActionItem?: (actionPayload: any) => void;
}

// 7 HVAC Troubleshooting Categories with predefined symptoms
const HVAC_CATEGORIES = [
  {
    id: 'CHILLER',
    name: 'Chiller Plant',
    icon: ThermometerSnowflake,
    symptoms: [
      'Chiller not starting / safety lockout',
      'Low evaporator flow alarm / differential pressure switch tripping',
      'High condenser pressure / high discharge temperature',
      'Low suction pressure / anti-freeze protection',
      'Low Delta T syndrome (Delta T < 4.0°C)',
      'High leaving chilled water temperature (> 8.5°C)',
      'Excessive compressor current / overload trip',
      'MicroTech controller communication timeout',
      'Compressor lead-lag switching fault',
      'Oil level / oil pressure transducer alarm',
    ],
  },
  {
    id: 'CHILLED_WATER',
    name: 'Chilled Water Loop & Pumps',
    icon: Droplets,
    symptoms: [
      'Primary/Secondary pump cavitation or high vibration',
      'Differential pressure bypass valve hunting or stuck',
      'Air locking in terminal units and risers',
      'Strainer clogging causing excessive head loss',
      'VFD speed hunting / frequency lock',
      'Water balancing flow deficiency in distant branches',
      'Unacceptable Water Quality Report (WQR) / turbidity / high iron',
      'Expansion tank pre-charge pressure lost',
    ],
  },
  {
    id: 'AHU_FAHU',
    name: 'AHU / FAHU Air Systems',
    icon: Fan,
    symptoms: [
      'Supply airflow below designed CFM / low static pressure',
      'High supply air temperature across cooling coil',
      'High space relative humidity (> 60% RH)',
      'Cooling coil Delta T low / modulating valve not responding',
      'Dirty filter differential pressure alarm (> 250 Pa)',
      'Direct drive EC fan / belt-driven VFD fault',
      'Condensate drain tray overflow and duct sweating',
      'Fire damper interlock tripping unit shutdown',
    ],
  },
  {
    id: 'VRV_DX',
    name: 'VRV / DX Multi-Split',
    icon: Layers,
    symptoms: [
      'Refrigerant shortage alarm / subcooling failure',
      'DIII-Net / transmission line communication error (U4 / UH)',
      'Indoor unit electronic expansion valve (EEV) stuck',
      'Drain pump failure / water level sensor trip (A3)',
      'High discharge pipe temperature (F3)',
      'Inverter PCB overheating or voltage imbalance',
    ],
  },
  {
    id: 'ELECTRICAL',
    name: 'Electrical & Power Supply',
    icon: Zap,
    symptoms: [
      'Main MCCB / ACB tripping on start-up inrush current',
      'Phase voltage imbalance (> 2% between phases)',
      'Earth leakage relay (ELR) nuisance tripping',
      'Harmonic distortion and VFD input filter overheating',
      'Control transformer 24V secondary power dropout',
      'Emergency power generator changeover interlock failure',
    ],
  },
  {
    id: 'CONTROLS_BMS',
    name: 'Controls & BMS Integration',
    icon: Cpu,
    symptoms: [
      'BACnet MS/TP or IP device offline / token passing failure',
      'Modbus RTU parity or baud rate communication mismatch',
      'Chiller Plant Manager (CPM) sequence logic stuck',
      'Temperature/pressure sensor calibration drift',
      'Actuator feedback position hunting (0-10V signal noise)',
      'Energy meter integration pulse count mismatch',
    ],
  },
  {
    id: 'WATER_QUALITY',
    name: 'Water Quality & Treatment',
    icon: Droplets,
    symptoms: [
      'TDS exceeding maximum limit (> 1500 ppm)',
      'pH out of acceptable range (< 7.5 or > 9.0)',
      'High conductivity and suspended solids',
      'Excessive dissolved iron / brown water coloration',
      'Microbiological contamination / biological slime',
      'Flushing and chemical passivation incomplete before startup',
    ],
  },
];

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  time: string;
  confidence?: 'High' | 'Medium' | 'Low' | number;
  sources?: string[];
  finding?: string;
  evidence?: string;
  missingInfo?: string;
  recommendedAction?: string;
}

export const AiProjectAssistantModal: React.FC<AiProjectAssistantModalProps> = ({
  currentUser,
  projects = [],
  selectedProject = null,
  onClose,
  onSelectProject,
  onAddActionItem,
}) => {
  // Safe normalization of all input projects
  const safeProjects = useMemo(() => normalizeProjects(projects), [projects]);
  const safeSelectedProject = useMemo(() => (selectedProject ? normalizeProject(selectedProject) : null), [selectedProject]);

  const [activeTab, setActiveTab] = useState<'CHAT' | 'SOLVE_ISSUE' | 'DAILY_SUMMARY' | 'COMMISSIONING_GATE' | 'WATER_QUALITY'>('CHAT');

  // Permission Scope state
  const isManagerOrDev = currentUser.isSystemOwner || currentUser.sessionMode === 'YAHIA_DEVELOPER' || currentUser.role === 'ADMIN' || currentUser.role === 'PROJECT_MANAGER';
  const [scopeMode, setScopeMode] = useState<'SELECTED' | 'MY_PROJECTS' | 'PORTFOLIO'>(
    safeSelectedProject ? 'SELECTED' : 'MY_PROJECTS'
  );

  // Active Focus Project for context
  const [currentProjectFocus, setCurrentProjectFocus] = useState<Project | null>(safeSelectedProject || safeProjects[0] || null);

  // Chat Isolation Storage Key
  const chatStorageKey = useMemo(() => {
    const projKey = currentProjectFocus ? currentProjectFocus.id : (scopeMode === 'PORTFOLIO' ? 'portfolio' : 'my_projects');
    return `dyai_chat_${currentUser.id}_${projKey}`;
  }, [currentUser.id, currentProjectFocus, scopeMode]);

  // Chat state
  const [prompt, setPrompt] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(chatStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      // fallback
    }

    const defaultGreeting = currentProjectFocus
      ? `Hello ${currentUser.name}! I am **dyAI**, your Daikin MEA HVAC Engineering & Project Control Assistant.\n\nI am currently focused on verified project records for **${currentProjectFocus.projectName} (${currentProjectFocus.projectNumber})**.\n\nAsk me about verified delays, pending submittals (MIR/WIR/MSRA), equipment readiness, water quality checkpoints, or HVAC technical troubleshooting.`
      : `Hello ${currentUser.name}! I am **dyAI**, your Daikin MEA HVAC Engineering & Project Control Assistant.\n\nI have loaded verified project records across your authorized scope (${safeProjects.length} active projects).\n\nAsk me about portfolio delays, pending consultant approvals, commissioning readiness, or client action items.`;

    return [
      {
        id: `msg-init-${Date.now()}`,
        sender: 'ai',
        text: defaultGreeting,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        confidence: 'High',
        sources: currentProjectFocus ? [`${currentProjectFocus.projectName} Record`] : ['Authorized Projects Database'],
      },
    ];
  });
  const [chatLoading, setChatLoading] = useState<boolean>(false);

  // Persist chat per user and project
  useEffect(() => {
    try {
      localStorage.setItem(chatStorageKey, JSON.stringify(messages));
    } catch (e) {
      // ignore quota
    }
  }, [messages, chatStorageKey]);

  // When selectedProject prop changes, update focus cleanly without contaminating prior project context
  useEffect(() => {
    if (safeSelectedProject) {
      setCurrentProjectFocus(safeSelectedProject);
      setScopeMode('SELECTED');
    }
  }, [safeSelectedProject]);

  // Solve Issue state
  const [solveCategory, setSolveCategory] = useState<string>('CHILLER');
  const [selectedSymptom, setSelectedSymptom] = useState<string>(HVAC_CATEGORIES[0].symptoms[0]);
  const [customIssueDesc, setCustomIssueDesc] = useState<string>('');
  const [solutionOutput, setSolutionOutput] = useState<string | null>(null);
  const [proposedActionItem, setProposedActionItem] = useState<any>(null);
  const [solveLoading, setSolveLoading] = useState<boolean>(false);
  const [copiedSolution, setCopiedSolution] = useState<boolean>(false);
  const [actionCreatedFeedback, setActionCreatedFeedback] = useState<string | null>(null);

  // Daily Summary state
  const [dailySummary, setDailySummary] = useState<string | null>(null);
  const [summaryStats, setSummaryStats] = useState<any>(null);
  const [summaryLoading, setSummaryLoading] = useState<boolean>(false);

  // Water Quality state
  const [wqrProject, setWqrProject] = useState<Project | null>(currentProjectFocus || safeProjects[0] || null);
  const [wqrParams, setWqrParams] = useState({
    pH: '7.8',
    tds: '420',
    conductivity: '650',
    iron: '0.15',
    chlorides: '35',
    glycol: '0',
    appearance: 'Clear, no suspended particulates',
    lab: 'Al Futtaim Element Materials Technology',
    sampleDate: new Date().toISOString().split('T')[0],
  });
  const [wqrResult, setWqrResult] = useState<any>(null);

  // Clear / New Chat Handler
  const handleNewChat = () => {
    const greeting = currentProjectFocus
      ? `Started new dyAI session for **${currentProjectFocus.projectName} (${currentProjectFocus.projectNumber})**.\n\nHow can I assist with this project's engineering, approvals, or commissioning today?`
      : `Started new dyAI portfolio session.\n\nAsk me about any authorized HVAC project or execution challenge.`;

    const freshMessages: ChatMessage[] = [
      {
        id: `msg-${Date.now()}`,
        sender: 'ai',
        text: greeting,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        confidence: 'High',
        sources: currentProjectFocus ? [`${currentProjectFocus.projectName} Database Record`] : ['Authorized Projects Database'],
      },
    ];
    setMessages(freshMessages);
  };

  // Dynamic quick prompts
  const quickPrompts = useMemo(() => {
    if (currentProjectFocus) {
      const shortName = currentProjectFocus.projectName.split(' ')[0];
      return [
        `Summarize verified status for ${shortName}`,
        `What needs my action on ${shortName}?`,
        `Why is this project delayed?`,
        `Check commissioning gate status`,
        `Find missing documents & pending approvals`,
        `Analyze water quality status`,
        `Draft consultant follow-up email`,
        `Generate weekly engineering brief`,
      ];
    }
    return [
      'Portfolio Overview: Which projects have open delays?',
      'List all pending MIRs and WIRs awaiting consultant approval',
      'Check all commissioning blockers across portfolio',
      'What are my top 5 priorities for today?',
      'Identify equipment delivery risks this month',
      'Prepare weekly executive management briefing',
    ];
  }, [currentProjectFocus]);

  // Send Prompt Handler
  const handleSendPrompt = async (textToSend?: string) => {
    const query = (textToSend || prompt).trim();
    if (!query || chatLoading) return;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: query,
      time: timeStr,
    };

    setMessages((prev) => [...(Array.isArray(prev) ? prev : []), userMsg]);
    setPrompt('');
    setChatLoading(true);

    try {
      const targetProjectId = (scopeMode === 'SELECTED' && currentProjectFocus) ? currentProjectFocus.id : undefined;

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify({
          prompt: query,
          projectId: targetProjectId,
          scope: scopeMode,
        }),
      });

      const data = await res.json();
      if (res.ok && data.reply) {
        const aiMsg: ChatMessage = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: data.reply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          confidence: data.confidence > 90 ? 'High' : (data.confidence > 70 ? 'Medium' : 'Low'),
          sources: Array.isArray(data.sources) ? data.sources : ['Project Records Database'],
        };
        setMessages((prev) => [...(Array.isArray(prev) ? prev : []), aiMsg]);
      } else {
        setMessages((prev) => [
          ...(Array.isArray(prev) ? prev : []),
          {
            id: `err-${Date.now()}`,
            sender: 'ai',
            text: `dyAI could not complete this request: ${data.error || 'The AI service encountered an issue.'}\n\nPlease verify your network connection or try again.`,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            confidence: 'Low',
            sources: ['System Log'],
          },
        ]);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...(Array.isArray(prev) ? prev : []),
        {
          id: `err-${Date.now()}`,
          sender: 'ai',
          text: `dyAI could not complete this request.\n\nConnection error contacting the server. Local project databases remain fully operational.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          confidence: 'Low',
          sources: ['System Offline Guard'],
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // Solve Issue Handler
  const handleSolveIssue = async () => {
    if (!currentProjectFocus) return;
    setSolveLoading(true);
    setSolutionOutput(null);
    setProposedActionItem(null);
    setActionCreatedFeedback(null);

    const issueDesc = customIssueDesc.trim() || selectedSymptom;

    try {
      const res = await fetch('/api/ai/solve-issue', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify({
          projectId: currentProjectFocus.id,
          issueCategory: solveCategory,
          issueDescription: issueDesc,
        }),
      });

      const data = await res.json();
      if (res.ok && data.solution) {
        setSolutionOutput(data.solution);
        if (data.proposedAction) {
          setProposedActionItem(data.proposedAction);
        }
      } else {
        setSolutionOutput(`Error generating resolution package: ${data.error || 'Unknown error'}`);
      }
    } catch (err) {
      setSolutionOutput('Network error while synthesizing engineering resolution package.');
    } finally {
      setSolveLoading(false);
    }
  };

  // Create Action Item Confirmation Handler
  const handleConfirmCreateAction = () => {
    if (!proposedActionItem || !onAddActionItem) return;
    onAddActionItem({
      projectId: currentProjectFocus?.id,
      projectName: currentProjectFocus?.projectName,
      item: proposedActionItem.title,
      requiredAction: proposedActionItem.title,
      responsiblePerson: proposedActionItem.assignee,
      dueDate: proposedActionItem.dueDate,
      priority: proposedActionItem.priority || 'HIGH',
      status: 'OPEN',
      dateRaised: new Date().toISOString().split('T')[0],
      source: 'dyAI HVAC Resolution Engine',
    });
    setActionCreatedFeedback(`Action item created successfully and assigned to ${proposedActionItem.assignee}.`);
    setTimeout(() => setActionCreatedFeedback(null), 5000);
  };

  // Daily Executive Summary Handler
  const handleGenerateDailySummary = async () => {
    setSummaryLoading(true);
    try {
      const res = await fetch('/api/ai/daily-summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
      });
      const data = await res.json();
      if (res.ok && data.summary) {
        setDailySummary(data.summary);
        setSummaryStats(data.stats || null);
      } else {
        setDailySummary(`Error generating daily executive briefing: ${data.error || 'Unknown error'}`);
      }
    } catch (err) {
      setDailySummary('Network error during daily executive briefing calculation.');
    } finally {
      setSummaryLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'DAILY_SUMMARY' && !dailySummary) {
      handleGenerateDailySummary();
    }
  }, [activeTab]);

  // Water Quality Evaluator
  const handleEvaluateWaterQuality = () => {
    const phNum = parseFloat(wqrParams.pH);
    const tdsNum = parseFloat(wqrParams.tds);
    const condNum = parseFloat(wqrParams.conductivity);
    const ironNum = parseFloat(wqrParams.iron);

    const issues: string[] = [];
    if (phNum < 7.5 || phNum > 9.0) issues.push(`pH ${phNum} out of acceptable ASHRAE/Daikin closed loop range (7.5 - 9.0)`);
    if (tdsNum > 1500) issues.push(`TDS ${tdsNum} ppm exceeds max threshold of 1500 ppm`);
    if (condNum > 2000) issues.push(`Conductivity ${condNum} µS/cm exceeds max threshold of 2000 µS/cm`);
    if (ironNum > 0.5) issues.push(`Dissolved Iron ${ironNum} mg/L indicates active pipe corrosion (limit ≤ 0.5 mg/L)`);

    let status = 'ACCEPTABLE';
    if (issues.length > 1 || ironNum > 1.0 || phNum < 7.0) {
      status = 'FAILED';
    } else if (issues.length === 1) {
      status = 'CONDITIONAL';
    }

    setWqrResult({
      status,
      issues,
      evaluatedAt: new Date().toLocaleString(),
      recommendation: status === 'ACCEPTABLE'
        ? 'Water quality meets Daikin Chiller and Closed Loop Commissioning Criteria. Approved for chiller flow startup.'
        : status === 'CONDITIONAL'
        ? 'Minor parameter deviation. Chemical inhibitor top-up required; retest within 7 days.'
        : 'HOLD POINT TRIGGERED: Unacceptable loop water quality. DO NOT start chiller evaporators. Perform dynamic chemical flushing, passivate loop, and submit new lab analysis.',
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSolution(true);
    setTimeout(() => setCopiedSolution(false), 2000);
  };

  // Commissioning Gate evaluation for focused project
  const commissioningGates = useMemo(() => {
    if (!currentProjectFocus) return null;
    const p = currentProjectFocus;
    const commList = Array.isArray(p.commissioning) ? p.commissioning : [];
    const docList = Array.isArray(p.documents) ? p.documents : [];
    const eqList = Array.isArray(p.equipment) ? p.equipment : [];

    const hasApprovedMsra = docList.some((d) => d.category === 'Method Statement' && d.status === 'APPROVED');
    const hasApprovedMir = docList.some((d) => d.category === 'MIR' && d.status === 'APPROVED');
    const hasApprovedWir = docList.some((d) => d.category === 'WIR' && d.status === 'APPROVED');
    const waterPassed = commList.every((c) => c.waterQualityCheck === 'PASSED' || c.waterQualityCheck === 'N_A');
    const powerReady = commList.every((c) => c.electricalPowerReady === 'READY');
    const bmsReady = commList.every((c) => c.bmsControlsReady === 'READY');

    const blockers: string[] = [];
    if (!hasApprovedMsra) blockers.push('Approved MSRA (Method Statement & Risk Assessment) is missing');
    if (!hasApprovedMir) blockers.push('Approved MIR (Material Inspection Report) is missing');
    if (!hasApprovedWir) blockers.push('Approved WIR (Work Inspection Report) is missing');
    if (!waterPassed) blockers.push('Water Quality Report (WQR) hold point: Water not verified PASSED');
    if (!powerReady) blockers.push('Electrical permanent power check pending or incomplete');
    if (!bmsReady) blockers.push('Controls / BMS interlock check pending');

    let overallGate = 'READY';
    if (blockers.length > 2 || !waterPassed || !powerReady) {
      overallGate = 'NOT_READY';
    } else if (blockers.length > 0) {
      overallGate = 'READY_WITH_COMMENTS';
    }

    return {
      hasApprovedMsra,
      hasApprovedMir,
      hasApprovedWir,
      waterPassed,
      powerReady,
      bmsReady,
      overallGate,
      blockers,
    };
  }, [currentProjectFocus]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-sm animate-fade-in">
      {/* Slide-over Side Panel */}
      <div className="bg-slate-900 border-l border-sky-500/30 w-full max-w-3xl h-full shadow-2xl flex flex-col justify-between overflow-hidden animate-slide-left">
        
        {/* Panel Header */}
        <div className="p-4 bg-gradient-to-r from-slate-950 via-slate-900 to-sky-950/70 border-b border-sky-500/20">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
              <DaikinLogo className="h-6" />
              <div className="border-l border-slate-800 pl-2.5">
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <h2 className="text-sm font-black text-white tracking-wide uppercase">dyAI</h2>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-sky-400" />
                    HVAC Engineering Assistant
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-medium">
                  Project Control & HVAC Technical Intelligence
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-1.5">
              <button
                onClick={handleNewChat}
                className="p-1.5 px-2.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg text-xs font-semibold flex items-center space-x-1 transition-colors border border-slate-800"
                title="Start a fresh conversation"
              >
                <PlusCircle className="w-3.5 h-3.5 text-sky-400" />
                <span>New Chat</span>
              </button>
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                title="Close dyAI Side Panel"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Context Scope Switcher */}
          <div className="bg-slate-950/90 rounded-xl p-2.5 border border-sky-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <FolderKanban className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="text-slate-400">Context:</span>
              <select
                value={currentProjectFocus?.id || 'PORTFOLIO'}
                onChange={(e) => {
                  if (e.target.value === 'PORTFOLIO') {
                    setCurrentProjectFocus(null);
                    setScopeMode('PORTFOLIO');
                  } else {
                    const match = safeProjects.find((p) => p.id === e.target.value);
                    if (match) {
                      setCurrentProjectFocus(match);
                      setScopeMode('SELECTED');
                      if (onSelectProject) onSelectProject(match);
                    }
                  }
                }}
                className="bg-slate-900 border border-slate-700 text-white font-bold rounded-lg px-2.5 py-1 text-xs outline-none focus:border-sky-400 max-w-[280px] truncate"
              >
                {safeProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.projectName} ({p.projectNumber})
                  </option>
                ))}
                {isManagerOrDev && (
                  <option value="PORTFOLIO">
                    Portfolio Context (All {safeProjects.length} Projects)
                  </option>
                )}
              </select>
            </div>

            <div className="flex items-center space-x-2 text-[10px]">
              <span className="text-slate-400">User: <strong className="text-slate-200">{currentUser.name}</strong></span>
              <div className="flex items-center space-x-1 text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                <ShieldCheck className="w-3 h-3" />
                <span>Permission Guard</span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950/90 px-2 text-xs font-semibold overflow-x-auto">
          <button
            onClick={() => setActiveTab('CHAT')}
            className={`py-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'CHAT'
                ? 'border-sky-400 text-sky-400 bg-sky-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bot className="w-4 h-4" />
            <span>dyAI Chat</span>
          </button>

          <button
            onClick={() => setActiveTab('SOLVE_ISSUE')}
            className={`py-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'SOLVE_ISSUE'
                ? 'border-amber-400 text-amber-400 bg-amber-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Zap className="w-4 h-4 text-amber-400" />
            <span>Solve This Issue</span>
          </button>

          <button
            onClick={() => setActiveTab('COMMISSIONING_GATE')}
            className={`py-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'COMMISSIONING_GATE'
                ? 'border-emerald-400 text-emerald-400 bg-emerald-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-4 h-4 text-emerald-400" />
            <span>Commissioning Gate</span>
          </button>

          <button
            onClick={() => setActiveTab('WATER_QUALITY')}
            className={`py-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'WATER_QUALITY'
                ? 'border-cyan-400 text-cyan-400 bg-cyan-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Droplets className="w-4 h-4 text-cyan-400" />
            <span>Water Quality Lab</span>
          </button>

          <button
            onClick={() => setActiveTab('DAILY_SUMMARY')}
            className={`py-2.5 px-3 border-b-2 flex items-center space-x-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'DAILY_SUMMARY'
                ? 'border-sky-400 text-sky-400 bg-sky-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Executive Briefing</span>
          </button>
        </div>

        {/* ======================================================== */}
        {/* TAB 1: INTERACTIVE CHAT                                  */}
        {/* ======================================================== */}
        {activeTab === 'CHAT' && (
          <div className="flex-1 flex flex-col justify-between p-4 overflow-hidden space-y-3">
            {/* Quick Prompts */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                <span>Quick HVAC Engineering Commands</span>
                <span className="text-slate-500 font-mono">Scope: {currentProjectFocus ? currentProjectFocus.projectNumber : 'Portfolio'}</span>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(Array.isArray(quickPrompts) ? quickPrompts : []).map((qp, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendPrompt(qp)}
                    className="px-2.5 py-1 bg-slate-950 border border-slate-800 hover:border-sky-500/50 rounded-lg text-xs text-slate-300 hover:text-sky-300 whitespace-nowrap transition-colors flex items-center space-x-1 shrink-0"
                  >
                    <Sparkles className="w-3 h-3 text-sky-400" />
                    <span>{qp}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Chat Messages Log */}
            <div className="flex-1 overflow-y-auto space-y-3 p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl">
              {(Array.isArray(messages) ? messages : []).map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center space-x-1.5 mb-1 text-[10px] text-slate-500">
                    <span className="font-semibold text-slate-400">
                      {m.sender === 'user' ? currentUser.name : 'dyAI Assistant'}
                    </span>
                    <span>•</span>
                    <span>{m.time}</span>
                  </div>
                  <div
                    className={`max-w-[92%] p-3.5 rounded-2xl text-xs leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-[#0073e6] text-white rounded-br-none font-medium'
                        : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-none whitespace-pre-wrap'
                    }`}
                  >
                    {m.text}

                    {m.sender === 'ai' && (
                      <div className="mt-3 pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                        <div className="flex items-center space-x-1.5">
                          <span className={`px-1.5 py-0.5 rounded font-bold ${
                            m.confidence === 'High' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                            m.confidence === 'Medium' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                            'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          }`}>
                            {m.confidence ? `${m.confidence} Confidence` : 'Verified Record'}
                          </span>
                        </div>
                        {Array.isArray(m.sources) && m.sources.length > 0 && (
                          <div className="flex items-center space-x-1">
                            <span className="text-slate-500">Sources:</span>
                            <span className="text-sky-300 font-mono">{m.sources.join(' • ')}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {chatLoading && (
                <div className="flex items-center space-x-2 text-xs text-sky-400 p-3 bg-sky-500/10 border border-sky-500/20 rounded-xl animate-pulse">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>dyAI is inspecting project database, submittal matrices & commissioning gate records...</span>
                </div>
              )}
            </div>

            {/* Input Box */}
            <div className="pt-1">
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendPrompt()}
                  placeholder={
                    currentProjectFocus
                      ? `Ask dyAI about ${currentProjectFocus.projectName}...`
                      : 'Ask dyAI about authorized HVAC projects...'
                  }
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-400 shadow-inner"
                />
                <button
                  onClick={() => handleSendPrompt()}
                  disabled={chatLoading || !prompt.trim()}
                  className="py-3 px-4 bg-[#0073e6] hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition-colors flex items-center space-x-1.5 shadow-md"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </div>
              <p className="text-[10px] text-slate-500 text-center mt-1.5">
                dyAI strictly adheres to verified database facts. No unverified estimates or false authority claims.
              </p>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: SOLVE THIS ISSUE (HVAC TROUBLESHOOTING SUITE)      */}
        {/* ======================================================== */}
        {activeTab === 'SOLVE_ISSUE' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 text-xs text-amber-200 space-y-1">
              <div className="flex items-center space-x-2 font-bold text-amber-300">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>dyAI HVAC Engineering Issue Resolution & Troubleshooting Suite</span>
              </div>
              <p className="text-[11px] text-amber-200/80 leading-relaxed">
                Select an equipment category, target symptoms, or enter a custom site blocker. dyAI will synthesize an authoritative 12-point engineering package with ranked root causes, troubleshooting sequences, and draft communications.
              </p>
            </div>

            {/* Target Project & Category Selector */}
            <div className="space-y-3 bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Target Project</label>
                  <select
                    value={currentProjectFocus?.id || ''}
                    onChange={(e) => {
                      const match = safeProjects.find((p) => p.id === e.target.value);
                      if (match) {
                        setCurrentProjectFocus(match);
                        if (onSelectProject) onSelectProject(match);
                      }
                    }}
                    className="w-full bg-slate-900 border border-slate-700 text-slate-100 rounded-lg p-2.5 outline-none focus:border-amber-400"
                  >
                    {safeProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.projectName} ({p.projectNumber})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1">HVAC System Category</label>
                  <select
                    value={solveCategory}
                    onChange={(e) => {
                      setSolveCategory(e.target.value);
                      const cat = HVAC_CATEGORIES.find((c) => c.id === e.target.value);
                      if (cat && cat.symptoms.length > 0) {
                        setSelectedSymptom(cat.symptoms[0]);
                      }
                    }}
                    className="w-full bg-slate-900 border border-slate-700 text-slate-100 rounded-lg p-2.5 outline-none focus:border-amber-400 font-semibold"
                  >
                    {HVAC_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Symptom Picker */}
              <div>
                <label className="block text-slate-400 font-bold mb-1">Observed Technical Symptom</label>
                <select
                  value={selectedSymptom}
                  onChange={(e) => setSelectedSymptom(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-slate-100 rounded-lg p-2.5 outline-none focus:border-amber-400"
                >
                  {(HVAC_CATEGORIES.find((c) => c.id === solveCategory)?.symptoms || []).map((sym, idx) => (
                    <option key={idx} value={sym}>
                      {sym}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">
                  Additional Site Observations / Specific Readings (Optional)
                </label>
                <input
                  type="text"
                  value={customIssueDesc}
                  onChange={(e) => setCustomIssueDesc(e.target.value)}
                  placeholder="e.g. Entering water 14°C, Leaving water 12°C (Delta T 2.0°C), Alarm code A1 on Chiller #02"
                  className="w-full bg-slate-900 border border-slate-700 text-slate-100 rounded-lg p-2.5 outline-none focus:border-amber-400"
                />
              </div>

              <button
                onClick={handleSolveIssue}
                disabled={solveLoading || !currentProjectFocus}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-lg transition-colors flex items-center justify-center space-x-2 shadow-md"
              >
                {solveLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Synthesizing HVAC Engineering Resolution Package...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>Generate Engineering Resolution Package</span>
                  </>
                )}
              </button>
            </div>

            {/* Solution Output */}
            {solutionOutput && (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-bold text-amber-300 flex items-center space-x-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>12-Point Engineering Resolution Package Ready</span>
                  </span>
                  <button
                    onClick={() => copyToClipboard(solutionOutput)}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-semibold flex items-center space-x-1"
                  >
                    {copiedSolution ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedSolution ? 'Copied!' : 'Copy Package'}</span>
                  </button>
                </div>

                <div className="text-xs text-slate-200 leading-relaxed font-mono whitespace-pre-wrap max-h-96 overflow-y-auto p-3 bg-slate-900/90 rounded-lg border border-slate-800">
                  {solutionOutput}
                </div>

                {/* Proposed Action Confirmation Section */}
                {proposedActionItem && onAddActionItem && (
                  <div className="p-3 bg-sky-950/60 border border-sky-500/30 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 text-xs text-sky-300 font-bold">
                        <CheckCircle2 className="w-4 h-4 text-sky-400" />
                        <span>Proposed Action Item Ready for Creation</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">Assignee: {proposedActionItem.assignee}</span>
                    </div>
                    <p className="text-xs text-slate-200 font-semibold">{proposedActionItem.title}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-400">Target Date: {proposedActionItem.dueDate}</span>
                      <button
                        onClick={handleConfirmCreateAction}
                        className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded-lg transition-colors shadow flex items-center space-x-1"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Confirm & Create Action</span>
                      </button>
                    </div>
                  </div>
                )}

                {actionCreatedFeedback && (
                  <div className="p-2.5 bg-emerald-950/80 border border-emerald-500/40 rounded-lg text-emerald-200 text-xs flex items-center space-x-2 animate-fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>{actionCreatedFeedback}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: COMMISSIONING READINESS GATE                      */}
        {/* ======================================================== */}
        {activeTab === 'COMMISSIONING_GATE' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-black text-white uppercase tracking-wider">
                    Commissioning Readiness Gate Engine
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Rigorous gate verification based on physical readiness and approved submittals.
                  </p>
                </div>
                {commissioningGates && (
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border ${
                      commissioningGates.overallGate === 'READY'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : commissioningGates.overallGate === 'READY_WITH_COMMENTS'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    }`}
                  >
                    {commissioningGates.overallGate.replace(/_/g, ' ')}
                  </span>
                )}
              </div>

              {/* Gate Checklist */}
              {commissioningGates ? (
                <div className="space-y-2.5 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex items-center justify-between">
                      <span className="text-slate-300">Approved MSRA</span>
                      <span className={`font-bold ${commissioningGates.hasApprovedMsra ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {commissioningGates.hasApprovedMsra ? 'PASSED' : 'MISSING'}
                      </span>
                    </div>
                    <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex items-center justify-between">
                      <span className="text-slate-300">Approved MIR</span>
                      <span className={`font-bold ${commissioningGates.hasApprovedMir ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {commissioningGates.hasApprovedMir ? 'PASSED' : 'MISSING'}
                      </span>
                    </div>
                    <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex items-center justify-between">
                      <span className="text-slate-300">Approved WIR (Installation)</span>
                      <span className={`font-bold ${commissioningGates.hasApprovedWir ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {commissioningGates.hasApprovedWir ? 'PASSED' : 'MISSING'}
                      </span>
                    </div>
                    <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex items-center justify-between">
                      <span className="text-slate-300">Water Quality Hold Point (WQR)</span>
                      <span className={`font-bold ${commissioningGates.waterPassed ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {commissioningGates.waterPassed ? 'PASSED' : 'HOLD POINT'}
                      </span>
                    </div>
                    <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex items-center justify-between">
                      <span className="text-slate-300">Electrical Permanent Power</span>
                      <span className={`font-bold ${commissioningGates.powerReady ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {commissioningGates.powerReady ? 'READY' : 'PENDING'}
                      </span>
                    </div>
                    <div className="p-2.5 bg-slate-900 rounded-lg border border-slate-800 flex items-center justify-between">
                      <span className="text-slate-300">BMS / CPM Interlocks</span>
                      <span className={`font-bold ${commissioningGates.bmsReady ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {commissioningGates.bmsReady ? 'READY' : 'PENDING'}
                      </span>
                    </div>
                  </div>

                  {/* Blockers list */}
                  {commissioningGates.blockers.length > 0 ? (
                    <div className="p-3 bg-rose-950/40 border border-rose-500/30 rounded-xl space-y-1.5">
                      <div className="flex items-center space-x-2 text-rose-300 font-bold text-xs">
                        <AlertTriangle className="w-4 h-4 text-rose-400" />
                        <span>Active Commissioning Blockers ({commissioningGates.blockers.length})</span>
                      </div>
                      <ul className="list-disc list-inside text-xs text-rose-200/90 space-y-1">
                        {commissioningGates.blockers.map((b, idx) => (
                          <li key={idx}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-xl flex items-center space-x-2 text-emerald-200 text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>All mechanical, water, electrical, and submittal gates are satisfied for commissioning.</span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400">Select a target project above to evaluate gate readiness.</p>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 4: WATER QUALITY LAB CENTER                          */}
        {/* ======================================================== */}
        {activeTab === 'WATER_QUALITY' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-black text-white uppercase tracking-wider">
                    Closed Loop Water Quality Control Center
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Evaluates laboratory test certificates against Daikin Chiller & ASHRAE guidelines.
                  </p>
                </div>
                <Droplets className="w-5 h-5 text-cyan-400" />
              </div>

              {/* Lab Parameters Form */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-1">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">pH Value (7.5 - 9.0)</label>
                  <input
                    type="text"
                    value={wqrParams.pH}
                    onChange={(e) => setWqrParams({ ...wqrParams, pH: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">TDS (≤ 1500 ppm)</label>
                  <input
                    type="text"
                    value={wqrParams.tds}
                    onChange={(e) => setWqrParams({ ...wqrParams, tds: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Conductivity (≤ 2000 µS/cm)</label>
                  <input
                    type="text"
                    value={wqrParams.conductivity}
                    onChange={(e) => setWqrParams({ ...wqrParams, conductivity: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Dissolved Iron (≤ 0.5 mg/L)</label>
                  <input
                    type="text"
                    value={wqrParams.iron}
                    onChange={(e) => setWqrParams({ ...wqrParams, iron: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Chlorides (≤ 100 mg/L)</label>
                  <input
                    type="text"
                    value={wqrParams.chlorides}
                    onChange={(e) => setWqrParams({ ...wqrParams, chlorides: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-100 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Glycol % (0 - 40%)</label>
                  <input
                    type="text"
                    value={wqrParams.glycol}
                    onChange={(e) => setWqrParams({ ...wqrParams, glycol: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Testing Laboratory</label>
                  <input
                    type="text"
                    value={wqrParams.lab}
                    onChange={(e) => setWqrParams({ ...wqrParams, lab: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Sample Date</label>
                  <input
                    type="date"
                    value={wqrParams.sampleDate}
                    onChange={(e) => setWqrParams({ ...wqrParams, sampleDate: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-100"
                  />
                </div>
              </div>

              <button
                onClick={handleEvaluateWaterQuality}
                className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold rounded-lg transition-colors shadow flex items-center justify-center space-x-2 text-xs"
              >
                <Droplets className="w-4 h-4" />
                <span>Evaluate Lab Certificate Against Daikin Criteria</span>
              </button>

              {/* Water Quality Assessment Output */}
              {wqrResult && (
                <div className={`p-4 rounded-xl border space-y-2.5 text-xs ${
                  wqrResult.status === 'ACCEPTABLE'
                    ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                    : wqrResult.status === 'CONDITIONAL'
                    ? 'bg-amber-950/60 border-amber-500/40 text-amber-200'
                    : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                }`}>
                  <div className="flex items-center justify-between font-bold">
                    <span>Result: {wqrResult.status}</span>
                    <span className="text-[10px] opacity-80">{wqrResult.evaluatedAt}</span>
                  </div>
                  <p className="font-semibold">{wqrResult.recommendation}</p>
                  {wqrResult.issues.length > 0 && (
                    <div className="pt-1 border-t border-slate-800 space-y-1">
                      <span className="font-bold block">Detected Non-Conformances:</span>
                      <ul className="list-disc list-inside space-y-0.5 opacity-90">
                        {wqrResult.issues.map((iss: string, idx: number) => (
                          <li key={idx}>{iss}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 5: DAILY EXECUTIVE BRIEFING                          */}
        {/* ======================================================== */}
        {activeTab === 'DAILY_SUMMARY' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-200">Daily Executive Briefing</h3>
                <p className="text-[11px] text-slate-400">
                  Calculated from live project databases, delay logs, and submittal matrices.
                </p>
              </div>
              <button
                onClick={handleGenerateDailySummary}
                disabled={summaryLoading}
                className="px-3 py-1.5 bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/30 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${summaryLoading ? 'animate-spin' : ''}`} />
                <span>Refresh Briefing</span>
              </button>
            </div>

            {/* Quick Metrics Bar */}
            {summaryStats && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg">
                  <span className="text-slate-400 text-[10px] block">Active Projects</span>
                  <span className="text-sm font-black text-white">{summaryStats.total}</span>
                </div>
                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg">
                  <span className="text-slate-400 text-[10px] block">Average Progress</span>
                  <span className="text-sm font-black text-sky-400">{summaryStats.avgProgress}%</span>
                </div>
                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg">
                  <span className="text-slate-400 text-[10px] block">Delayed Projects</span>
                  <span className={`text-sm font-black ${summaryStats.delayed > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {summaryStats.delayed}
                  </span>
                </div>
                <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg">
                  <span className="text-slate-400 text-[10px] block">Commissioning</span>
                  <span className="text-sm font-black text-emerald-400">{summaryStats.commissioning}</span>
                </div>
              </div>
            )}

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 leading-relaxed font-mono whitespace-pre-wrap min-h-[350px]">
              {summaryLoading ? (
                <div className="flex flex-col items-center justify-center py-16 text-sky-400 space-y-2">
                  <RefreshCw className="w-6 h-6 animate-spin" />
                  <p>Calculating portfolio statistics and synthesizing executive briefing...</p>
                </div>
              ) : dailySummary ? (
                dailySummary
              ) : (
                'Loading daily executive briefing...'
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
