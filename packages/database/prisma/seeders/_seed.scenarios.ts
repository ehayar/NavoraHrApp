import {
  ChecklistType,
  EmployeeType,
  EmploymentStatus,
  OrganizationStatus,
  TaskType,
  TimeOffType,
  UserRole,
  WidgetType,
  ReportFormat,
  ReportFrequency,
} from '../../src/generated/prisma/client';

// Organization.createdById is UNIQUE => each org must have a distinct creator user (email).
export const ORG_SCENARIOS = [
  {
    name: 'TechCorp',
    status: OrganizationStatus.ACTIVE,
    createdByEmail: 'admin@techcorp.example.com',
    approvedByEmail: 'chris.haddad@humanline.com',
    fullSetup: true,
  },
  {
    name: 'GreenEnergy',
    status: OrganizationStatus.ACTIVE,
    createdByEmail: 'admin@greenenergy.example.com',
    approvedByEmail: 'chris.haddad@humanline.com',
    fullSetup: true,
  },
  {
    name: 'HealthFirst',
    status: OrganizationStatus.PENDING,
    createdByEmail: 'admin@healthfirst.example.com',
    approvedByEmail: null,
    fullSetup: false,
  },
  {
    name: 'UrbanConstruction',
    status: OrganizationStatus.REJECTED,
    createdByEmail: 'admin@urbanconstruction.example.com',
    approvedByEmail: 'chris.haddad@humanline.com',
    fullSetup: false,
  },
  {
    name: 'DataSync',
    status: OrganizationStatus.SUSPENDED,
    createdByEmail: 'admin@datasync.example.com',
    approvedByEmail: 'chris.haddad@humanline.com',
    fullSetup: true,
  },
  {
    name: 'Fraudulent',
    status: OrganizationStatus.INACTIVE,
    createdByEmail: 'admin@fraudulent.example.com',
    approvedByEmail: null,
    fullSetup: false,
  },
] as const;

export const CHECKLIST_TEMPLATES = [
  {
    type: ChecklistType.ONBOARDING,
    baseName: 'Standard Onboarding',
    tasks: [
      {
        name: 'Submit ID & Documents',
        type: TaskType.DOCUMENT,
        mandatory: true,
        roles: [UserRole.EMPLOYEE] as const,
      },
      {
        name: 'Sign Employment Contract',
        type: TaskType.APPROVAL,
        mandatory: true,
        roles: [UserRole.HR_ADMIN] as const,
      },
      {
        name: 'IT Account Setup',
        type: TaskType.GENERAL,
        mandatory: true,
        roles: [UserRole.MANAGER] as const,
      },
      {
        name: 'Welcome Meeting',
        type: TaskType.MEETING,
        mandatory: false,
        roles: [UserRole.MANAGER, UserRole.EMPLOYEE] as const,
      },
    ],
  },
  {
    type: ChecklistType.OFFBOARDING,
    baseName: 'Standard Offboarding',
    tasks: [
      {
        name: 'Return Company Assets',
        type: TaskType.DOCUMENT,
        mandatory: true,
        roles: [UserRole.EMPLOYEE] as const,
      },
      {
        name: 'Exit Interview',
        type: TaskType.MEETING,
        mandatory: false,
        roles: [UserRole.HR_ADMIN] as const,
      },
    ],
  },
] as const;

export const EMPLOYMENT_SCENARIOS = [
  {
    status: EmploymentStatus.ONBOARDING,
    employeeType: EmployeeType.FULL_TIME,
    jobTitle: 'Junior Engineer',
  },
  {
    status: EmploymentStatus.ACTIVE,
    employeeType: EmployeeType.FULL_TIME,
    jobTitle: 'Software Engineer',
  },
  {
    status: EmploymentStatus.OFFBOARDED,
    employeeType: EmployeeType.CONTRACT,
    jobTitle: 'Contract Analyst',
  },
] as const;

export const TIME_OFF_TYPES = [
  TimeOffType.ANNUAL,
  TimeOffType.SICK,
  TimeOffType.UNPAID,
  TimeOffType.OTHER,
] as const;

export const REPORT_TEMPLATES = [
  {
    name: 'Headcount Overview',
    formats: [ReportFormat.PDF, ReportFormat.XLSX] as const,
  },
  {
    name: 'Turnover Report',
    formats: [ReportFormat.CSV, ReportFormat.PDF] as const,
  },
  { name: 'Checklist Completion', formats: [ReportFormat.PDF] as const },
] as const;

export const WIDGETS: Array<{ title: string; widgetType: WidgetType }> = [
  { title: 'Headcount', widgetType: WidgetType.NUMBER_CARD },
  { title: 'Turnover Trend', widgetType: WidgetType.CHART },
  { title: 'Open Tasks', widgetType: WidgetType.TABLE },
];

export const SCHEDULES: Array<{
  frequency: ReportFrequency;
  timeOfDay: string;
  dayOfWeek?: number;
  dayOfMonth?: number;
}> = [
  { frequency: ReportFrequency.DAILY, timeOfDay: '09:00' },
  { frequency: ReportFrequency.WEEKLY, timeOfDay: '10:00', dayOfWeek: 1 },
  { frequency: ReportFrequency.MONTHLY, timeOfDay: '11:00', dayOfMonth: 1 },
];
