export type UserRole = 'SYSTEM_OWNER' | 'ADMIN' | 'PROJECT_MANAGER' | 'PROJECT_ENGINEER' | 'MANAGEMENT' | 'VIEWER';

export interface User {
  id: string;
  name: string;
  email: string;
  memberCode?: string; // Unique Member Code (e.g. Yahia98, Nasr01, Syed02, Munwe03, Vaisakh04)
  tokenStatus?: 'ACTIVE' | 'SUSPENDED' | 'REVOKED';
  role: UserRole;
  title: string;
  department: string;
  avatarUrl?: string;
  assignedProjectIds: string[]; // For Project Engineers & Managers
  isActive: boolean;
  mfaEnabled?: boolean;
  passkeyRegistered?: boolean;
  isSystemOwner?: boolean;
  sessionMode?: 'YAHIA_NORMAL' | 'YAHIA_DEVELOPER' | 'STANDARD';
  approvedDevices?: string[]; // Device fingerprints approved for this user
  temporaryAccessExpiry?: string; // Optional temporary access expiration
  createdAt: string;
  lastLogin?: string;
  activeSessionsCount?: number;
}

export interface MemberAccessInfo {
  id: string;
  name: string;
  email: string;
  memberCode: string;
  role: UserRole;
  tokenStatus: 'ACTIVE' | 'SUSPENDED' | 'REVOKED';
  lastLogin?: string;
  sessionsCount: number;
  isSystemOwner?: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface DeviceApprovalRequest {
  id: string;
  userEmail: string;
  userName: string;
  deviceFingerprint: string;
  deviceName: string;
  ipAddress: string;
  browser: string;
  requestedAt: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  approvedBy?: string;
  approvedAt?: string;
}

export interface MagicLinkToken {
  id: string;
  token: string;
  projectId: string;
  projectName: string;
  clientEmail?: string;
  requiresOtp?: boolean;
  otpCode?: string;
  generatedBy: string;
  generatedByEmail: string;
  generatedAt: string;
  expiresAt: string;
  isSingleUse: boolean;
  isRevoked: boolean;
  usedCount: number;
  lastAccessedAt?: string;
  scope: {
    canViewMilestones: boolean;
    canViewEquipment: boolean;
    canViewCommissioning: boolean;
    canViewPhotos: boolean;
    canViewSnags: boolean;
    canViewDocuments: boolean;
  };
}

export interface PermissionGrant {
  id: string;
  userEmail: string;
  projectId: string;
  accessLevel: 'EDIT' | 'VIEW';
  grantedBy: string;
  grantedAt: string;
  expiresAt?: string; // Optional permission expiration
  notes?: string;
}

export interface SecuritySession {
  sessionId: string;
  userEmail: string;
  userName: string;
  ipAddress: string;
  device: string;
  browser: string;
  location: string;
  loginTime: string;
  lastActivity: string;
  isCurrentSession?: boolean;
}

export interface RecycleBinItem {
  id: string;
  itemType: 'PROJECT' | 'DOCUMENT' | 'SNAG' | 'INSPECTION' | 'REPORT';
  title: string;
  projectNumber?: string;
  deletedBy: string;
  deletedAt: string;
  retentionDaysRemaining: number;
  data: any;
}

export type ProjectStatus = 'ON_TRACK' | 'ATTENTION_REQUIRED' | 'AT_RISK' | 'DELAYED' | 'COMPLETED' | 'IN_PROGRESS';

export interface PhaseProgress {
  engineering: number;
  materialSubmittal: number;
  procurement: number;
  delivery: number;
  installation: number;
  electricalWorks: number;
  mechanicalWorks: number;
  controlsBms: number;
  testingCommissioning: number;
  documentation: number;
  handover: number;
}

export interface Milestone {
  id: string;
  title: string;
  plannedDate: string;
  actualDate?: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'DELAYED';
  isQrVisible: boolean;
  assignedTo?: string;
}

export type EquipmentCategory = 'CHILLER' | 'AHU' | 'FAHU' | 'PUMP' | 'FCU' | 'VRV' | 'DX_UNIT' | 'CONTROLS';
export type EquipmentStatus = 'ORDERED' | 'DELIVERED' | 'INSTALLED' | 'PIPING_CONNECTED' | 'POWER_CONNECTED' | 'COMMISSIONED' | 'IN_WARRANTY';

export interface HvacEquipment {
  id: string;
  tagNo: string;
  category: EquipmentCategory;
  modelNumber: string;
  serialNumber?: string;
  locationArea: string;
  status: EquipmentStatus;
  deliveryDate?: string;
  installationDate?: string;
  commissioningDate?: string;
  warrantyExpiryDate?: string;
  notes?: string;
  isQrVisible: boolean;
}

export interface CommissioningTask {
  id: string;
  systemName: string;
  waterQualityCheck: 'PENDING' | 'PASSED' | 'FAILED' | 'N_A';
  electricalPowerReady: 'PENDING' | 'READY' | 'FAILED';
  bmsControlsReady: 'PENDING' | 'READY' | 'FAILED';
  tabBalancingReady: 'PENDING' | 'PASSED' | 'FAILED';
  overallStatus: 'NOT_READY' | 'READY_FOR_COMMISSIONING' | 'IN_PROGRESS' | 'COMMISSIONED';
  commissionedBy?: string;
  commissionedDate?: string;
  remarks?: string;
  isQrVisible: boolean;
}

export type DelayCategory = 'CLIENT' | 'CONSULTANT' | 'DAIKIN' | 'SUBCONTRACTOR' | 'MATERIAL' | 'ACCESS' | 'SHUTDOWN' | 'TECHNICAL';

export interface DelayRecord {
  id: string;
  title: string;
  category: DelayCategory;
  impactDays: number;
  description: string;
  mitigationAction: string;
  responsibleOwner: string;
  dueDate: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED';
  identifiedDate: string;
}

export interface ClientAction {
  id: string;
  item: string;
  requiredAction: string;
  impactOnSchedule: string;
  responsiblePerson: string;
  dueDate: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'OVERDUE' | 'COMPLETED';
  dateRaised: string;
}

export type DocumentCategory = 
  | 'Contract / LOA'
  | 'Scope of Work'
  | 'Material Submittal'
  | 'Method Statement'
  | 'Risk Assessment'
  | 'Shop Drawing'
  | 'As-Built Drawing'
  | 'MIR'
  | 'WIR'
  | 'Testing & Commissioning'
  | 'Water Quality Report'
  | 'Heat Load Calculation'
  | 'Pump Head Calculation'
  | 'Structural Report'
  | 'O&M Manual'
  | 'Warranty'
  | 'Training Documents'
  | 'Completion Report'
  | 'Snag List'
  | 'Handover Documents'
  | 'Other Documents';

export type DocumentStatus = 'REQUIRED' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'PENDING' | 'N_A';

export type DocumentClassification = 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'MANAGEMENT_ONLY' | 'DEVELOPER_ONLY';

export type SubmissionCategory =
  | 'Material Submittal'
  | 'MIR'
  | 'WIR'
  | 'NWP'
  | 'NCR'
  | 'CAR'
  | 'SOR'
  | 'SOR Reply'
  | 'Sample'
  | 'Reports'
  | 'Method Statement'
  | 'Shop Drawing'
  | 'As-Built Drawing'
  | 'Test Report'
  | 'Other';

export type SubmissionStatus =
  | 'APPROVED'
  | 'APPROVED_WITH_COMMENTS'
  | 'REJECTED'
  | 'UNDER_REVIEW'
  | 'PENDING'
  | 'HOLD'
  | 'RESUBMISSION_REQUIRED'
  | 'CLOSED'
  | 'NOT_SUBMITTED';

export interface SubmissionRevision {
  id: string;
  documentId: string;
  revisionNumber: string; // e.g. "Rev.00", "Rev.01", "Rev.02"
  submissionNumber: number;
  dateType?: 'SUBMISSION' | 'RECEIVED';
  submissionDate: string; // Original exact date format preserved
  receivedDate?: string;
  replyDate?: string;
  status: SubmissionStatus | string;
  actualStatus?: string;
  consultantComments?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  submittedBy?: string;
  reviewedBy?: string;
  createdAt: string;
}

export interface SubmissionDocument {
  id: string;
  projectId: string;
  category: SubmissionCategory | string;
  sn: number;
  item: string; // Description / Title
  referenceNumber: string; // e.g. "DAI-ADMM-01", "DAI-ADMM-MIR-01"
  discipline?: 'HVAC' | 'MECHANICAL' | 'ELECTRICAL' | 'PLUMBING' | 'BMS' | 'CIVIL' | 'SAFETY' | 'GENERAL';
  currentRevision: string; // "Rev.00", "Rev.01"
  currentStatus: SubmissionStatus | string;
  actualStatus: string; // "Approved", "Approved as Noted", "Revise and Resubmit", etc.
  remarks?: string;
  consultant?: string;
  contractor?: string;
  firstSubmissionDate: string;
  latestSubmissionDate: string;
  latestReplyDate?: string;
  daysPending?: number;
  revisions: SubmissionRevision[];
  createdBy: string;
  createdAt: string;
  lastUpdated: string;
}

export interface DocumentRevision {
  id: string;
  revNumber: string; // e.g. "Rev.00", "Rev.01", "Rev.02"
  submissionDate: string;
  status: 'APPROVED' | 'REJECTED' | 'UNDER_REVIEW' | 'SUPERSEDED' | 'PENDING';
  reviewerComments?: string;
  reviewedBy?: string;
  reviewDate?: string;
  fileUrl?: string;
  isCurrent: boolean;
}

export interface DigitalSignOff {
  id: string;
  signType: 'PREPARED_BY' | 'CHECKED_BY' | 'APPROVED_BY' | 'CLIENT_SIGN';
  signerName: string;
  signerEmail: string;
  signerRole: string;
  signedAt: string;
  tokenCertificate: string; // Cryptographic hash signature token
  comments?: string;
  revision?: string;
}

export interface ProjectDocument {
  id: string;
  title: string;
  category: DocumentCategory;
  revision: string;
  status: DocumentStatus;
  classification?: DocumentClassification;
  submissionDate?: string;
  approvalDate?: string;
  uploadedBy: string;
  lastUpdatedBy: string;
  fileUrl?: string;
  isQrVisible: boolean; // Default false (INTERNAL ONLY)
  internalNotes?: string;
  revisions?: DocumentRevision[];
  revisionsHistory?: DocumentRevision[];
  signOffs?: DigitalSignOff[];
}

export interface SnagItem {
  id: string;
  title: string;
  locationArea: string;
  subcontractor: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'OPEN' | 'ASSIGNED' | 'RECTIFICATION_IN_PROGRESS' | 'SUBMITTED_FOR_INSPECTION' | 'CLOSED';
  identifiedDate: string;
  closedDate?: string;
  beforePhotoUrl?: string;
  afterPhotoUrl?: string;
  remarks?: string;
}

// =========================================================================
// RAID REGISTER (Risks | Actions | Issues | Decisions)
// =========================================================================
export type RaidCategory = 'RISK' | 'ACTION' | 'ISSUE' | 'DECISION';
export type RaidSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type RaidProbability = 'HIGH' | 'MEDIUM' | 'LOW';
export type RaidStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | 'ESCALATED';

export interface RaidItem {
  id: string;
  referenceNo?: string;
  category: RaidCategory;
  title: string;
  description: string;
  impact: RaidSeverity;
  probability?: RaidProbability;
  severity: RaidSeverity;
  owner: string;
  assignedTo?: string;
  dueDate: string;
  status: RaidStatus;
  mitigation: string;
  escalation: string;
  dateRaised: string;
  resolvedDate?: string;
  costImpactAed?: number;
  scheduleImpactDays?: number;
  relatedEquipmentTag?: string;
  source?: string;
}

// =========================================================================
// RFI / TECHNICAL QUERY REGISTER
// =========================================================================
export type RfiDiscipline = 'MECHANICAL' | 'ELECTRICAL' | 'CONTROLS_BMS' | 'PIPING' | 'CIVIL_STRUCTURAL' | 'ACOUSTIC' | 'GENERAL';
export type RfiStatus = 'DRAFT' | 'SUBMITTED' | 'UNDER_REVIEW' | 'REPLIED' | 'CLOSED' | 'OVERDUE';
export type RfiImpactType = 'NONE' | 'COST' | 'SCHEDULE' | 'COST_AND_SCHEDULE' | 'QUALITY';

export interface RfiItem {
  id: string;
  referenceNumber: string;
  discipline: RfiDiscipline;
  subject: string;
  question: string;
  proposedSolution?: string;
  raisedBy: string;
  sentTo: string;
  dateRaised: string;
  requiredByDate: string;
  replyDate?: string;
  status: RfiStatus;
  impact: RfiImpactType;
  costImpactAed?: number;
  scheduleImpactDays?: number;
  consultantReply?: string;
  reviewedBy?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  daysPending?: number;
}

// =========================================================================
// VARIATION & CHANGE CONTROL REGISTER
// =========================================================================
export type VariationReason = 'CLIENT_REQUEST' | 'SITE_CONDITION' | 'DESIGN_DISCREPANCY' | 'AUTHORITY_REQUIREMENT' | 'VALUE_ENGINEERING' | 'SITE_MODIFICATION';
export type VariationStatus = 'IDENTIFIED' | 'SUBMITTED' | 'UNDER_EVALUATION' | 'APPROVED' | 'REJECTED' | 'INVOICED';

export interface VariationItem {
  id: string;
  variationNumber: string;
  title: string;
  description: string;
  reason: VariationReason;
  technicalImpact: string;
  costImpactAed: number;
  approvedAmountAed?: number;
  scheduleImpactDays: number;
  dateRaised: string;
  dateSubmitted?: string;
  dateApproved?: string;
  dateRejected?: string;
  status: VariationStatus;
  raisedBy: string;
  consultantApprovalRef?: string;
  clientApprovalRef?: string;
  notes?: string;
}

// =========================================================================
// SHUTDOWN, PTW & ACCESS CONTROL REGISTER
// =========================================================================
export type PermitType = 
  | 'PTW' 
  | 'HOT_WORK' 
  | 'ELECTRICAL_SHUTDOWN' 
  | 'CHILLED_WATER_DRAIN' 
  | 'LOTO' 
  | 'CRANE_LIFTING' 
  | 'ROOF_ACCESS' 
  | 'NIGHT_WORK' 
  | 'CONFINED_SPACE'
  | 'GAS_LINE_ISOLATION';

export type PermitStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'ACTIVE' | 'CLOSED' | 'EXPIRED' | 'REJECTED';
export type ApprovalStatus = 'REQUIRED' | 'APPROVED' | 'PENDING' | 'NA';

export interface ShutdownPtwRecord {
  id: string;
  permitType: PermitType;
  referenceNo: string;
  workDescription: string;
  locationArea: string;
  subcontractor: string;
  safetyOfficer: string;
  validFrom: string;
  validTo: string;
  clientApproval: ApprovalStatus;
  clientApprovalRef?: string;
  fmApproval: ApprovalStatus;
  fmApprovalRef?: string;
  lotoApplied: boolean;
  lotoTagNumbers?: string;
  status: PermitStatus;
  emergencyContact: string;
  riskAssessmentAttached: boolean;
  notes?: string;
}

// =========================================================================
// PROJECT DECISION LOG
// =========================================================================
export type DecisionStatus = 'IMPLEMENTED' | 'IN_PROGRESS' | 'PENDING_CONFIRMATION' | 'SUPERSEDED';

export interface ProjectDecisionItem {
  id: string;
  decisionNumber: string;
  title: string;
  decision: string;
  decidedBy: string;
  date: string;
  reason: string;
  impact: string;
  evidence: string;
  followUpAction: string;
  responsiblePerson: string;
  status: DecisionStatus;
}

// =========================================================================
// MEETINGS & MOM MODULE
// =========================================================================
export interface MomAttendee {
  name: string;
  organization: string;
  role: string;
  email?: string;
}

export interface MomActionItem {
  id: string;
  itemNo: string;
  description: string;
  responsible: string;
  organization: string;
  dueDate: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'CLOSED';
}

export interface MeetingMomRecord {
  id: string;
  meetingNumber: string;
  meetingTitle: string;
  meetingDate: string;
  location: string;
  client: string;
  consultant: string;
  contractor: string;
  attendees: MomAttendee[];
  discussionSummary: string;
  decisions: string[];
  actionItems: MomActionItem[];
  draftedBy: string;
  status: 'DRAFT' | 'CONFIRMED' | 'DISTRIBUTED';
}

// =========================================================================
// SUBCONTRACTOR SCORECARD
// =========================================================================
export interface SubcontractorScorecard {
  subcontractorName: string;
  projectsInvolved: string[];
  scheduleScore: number;       // 0 - 100 based on milestone punctuality
  qualityScore: number;        // 0 - 100 based on inspection pass rate
  ncrCount: number;            // Number of open/issued NCRs
  snagsCount: number;          // Snag resolution index
  documentationScore: number;  // 0 - 100 based on submittal turnaround
  responsivenessScore: number; // 0 - 100 based on delay resolution
  tcScore: number;             // 0 - 100 based on testing & commissioning pass
  overallRating: number;       // Composite calculation
  grade: 'A' | 'B' | 'C' | 'D';
  totalManHours: number;
  incidentFreeHours: number;
}

export interface PermitRecord {
  id: string;
  permitType: 'PTW' | 'GATE_PASS' | 'SHUTDOWN' | 'HOT_WORK' | 'LIFTING' | 'ACCESS';
  referenceNo: string;
  validFrom: string;
  validTo: string;
  approvedBy: string;
  status: 'APPROVED' | 'PENDING' | 'EXPIRED' | 'REJECTED';
  locationArea: string;
}

export interface ManpowerAttendance {
  id: string;
  date: string;
  subcontractor: string;
  supervisorName: string;
  technicianCount: number;
  totalManHours: number;
  workArea: string;
  remarks?: string;
}

export interface VariationRecord {
  id: string;
  title: string;
  scopeDescription: string;
  reasonCategory: 'CLIENT_REQUEST' | 'SITE_CONDITION' | 'DESIGN_REVISION' | 'REGULATORY';
  estimatedCostAed: number;
  approvedAmountAed?: number;
  status: 'IDENTIFIED' | 'QUOTATION_SUBMITTED' | 'APPROVED' | 'REJECTED' | 'INVOICED';
  dateRaised: string;
  approvedDate?: string;
}

export interface EngineeringCalculation {
  id: string;
  calcType: 'HEAT_LOAD' | 'PUMP_HEAD' | 'DUCT_SIZING' | 'ELECTRICAL_LOAD';
  title: string;
  summaryResult: string;
  conductedBy: string;
  date: string;
  approvedByConsultant?: string;
  fileUrl?: string;
}

export interface EquipmentComparison {
  id: string;
  category: string;
  existingUnit: { model: string; capacityKw: number; powerKw: number; refrigerant: string };
  proposedDaikinUnit: { model: string; capacityKw: number; powerKw: number; refrigerant: string; efficiencyCop: number };
  energySavingsPercent: number;
  engineeringConclusion: string;
}

export interface ProgressPhoto {
  id: string;
  url: string;
  title: string;
  areaLocation: string;
  photoDate: string;
  uploadedBy: string;
  stage: 'BEFORE' | 'DURING' | 'AFTER';
  isQrVisible: boolean; // Default false
}

export interface ProgressUpdate {
  id: string;
  date: string;
  overallPercentage: number;
  completedActivities: string[];
  currentActivities: string[];
  upcomingActivities: string[];
  generalRemarks: string;
  internalRemarks?: string; // Private Daikin comments
  delayReasonCategory?: DelayCategory | 'NONE';
  delayReasonDetails?: string;
  submittedBy: string;
  createdByEmail?: string;
  createdByUserId?: string;
  visibility?: 'TEAM' | 'ONLY_ME';
  isPersonalNote?: boolean;
  status: 'DRAFT' | 'PENDING_PM_REVIEW' | 'APPROVED' | 'REJECTED' | 'REVISION_REQUESTED';
  pmComments?: string;
  approvedBy?: string;
  approvedAt?: string;
  isQrVisible: boolean; // Only published once approved & flagged
}

export interface QrCodeConfig {
  qrCodeId: string;
  isActive: boolean;
  expiryDate?: string;
  generatedAt: string;
  generatedBy: string;
  publicAccessUrl: string;
}

export interface Project {
  id: string;
  projectNumber: string;
  projectName: string;
  client: string;
  consultant?: string;
  mainContractor?: string;
  fmCompany?: string;
  location: string;
  projectManagerId: string;
  projectManagerName: string;
  projectEngineerIds: string[];
  projectEngineerNames: string[];
  
  plannedStartDate?: string;
  startDate?: string;
  actualStartDate?: string;
  plannedCompletionDate?: string;
  targetEndDate?: string;
  forecastCompletionDate?: string;
  actualCompletionDate?: string;

  // Baseline vs Current Forecast Tracking
  baselineStartDate?: string;
  baselineFinishDate?: string;
  currentForecastStartDate?: string;
  currentForecastFinishDate?: string;
  scheduleVarianceDays?: number;
  criticalPathActivity?: string;

  status: ProjectStatus;
  healthScore?: number; // 0 to 100
  
  phaseProgress?: PhaseProgress;
  overallProgress: number;
  plannedProgress?: number;

  milestones?: Milestone[];
  equipment?: HvacEquipment[];
  commissioning?: CommissioningTask[];
  delays?: DelayRecord[];
  clientActions?: ClientAction[];
  documents?: ProjectDocument[];
  submissionDocuments?: SubmissionDocument[];
  photos?: ProgressPhoto[];
  updates?: ProgressUpdate[];
  snags?: SnagItem[];
  permits?: PermitRecord[];
  manpower?: ManpowerAttendance[];
  variations?: VariationItem[];
  raidItems?: RaidItem[];
  rfis?: RfiItem[];
  shutdownPermits?: ShutdownPtwRecord[];
  decisionLog?: ProjectDecisionItem[];
  meetings?: MeetingMomRecord[];
  calculations?: EngineeringCalculation[];
  equipmentComparisons?: EquipmentComparison[];
  stageGates?: StageGate[];
  technicalReadings?: HvacTechnicalReading[];
  healthDetails?: ProjectHealthDetails;
  templateType?: string;

  qrConfig?: QrCodeConfig;
  
  publicRemarks?: string;
  scopeSummary?: string;
  internalNotes?: string;
  commercialValueAed?: number;

  sorNumber?: string;
  criticality?: 'H' | 'M' | 'L' | 'NOT_SET';
  blockerCategory?: string;
  nextActionToClose?: string;
  quarter?: string;
  inCharge?: string;
  inCharge2?: string;
  remainingValueAed?: number;
  whyPendingDetails?: string;

  // Extended Excel Import Fields & Team Members
  ownerUserId?: string;
  ownerName?: string;
  ownerEmail?: string;
  memberCode?: string;
  subcontractor?: string;
  equipmentSummary?: string;
  paymentTerms?: string;
  coatingPumps?: string;
  csm?: string;
  buyback?: string;
  subcInvoicePending?: string;
  completionInvoices?: string;
  tasksRemarks?: string;
  issuesAtSite?: string;
  variationsSummary?: string;
  phases?: any[];
  customFields?: Record<string, any>;
  members?: ProjectMember[];
  
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMember {
  id?: string;
  projectId?: string;
  projectNumber?: string;
  projectName?: string;
  userId: string;
  userName: string;
  userEmail: string;
  permission: 'view' | 'edit' | 'admin';
  projectRole: string;
  assignmentSource?: string;
  assignedAt?: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  userName: string;
  userEmail: string;
  userRole?: string;
  projectId?: string;
  projectName?: string;
  action: string;
  details: string;
  previousValue?: string;
  newValue?: string;
  equipmentTag?: string;
  fieldName?: string;
  category?: 'EQUIPMENT' | 'PROJECT' | 'SECURITY' | 'DOCUMENT' | 'USER';
}

export interface SystemNotification {
  id: string;
  type: 'DELAY' | 'APPROVAL' | 'DEADLINE' | 'WIR_MIR' | 'COMMISSIONING' | 'WARRANTY';
  title: string;
  message: string;
  projectId: string;
  projectName: string;
  targetUserEmail?: string;
  recipientUserId?: string;
  createdAt: string;
  isRead: boolean;
}

export interface UserPreferences {
  userId: string;
  favoriteProjectIds: string[];
  defaultView: 'MY_PROJECTS' | 'ALL' | 'COMMISSIONING';
  theme?: 'dark' | 'light';
  savedFilters?: Record<string, any>;
  tableColumnVisibility?: Record<string, boolean>;
  notificationDigest?: 'INSTANT_CRITICAL_ONLY' | 'DAILY_DIGEST' | 'WEEKLY_DIGEST' | 'ALL_REALTIME';
}

// =========================================================================
// HVAC TECHNICAL COMMISSIONING READINGS & EQUIPMENT DIGITAL PASSPORT
// =========================================================================
export interface HvacTechnicalReading {
  id: string;
  equipmentId: string;
  equipmentTag: string;
  recordedAt: string;
  recordedBy: string;
  voltageR?: number;
  voltageY?: number;
  voltageB?: number;
  currentR?: number;
  currentY?: number;
  currentB?: number;
  chwEnteringTemp?: number; // °C
  chwLeavingTemp?: number; // °C
  deltaT?: number; // °C
  waterFlowRate?: number; // GPM or L/s
  differentialPressure?: number; // kPa or bar
  suctionPressure?: number; // bar
  dischargePressure?: number; // bar
  compressorRunStatus?: 'NORMAL_RUN' | 'STANDBY' | 'TRIP' | 'PART_LOAD';
  bmsCommunicationStatus?: 'CONNECTED' | 'DISCONNECTED' | 'SIMULATED';
  activeAlarms?: string[];
  notes?: string;
  signOff?: DigitalSignOff;
}

// =========================================================================
// STAGE GATE CONTROL & WORKFLOW
// =========================================================================
export type StageGateName =
  | 'Engineering'
  | 'Approvals'
  | 'Procurement'
  | 'Delivery'
  | 'Installation'
  | 'T&C'
  | 'Snagging'
  | 'Handover';

export interface StageGatePrerequisite {
  id: string;
  name: string;
  description: string;
  satisfied: boolean;
  mandatory: boolean;
  evidenceType?: 'DOCUMENT' | 'READING' | 'CHECKLIST' | 'APPROVAL' | 'SIGN_OFF';
  evidenceRef?: string;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface StageGate {
  id: string;
  name: StageGateName;
  order: number;
  status: 'LOCKED' | 'PENDING' | 'IN_PROGRESS' | 'PASSED' | 'BLOCKED';
  prerequisites: StageGatePrerequisite[];
  passedDate?: string;
  passedBy?: string;
  signOff?: DigitalSignOff;
  remarks?: string;
}

// =========================================================================
// PROJECT HEALTH ENGINE
// =========================================================================
export interface HealthBlocker {
  id: string;
  category: 'COMMISSIONING' | 'APPROVAL' | 'SCHEDULE' | 'DOCUMENT' | 'SNAG' | 'PAYMENT' | 'DATA';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  title: string;
  detail: string;
  remedialAction: string;
  sourceDocOrTask?: string;
}

export interface ProjectHealthDetails {
  status: 'GREEN' | 'AMBER' | 'RED';
  score: number; // 0-100
  summary: string;
  progressVariance: number; // actual % - planned %
  overdueActionsCount: number;
  pendingWIRCount: number;
  criticalSnagsCount: number;
  missingMandatoryDocsCount: number;
  commissioningBlockersCount: number;
  handoverReadinessPercent: number;
  blockers: HealthBlocker[];
  positiveFactors: string[];
}

// =========================================================================
// DATA QUALITY CHECKER
// =========================================================================
export type DataQualityIssueType =
  | 'MISSING_OWNER'
  | 'DUPLICATE_SOR'
  | 'INVALID_PROGRESS'
  | 'MISSING_VALUE'
  | 'INCONSISTENT_STATUS'
  | 'UNKNOWN_ENGINEER'
  | 'IMPOSSIBLE_DATES'
  | 'MISSING_NEXT_ACTION';

export interface DataQualityIssue {
  id: string;
  projectId: string;
  projectNumber: string;
  projectName: string;
  field: string;
  issueType: DataQualityIssueType;
  severity: 'ERROR' | 'WARNING';
  description: string;
  currentValue: any;
  suggestedFix: string;
}

// =========================================================================
// GLOBAL UNDO & BACKUP
// =========================================================================
export interface UndoRecord {
  id: string;
  timestamp: string;
  actionSummary: string;
  userEmail: string;
  snapshot: Project[];
}

export interface DisasterRecoveryStatus {
  lastSuccessfulBackup: string;
  databaseBackupStatus: 'HEALTHY' | 'DEGRADED' | 'FAILED';
  documentBackupStatus: 'HEALTHY' | 'DEGRADED';
  lastRestoreTest: string;
  appVersion: string;
  lastDeployment: string;
  systemHealth: 'OPTIMAL' | 'WARNING' | 'CRITICAL';
  totalProjectsProtected: number;
  activeSessions: number;
}

// =========================================================================
// DYAI STRUCTURED EVIDENCE & APPROVAL GATE
// =========================================================================
export interface DyAiProposedChange {
  type: 'UPDATE_PROJECT' | 'UPDATE_HEALTH' | 'CLOSE_SNAG' | 'APPROVE_GATE' | 'SEND_ESCALATION';
  projectId: string;
  projectNumber: string;
  projectName: string;
  fieldToChange?: string;
  oldValue?: any;
  newValue?: any;
  description: string;
}

export interface DyAiEvidenceResponse {
  answer: string;
  finding: string;
  reason: string;
  source: string;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  recommendedAction: string;
  proposedChange?: DyAiProposedChange;
}

// =========================================================================
// SECURITY AUTOMATED TEST SUITE (OWASP ASVS 5.0)
// =========================================================================
export interface SecurityTestResult {
  id: string;
  testName: string;
  owaspCategory: string;
  actorEmail: string;
  actorRole: string;
  targetResource: string;
  expectedStatus: number;
  actualStatus: number;
  passed: boolean;
  details: string;
  timestamp: string;
}

// =========================================================================
// GLOBAL DISASTER RECOVERY & UNDO SYSTEM
// =========================================================================
export interface GlobalUndoAction {
  id: string;
  timestamp: string;
  actionType: string;
  description: string;
  authorEmail: string;
  previousStateSnapshot: Project[];
}


