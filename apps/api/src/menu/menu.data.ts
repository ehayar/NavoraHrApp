import { UserRole } from '@repo/db';

export const menuItems = [
  {
    id: 'checklists',
    label: 'Checklists',
    type: 'GROUP',
    icon: 'checklist',
    allowedRoles: [
      UserRole.SUPER_ADMIN,
      UserRole.ORG_ADMIN,
      UserRole.HR_ADMIN,
      UserRole.MANAGER,
      UserRole.EMPLOYEE, // Employees can see checklists
    ],
    children: [
      {
        id: 'todos-checklist',
        label: 'todos',
        type: 'GROUP',
        allowedRoles: [
          UserRole.SUPER_ADMIN,
          UserRole.HR_ADMIN,
          UserRole.MANAGER,
        ],
        children: [],
      },
      {
        id: 'onboarding-checklist',
        label: 'Onboarding',
        type: 'GROUP',
        allowedRoles: [
          UserRole.SUPER_ADMIN,
          UserRole.HR_ADMIN,
          UserRole.MANAGER,
          UserRole.EMPLOYEE, // Employee sees onboarding
        ],
        children: [],
      },
      {
        id: 'offboarding-checklist',
        label: 'Offboarding',
        type: 'GROUP',
        allowedRoles: [
          UserRole.SUPER_ADMIN,
          UserRole.HR_ADMIN,
          UserRole.MANAGER,
          UserRole.EMPLOYEE, // Employee sees offboarding
        ],
        children: [],
      },
      {
        id: 'setting-checklist',
        label: 'Setting',
        type: 'GROUP',
        allowedRoles: [
          UserRole.SUPER_ADMIN,
          UserRole.HR_ADMIN,
          UserRole.MANAGER,
          UserRole.EMPLOYEE, // Employee sees offboarding
        ],
        children: [],
      },
    ],
  },

  // Reports (hidden for employees)
  {
    id: 'reports',
    label: 'Reports',
    type: 'GROUP',
    icon: 'chart',
    allowedRoles: [UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN, UserRole.HR_ADMIN],
    children: [
      {
        id: 'headcount',
        label: 'Headcount (Point in Time)',
        type: 'LINK',
        route: '/reports/headcount',
        allowedRoles: [
          UserRole.SUPER_ADMIN,
          UserRole.ORG_ADMIN,
          UserRole.HR_ADMIN,
        ],
      },
      {
        id: 'onboarding-report',
        label: 'Onboarding',
        type: 'LINK',
        route: '/reports/onboarding',
        allowedRoles: [UserRole.SUPER_ADMIN, UserRole.HR_ADMIN],
      },
      {
        id: 'offboarding-report',
        label: 'Offboarding',
        type: 'LINK',
        route: '/reports/offboarding',
        allowedRoles: [UserRole.SUPER_ADMIN, UserRole.HR_ADMIN],
      },
      {
        id: 'time-off-balance',
        label: 'Time Off Balance',
        type: 'LINK',
        route: '/reports/timeoffbalance',
        allowedRoles: [UserRole.SUPER_ADMIN, UserRole.HR_ADMIN],
      },

      // ✅ fixed: single entry, correct spelling + route
      {
        id: 'recruitment-pipeline',
        label: 'Recruitment Pipeline',
        type: 'LINK',
        route: '/reports/recruitmentpipeline',
        allowedRoles: [UserRole.SUPER_ADMIN, UserRole.HR_ADMIN],
      },

      {
        id: 'employee-data-report',
        label: 'Employee Data Report',
        type: 'LINK',
        route: '/reports/employeedatareport',
        allowedRoles: [UserRole.SUPER_ADMIN, UserRole.HR_ADMIN],
      },
      {
        id: 'time-off-schedule',
        label: 'Time Off Schedule',
        type: 'LINK',
        route: '/reports/timeoffschedule',
        allowedRoles: [UserRole.SUPER_ADMIN, UserRole.HR_ADMIN],
      },
      {
        id: 'employee-turnover-rate',
        label: 'Employee Turnover Rate',
        type: 'LINK',
        route: '/reports/employeeturnoverrate',
        allowedRoles: [UserRole.SUPER_ADMIN, UserRole.HR_ADMIN],
      },
    ],
  },
];
