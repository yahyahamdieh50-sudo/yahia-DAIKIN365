import { Milestone, PhaseProgress, EquipmentCategory } from '../types';

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  defaultEquipmentCategory: EquipmentCategory;
  phaseProgress: PhaseProgress;
  milestones: Omit<Milestone, 'id'>[];
}

export const HVAC_PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'chiller-replacement',
    name: 'Chiller Replacement Project',
    description: 'Standard turnkey replacement of air-cooled or water-cooled central chiller units',
    defaultEquipmentCategory: 'CHILLER',
    phaseProgress: {
      engineering: 100,
      materialSubmittal: 100,
      procurement: 50,
      delivery: 0,
      installation: 0,
      electricalWorks: 0,
      mechanicalWorks: 0,
      controlsBms: 0,
      testingCommissioning: 0,
      documentation: 0,
      handover: 0,
    },
    milestones: [
      { title: 'Site Engineering Survey & Structural Load Verification', plannedDate: '2026-08-15', status: 'COMPLETED', isQrVisible: true },
      { title: 'Heat Load & Pump Head Calculations', plannedDate: '2026-08-20', status: 'COMPLETED', isQrVisible: true },
      { title: 'Technical Material Submittal Approval', plannedDate: '2026-08-28', status: 'IN_PROGRESS', isQrVisible: true },
      { title: 'Method Statement & Risk Assessment (MSRA) Approval', plannedDate: '2026-09-05', status: 'PENDING', isQrVisible: true },
      { title: 'Permit to Work (PTW) & Plant Shutdown Approval', plannedDate: '2026-09-12', status: 'PENDING', isQrVisible: false },
      { title: 'Chiller Unit Delivery & Crane Lifting to Roof', plannedDate: '2026-09-20', status: 'PENDING', isQrVisible: true },
      { title: 'Chilled Water Piping & Isolation Valve Connection', plannedDate: '2026-09-28', status: 'PENDING', isQrVisible: true },
      { title: 'Electrical Main Feeder & BMS DIII-Net Wiring', plannedDate: '2026-10-05', status: 'PENDING', isQrVisible: true },
      { title: 'Chilled Water System Flushing & Chemical Dosing', plannedDate: '2026-10-12', status: 'PENDING', isQrVisible: true },
      { title: 'Water Quality Laboratory Test Approval', plannedDate: '2026-10-18', status: 'PENDING', isQrVisible: true },
      { title: 'Testing & Commissioning (T&C) & TAB Balancing', plannedDate: '2026-10-25', status: 'PENDING', isQrVisible: true },
      { title: 'Client & Consultant Joint Inspection & Snag Closing', plannedDate: '2026-11-02', status: 'PENDING', isQrVisible: true },
      { title: 'Client End-User Training & Official Handover', plannedDate: '2026-11-10', status: 'PENDING', isQrVisible: true },
    ],
  },
  {
    id: 'ahu-fahu-replacement',
    name: 'AHU / FAHU Air Handling Unit Replacement',
    description: 'Fresh air and indoor air handling unit replacement with EC fans and DIII-Net controls',
    defaultEquipmentCategory: 'AHU',
    phaseProgress: {
      engineering: 100,
      materialSubmittal: 80,
      procurement: 30,
      delivery: 0,
      installation: 0,
      electricalWorks: 0,
      mechanicalWorks: 0,
      controlsBms: 0,
      testingCommissioning: 0,
      documentation: 0,
      handover: 0,
    },
    milestones: [
      { title: 'Airflow CFM & Static Pressure Measurement Survey', plannedDate: '2026-08-18', status: 'COMPLETED', isQrVisible: true },
      { title: 'AHU Material & Filter Submittal Approval', plannedDate: '2026-08-25', status: 'IN_PROGRESS', isQrVisible: true },
      { title: 'Existing Unit Demolition & Site Prep', plannedDate: '2026-09-10', status: 'PENDING', isQrVisible: true },
      { title: 'New Modular AHU Positioning & Alignment', plannedDate: '2026-09-18', status: 'PENDING', isQrVisible: true },
      { title: 'Ductwork Canvas Connection & VCD Installation', plannedDate: '2026-09-25', status: 'PENDING', isQrVisible: true },
      { title: 'Chilled Water Control Valve & Actuator Wiring', plannedDate: '2026-10-02', status: 'PENDING', isQrVisible: true },
      { title: 'Air Balancing (TAB) & Filter Differential Pressure Check', plannedDate: '2026-10-10', status: 'PENDING', isQrVisible: true },
      { title: 'Handover & O&M Manual Submission', plannedDate: '2026-10-20', status: 'PENDING', isQrVisible: true },
    ],
  },
  {
    id: 'vrv-installation',
    name: 'VRV / VRF Multi-Split Installation',
    description: 'Variable Refrigerant Volume outdoor and indoor fan coil unit installation project',
    defaultEquipmentCategory: 'VRV',
    phaseProgress: {
      engineering: 90,
      materialSubmittal: 90,
      procurement: 40,
      delivery: 10,
      installation: 0,
      electricalWorks: 0,
      mechanicalWorks: 0,
      controlsBms: 0,
      testingCommissioning: 0,
      documentation: 0,
      handover: 0,
    },
    milestones: [
      { title: 'Refrigerant Refnet Joint Piping Schematic Approval', plannedDate: '2026-08-20', status: 'COMPLETED', isQrVisible: true },
      { title: 'Outdoor Condenser Crane Placement', plannedDate: '2026-09-01', status: 'PENDING', isQrVisible: true },
      { title: 'Copper Piping Brazing & Nitrogen Pressure Test (41.5 Bar)', plannedDate: '2026-09-15', status: 'PENDING', isQrVisible: true },
      { title: 'Vacuum Evacuation (< 500 Microns) & Refrigerant Top-up', plannedDate: '2026-09-25', status: 'PENDING', isQrVisible: true },
      { title: 'DIII-Net Central Controller Addressing & Commissioning', plannedDate: '2026-10-05', status: 'PENDING', isQrVisible: true },
      { title: 'Individual Zone Cooling Test & Handover', plannedDate: '2026-10-15', status: 'PENDING', isQrVisible: true },
    ],
  },
  {
    id: 'pump-replacement',
    name: 'Chilled Water Pump Replacement',
    description: 'Primary/Secondary chilled water pump installation with VFD speed drives',
    defaultEquipmentCategory: 'PUMP',
    phaseProgress: {
      engineering: 100,
      materialSubmittal: 100,
      procurement: 60,
      delivery: 20,
      installation: 0,
      electricalWorks: 0,
      mechanicalWorks: 0,
      controlsBms: 0,
      testingCommissioning: 0,
      documentation: 0,
      handover: 0,
    },
    milestones: [
      { title: 'Pump Head Loss Calculation & VFD Selection Approval', plannedDate: '2026-08-16', status: 'COMPLETED', isQrVisible: true },
      { title: 'Inertia Base & Anti-Vibration Spring Mounting', plannedDate: '2026-09-05', status: 'PENDING', isQrVisible: true },
      { title: 'Laser Laser Shaft Alignment & Mechanical Seal Verification', plannedDate: '2026-09-18', status: 'PENDING', isQrVisible: true },
      { title: 'VFD Electrical Panel Power Hookup', plannedDate: '2026-09-28', status: 'PENDING', isQrVisible: true },
      { title: 'Hydronic Flow Rate Balancing & Handover', plannedDate: '2026-10-08', status: 'PENDING', isQrVisible: true },
    ],
  },
];
