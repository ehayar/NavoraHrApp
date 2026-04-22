import {
  PrismaClient,
  OrganizationStatus,
  EmploymentStatus,
  EmployeeType,
  UserRole,
  ChecklistType,
  ChecklistStatus,
  TaskStatus,
  TaskType,
  TaskInstanceSourceType,
  DocumentStatus,
  NotificationStatus,
  ReportFormat,
  ReportFrequency,
  ReportRunStatus,
  WidgetType,
  TimeOffType,
  TimeOffStatus,
} from '../../src/generated/prisma/client';
import { logSeed } from './_seed.utils';

function daysFromNow(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function hoursFromNow(hours: number) {
  const d = new Date();
  d.setHours(d.getHours() + hours);
  return d;
}

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickOne<T>(arr: T[]): T {
  return arr[randInt(0, arr.length - 1)];
}

function pickManyUnique<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  while (copy.length && out.length < count) {
    out.push(copy.splice(randInt(0, copy.length - 1), 1)[0]);
  }
  return out;
}

function monthStart(monthsAgoCount: number) {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgoCount, 1);
  d.setHours(9, 0, 0, 0);
  return d;
}

function withHour(date: Date, hour = 9) {
  const d = new Date(date);
  d.setHours(hour, 0, 0, 0);
  return d;
}

function slugify(v: string) {
  return v
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

type SeedUserInput = {
  email: string;
  name: string;
  organizationId?: string | null;
  departmentId?: string | null;
  roleList: UserRole[];
  withProfile?: boolean;
  profilePictureUrl?: string | null;
  withPassword?: boolean;
  withSession?: boolean;
  withMagicLink?: boolean;
};

type OrgContext = {
  orgId: string;
  orgName: string;
  slug: string;
  emailDomain: string;
  branches: { id: string; name: string }[];
  departments: { id: string; name: string; branchId: string }[];
};

const FIRST_NAMES = [
  'Liam',
  'Noah',
  'Oliver',
  'Elijah',
  'Mateo',
  'Ethan',
  'Lucas',
  'Levi',
  'Mason',
  'Logan',
  'Emma',
  'Olivia',
  'Ava',
  'Sophia',
  'Isabella',
  'Mia',
  'Charlotte',
  'Amelia',
  'Harper',
  'Evelyn',
  'Nora',
  'Layla',
  'Zoe',
  'Hannah',
  'Grace',
  'Luna',
  'Ella',
  'Aria',
  'Scarlett',
  'Camila',
  'Yara',
  'Nadine',
  'Jad',
  'Karim',
  'Rami',
  'Maya',
  'Tala',
  'Zein',
  'Hadi',
  'Sami',
  'Farah',
  'Rana',
  'Diana',
  'Elie',
  'Rita',
  'Lynn',
  'Tony',
  'Nour',
];

const LAST_NAMES = [
  'Haddad',
  'Khoury',
  'Nassar',
  'Saliba',
  'Mansour',
  'Azar',
  'Khalil',
  'Harb',
  'Issa',
  'Younes',
  'Sayegh',
  'Fares',
  'Saad',
  'Tawk',
  'Helou',
  'Matar',
  'Farah',
  'Abboud',
  'Boulos',
  'Karam',
  'Najjar',
  'Rizk',
  'Shahin',
  'Mikhael',
  'Boutros',
  'George',
  'Odeh',
  'Sabbagh',
  'Rahme',
  'Zeidan',
];

const COMPANY_NAMES = [
  'CedarWave',
  'BlueOrbit',
  'NorthHarbor',
  'PixelForge',
  'AtlasGrid',
  'BrightLeaf',
  'ApexStone',
  'NovaBridge',
  'EchoLabs',
  'SilverPine',
];

const BRANCH_LABELS = ['HQ', 'Branch A', 'Branch B'];

const DEPARTMENT_SPECS = [
  { name: 'Engineering', branchLabel: 'HQ' },
  { name: 'HR', branchLabel: 'HQ' },
  { name: 'Finance', branchLabel: 'HQ' },
  { name: 'Operations', branchLabel: 'Branch A' },
  { name: 'Sales', branchLabel: 'Branch B' },
];

const EMPLOYEE_TITLES_BY_DEPT: Record<string, string[]> = {
  Engineering: [
    'Software Engineer',
    'Frontend Developer',
    'Backend Developer',
    'QA Engineer',
    'DevOps Engineer',
    'Data Analyst',
    'Product Analyst',
    'Support Engineer',
  ],
  HR: [
    'HR Specialist',
    'Recruiter',
    'People Operations Coordinator',
    'Talent Acquisition Associate',
  ],
  Finance: [
    'Finance Analyst',
    'Accountant',
    'Payroll Specialist',
    'Budget Analyst',
  ],
  Operations: [
    'Operations Analyst',
    'Office Coordinator',
    'Logistics Specialist',
    'Facilities Coordinator',
  ],
  Sales: [
    'Sales Executive',
    'Account Manager',
    'Business Development Representative',
    'Customer Success Associate',
  ],
};

async function ensureUser(prisma: PrismaClient, data: SeedUserInput) {
  const user =
    (await prisma.user.findUnique({ where: { email: data.email } })) ??
    (await prisma.user.create({
      data: {
        email: data.email,
        name: data.name,
        organizationId: data.organizationId ?? null,
        departmentId: data.departmentId ?? null,
        isConfirmed: true,
      },
    }));

  if (data.roleList?.length) {
    await prisma.userRoleAssignment.createMany({
      data: data.roleList.map((role) => ({
        userId: user.id,
        role,
      })),
      skipDuplicates: true,
    });
  }

  if (data.withProfile) {
    await prisma.userProfile.upsert({
      where: { userId: user.id },
      update: {
        profilePictureUrl: data.profilePictureUrl ?? null,
      },
      create: {
        userId: user.id,
        profilePictureUrl: data.profilePictureUrl ?? null,
      },
    });
  }

  if (data.withPassword) {
    await prisma.password.upsert({
      where: { userId: user.id },
      update: {
        hashedPassword:
          '$2b$10$seededseededseededseededseededseededseededseededseed',
      },
      create: {
        userId: user.id,
        hashedPassword:
          '$2b$10$seededseededseededseededseededseededseededseededseed',
      },
    });
  }

  if (data.withSession) {
    const sid = `seed-session-${user.id}`;
    const exists = await prisma.session.findUnique({ where: { id: sid } });
    if (!exists) {
      await prisma.session.create({
        data: {
          id: sid,
          userId: user.id,
          expiresAt: daysFromNow(7),
        },
      });
    }
  }

  if (data.withMagicLink) {
    const token = `seed-token-${user.id}`;
    const exists = await prisma.magicLink.findFirst({ where: { token } });
    if (!exists) {
      await prisma.magicLink.create({
        data: {
          userId: user.id,
          token,
          expiresAt: hoursFromNow(2),
        },
      });
    }
  }

  return user;
}

async function ensureOrg(
  prisma: PrismaClient,
  input: {
    name: string;
    createdById: string;
    approvedById?: string | null;
  },
) {
  const existing = await prisma.organization.findFirst({
    where: { name: input.name, deletedAt: null },
  });
  if (existing) return existing;

  const org = await prisma.organization.create({
    data: {
      name: input.name,
      status: OrganizationStatus.ACTIVE,
      description: `Seed org: ${input.name}`,
      website: `https://${slugify(input.name)}.example.com`,
      createdById: input.createdById,
      approvedById: input.approvedById ?? null,
      approvedAt: new Date(),
    },
  });

  logSeed(`Organization ${org.name} (${org.id})`);
  return org;
}

async function ensureBranch(prisma: PrismaClient, orgId: string, name: string) {
  const existing = await prisma.branch.findFirst({
    where: { organizationId: orgId, name, deletedAt: null },
  });
  if (existing) return existing;

  const b = await prisma.branch.create({
    data: {
      organizationId: orgId,
      name,
      country: 'LB',
      city: pickOne(['Beirut', 'Jdeideh', 'Zalka', 'Dbayeh', 'Jounieh']),
      street1: 'Seed Street',
      phoneNumber: '+96101000000',
      email: `branch-${slugify(name)}@example.com`,
    },
  });

  logSeed(`Branch ${name} (${b.id})`);
  return b;
}

async function ensureDept(
  prisma: PrismaClient,
  orgId: string,
  branchId: string,
  name: string,
) {
  const existing = await prisma.department.findFirst({
    where: { organizationId: orgId, branchId, name, deletedAt: null },
  });
  if (existing) return existing;

  const d = await prisma.department.create({
    data: {
      organizationId: orgId,
      branchId,
      name,
      description: `${name} department`,
    },
  });

  logSeed(`Department ${name} (${d.id})`);
  return d;
}

async function ensureEmployment(
  prisma: PrismaClient,
  userId: string,
  branchId: string | null,
  departmentId: string | null,
  status: EmploymentStatus,
  title: string,
  type: EmployeeType,
  joinDate: Date,
  exitDate: Date | null,
) {
  return prisma.employment.upsert({
    where: { userId },
    update: {
      status,
      employeeType: type,
      jobTitle: title,
      joinDate,
      exitDate,
      branchId,
      departmentId,
    },
    create: {
      userId,
      status,
      employeeType: type,
      jobTitle: title,
      joinDate,
      exitDate,
      branchId,
      departmentId,
    },
  });
}

async function ensureChecklistTemplate(
  prisma: PrismaClient,
  orgId: string,
  type: ChecklistType,
  name: string,
  isActive: boolean,
  description?: string,
) {
  const existing = await prisma.checklistTemplate.findFirst({
    where: { organizationId: orgId, type, name },
  });
  if (existing) return existing;

  return prisma.checklistTemplate.create({
    data: {
      organizationId: orgId,
      name,
      type,
      isActive,
      description: description ?? null,
    },
  });
}

async function ensureTaskTemplate(
  prisma: PrismaClient,
  name: string,
  type: TaskType,
  mandatory: boolean,
  roles: UserRole[],
  description?: string,
) {
  const existing = await prisma.taskTemplate.findFirst({ where: { name } });
  if (existing) {
    if (roles.length) {
      await prisma.taskTemplateRole.createMany({
        data: roles.map((role) => ({
          taskTemplateId: existing.id,
          role,
        })),
        skipDuplicates: true,
      });
    }
    return existing;
  }

  return prisma.taskTemplate.create({
    data: {
      name,
      description: description ?? null,
      type,
      mandatory,
      isActive: true,
      assignedRoles: {
        createMany: {
          data: roles.map((role) => ({ role })),
          skipDuplicates: true as any,
        },
      },
    } as any,
  });
}

async function linkTemplateTask(
  prisma: PrismaClient,
  checklistTemplateId: string,
  taskTemplateId: string,
  orderIndex: number,
  defaultDueDays: number | null,
) {
  const existing = await prisma.checklistTemplateTask.findFirst({
    where: { checklistTemplateId, taskTemplateId },
  });
  if (existing) return existing;

  return prisma.checklistTemplateTask.create({
    data: {
      checklistTemplateId,
      taskTemplateId,
      orderIndex,
      defaultDueDays,
    },
  });
}

async function findFirstEligibleByRoles(
  prisma: PrismaClient,
  organizationId: string,
  requiredRoles: UserRole[],
) {
  if (!requiredRoles.length || requiredRoles.includes(UserRole.EMPLOYEE)) {
    return null;
  }

  return prisma.user.findFirst({
    where: {
      organizationId,
      roles: {
        some: {
          role: { in: requiredRoles },
        },
      },
    },
    select: { id: true },
    orderBy: { createdAt: 'asc' },
  });
}

function getTaskPattern(
  checklistStatus: ChecklistStatus,
  taskCount: number,
): Array<{ status: TaskStatus; completed: boolean }> {
  if (taskCount <= 0) return [];

  if (checklistStatus === ChecklistStatus.COMPLETED) {
    return Array.from({ length: taskCount }, () => ({
      status: TaskStatus.COMPLETED,
      completed: true,
    }));
  }

  if (checklistStatus === ChecklistStatus.IN_PROGRESS) {
    if (taskCount === 1) {
      return [{ status: TaskStatus.PENDING, completed: false }];
    }

    const completedCount = Math.max(
      1,
      Math.min(taskCount - 1, Math.floor(taskCount / 2)),
    );

    return Array.from({ length: taskCount }, (_, i) => {
      if (i < completedCount) {
        return { status: TaskStatus.COMPLETED, completed: true };
      }
      return { status: TaskStatus.PENDING, completed: false };
    });
  }

  // OVERDUE
  if (taskCount === 1) {
    return [{ status: TaskStatus.OVERDUE, completed: false }];
  }

  const completedCount = Math.max(
    1,
    Math.min(taskCount - 1, Math.floor(taskCount / 3)),
  );

  return Array.from({ length: taskCount }, (_, i) => {
    if (i < completedCount) {
      return { status: TaskStatus.COMPLETED, completed: true };
    }
    if (i === completedCount) {
      return { status: TaskStatus.OVERDUE, completed: false };
    }
    return { status: TaskStatus.PENDING, completed: false };
  });
}

async function createChecklistInstanceFromTemplate(
  prisma: PrismaClient,
  input: {
    employeeId: string;
    organizationId: string;
    checklistTemplateId: string;
    type: ChecklistType;
    status: ChecklistStatus;
    startedAt: Date;
    seedTag: string;
  },
) {
  const already = await prisma.activityLog.findFirst({
    where: {
      organizationId: input.organizationId,
      entityType: 'SEEDED_CHECKLIST',
      action: input.seedTag,
    },
  });

  if (already) {
    const existing = await prisma.checklistInstance.findUnique({
      where: { id: already.entityId },
    });
    if (existing) return existing;
  }

  const templateTasks = await prisma.checklistTemplateTask.findMany({
    where: { checklistTemplateId: input.checklistTemplateId },
    include: {
      taskTemplate: {
        include: {
          assignedRoles: true,
        },
      },
    },
    orderBy: { orderIndex: 'asc' },
  });

  const taskPattern = getTaskPattern(input.status, templateTasks.length);

  let completedAt: Date | null = null;
  if (input.status === ChecklistStatus.COMPLETED) {
    completedAt = new Date(
      input.startedAt.getTime() + Math.max(1, templateTasks.length) * 3600000,
    );
  }

  const ci = await prisma.checklistInstance.create({
    data: {
      employeeId: input.employeeId,
      checklistTemplateId: input.checklistTemplateId,
      type: input.type,
      status: input.status,
      startedAt: input.startedAt,
      completedAt,
    },
  });

  const employee = await prisma.user.findUnique({
    where: { id: input.employeeId },
    select: { organizationId: true },
  });

  for (let i = 0; i < templateTasks.length; i++) {
    const tt = templateTasks[i];
    const requiredRoles = tt.taskTemplate.assignedRoles.map((r) => r.role);

    let assignedToUserId = input.employeeId;
    const needsEmployee =
      requiredRoles.length === 0 || requiredRoles.includes(UserRole.EMPLOYEE);

    if (!needsEmployee) {
      const eligible = await findFirstEligibleByRoles(
        prisma,
        employee?.organizationId ?? input.organizationId,
        requiredRoles,
      );
      assignedToUserId = eligible?.id ?? input.employeeId;
    }

    const pattern = taskPattern[i] ?? {
      status: TaskStatus.PENDING,
      completed: false,
    };

    let dueDate: Date | null = null;

    if (typeof tt.defaultDueDays === 'number') {
      if (input.status === ChecklistStatus.COMPLETED) {
        dueDate = withHour(
          new Date(input.startedAt.getTime() + tt.defaultDueDays * 86400000),
        );
      } else if (input.status === ChecklistStatus.IN_PROGRESS) {
        // Keep pending tasks mostly upcoming so the checklist stays truly in-progress.
        dueDate = withHour(daysFromNow(randInt(1, 10)));
      } else if (input.status === ChecklistStatus.OVERDUE) {
        // Overdue checklist defaults to past-due dates.
        dueDate = withHour(daysFromNow(-randInt(3, 20)));
      }
    }

    if (pattern.status === TaskStatus.OVERDUE) {
      dueDate = withHour(daysFromNow(-randInt(3, 20)));
    }

    if (
      input.status === ChecklistStatus.IN_PROGRESS &&
      pattern.status === TaskStatus.PENDING
    ) {
      dueDate = withHour(daysFromNow(randInt(1, 10)));
    }

    let taskCompletedAt: Date | null = null;
    if (pattern.completed) {
      taskCompletedAt = new Date(input.startedAt.getTime() + (i + 1) * 3600000);
    }

    await prisma.taskInstance.create({
      data: {
        checklistInstanceId: ci.id,
        taskTemplateId: tt.taskTemplateId,
        assignedToUserId,
        title: tt.taskTemplate.name,
        description: tt.taskTemplate.description ?? null,
        status: pattern.status,
        dueDate,
        completedAt: taskCompletedAt,
        sourceType: TaskInstanceSourceType.TEMPLATE,
        createdById: null,
      },
    });
  }

  await prisma.activityLog.create({
    data: {
      organizationId: input.organizationId,
      entityType: 'SEEDED_CHECKLIST',
      entityId: ci.id,
      action: input.seedTag,
      data: { seedTag: input.seedTag } as any,
    },
  });

  return ci;
}

function generateFullName(usedNames: Set<string>) {
  let full = '';
  while (!full || usedNames.has(full)) {
    full = `${pickOne(FIRST_NAMES)} ${pickOne(LAST_NAMES)}`;
  }
  usedNames.add(full);
  return full;
}

function getBranchForDepartment(orgCtx: OrgContext, departmentId: string) {
  const dept = orgCtx.departments.find((d) => d.id === departmentId);
  return (
    orgCtx.branches.find((b) => b.id === dept?.branchId) ?? orgCtx.branches[0]
  );
}

function getStatusForEmployeeSeed(): EmploymentStatus {
  const roll = randInt(1, 100);
  if (roll <= 18) return EmploymentStatus.ONBOARDING;
  if (roll <= 28) return EmploymentStatus.OFFBOARDED;
  return EmploymentStatus.ACTIVE;
}

function getJoinDateByStatus(status: EmploymentStatus) {
  if (status === EmploymentStatus.ONBOARDING) {
    return daysFromNow(-randInt(1, 20));
  }
  if (status === EmploymentStatus.OFFBOARDED) {
    return daysFromNow(-randInt(150, 900));
  }
  return daysFromNow(-randInt(30, 1100));
}

function getExitDateByStatus(status: EmploymentStatus) {
  if (status === EmploymentStatus.OFFBOARDED) {
    return daysFromNow(-randInt(1, 60));
  }
  return null;
}

async function createLifecyclesForEmployee(
  prisma: PrismaClient,
  input: {
    employee: any;
    employment: any;
    organizationId: string;
    onboardingTemplateId: string;
    offboardingTemplateId: string;
    seedIndexBase: number;
  },
) {
  let counter = input.seedIndexBase;

  // Rule alignment:
  // - ACTIVE employee: completed onboarding, maybe one offboarding checklist
  // - ONBOARDING employee: only onboarding
  // - OFFBOARDED employee: completed onboarding + completed offboarding
  if (input.employment.status === EmploymentStatus.ONBOARDING) {
    const status = pickOne([
      ChecklistStatus.IN_PROGRESS,
      ChecklistStatus.IN_PROGRESS,
      ChecklistStatus.IN_PROGRESS,
      ChecklistStatus.OVERDUE,
      ChecklistStatus.COMPLETED,
    ]);

    await createChecklistInstanceFromTemplate(prisma, {
      employeeId: input.employee.id,
      organizationId: input.organizationId,
      checklistTemplateId: input.onboardingTemplateId,
      type: ChecklistType.ONBOARDING,
      status,
      startedAt:
        status === ChecklistStatus.COMPLETED
          ? monthStart(randInt(0, 2))
          : daysFromNow(-randInt(1, 10)),
      seedTag: `SEED_CHECKLIST_${counter++}`,
    });
    return counter;
  }

  if (input.employment.status === EmploymentStatus.ACTIVE) {
    await createChecklistInstanceFromTemplate(prisma, {
      employeeId: input.employee.id,
      organizationId: input.organizationId,
      checklistTemplateId: input.onboardingTemplateId,
      type: ChecklistType.ONBOARDING,
      status: ChecklistStatus.COMPLETED,
      startedAt: monthStart(randInt(1, 12)),
      seedTag: `SEED_CHECKLIST_${counter++}`,
    });

    if (Math.random() < 0.18) {
      const offStatus = pickOne([
        ChecklistStatus.IN_PROGRESS,
        ChecklistStatus.IN_PROGRESS,
        ChecklistStatus.OVERDUE,
        ChecklistStatus.COMPLETED,
      ]);

      await createChecklistInstanceFromTemplate(prisma, {
        employeeId: input.employee.id,
        organizationId: input.organizationId,
        checklistTemplateId: input.offboardingTemplateId,
        type: ChecklistType.OFFBOARDING,
        status: offStatus,
        startedAt:
          offStatus === ChecklistStatus.COMPLETED
            ? daysFromNow(-randInt(20, 120))
            : daysFromNow(-randInt(1, 12)),
        seedTag: `SEED_CHECKLIST_${counter++}`,
      });
    }

    return counter;
  }

  await createChecklistInstanceFromTemplate(prisma, {
    employeeId: input.employee.id,
    organizationId: input.organizationId,
    checklistTemplateId: input.onboardingTemplateId,
    type: ChecklistType.ONBOARDING,
    status: ChecklistStatus.COMPLETED,
    startedAt: monthStart(randInt(8, 18)),
    seedTag: `SEED_CHECKLIST_${counter++}`,
  });

  await createChecklistInstanceFromTemplate(prisma, {
    employeeId: input.employee.id,
    organizationId: input.organizationId,
    checklistTemplateId: input.offboardingTemplateId,
    type: ChecklistType.OFFBOARDING,
    status: ChecklistStatus.COMPLETED,
    startedAt: daysFromNow(-randInt(10, 120)),
    seedTag: `SEED_CHECKLIST_${counter++}`,
  });

  return counter;
}

export async function seedAllData(prisma: PrismaClient) {
  console.log(
    '🌱 Seeding ALL DATA (10 orgs, 1000 users, realistic lifecycle rules)...',
  );

  const usedNames = new Set<string>();

  const superAdmin = await ensureUser(prisma, {
    email: 'superadmin@seed.local',
    name: 'Super Admin',
    organizationId: null,
    departmentId: null,
    roleList: [UserRole.SUPER_ADMIN],
    withProfile: true,
    profilePictureUrl: 'https://i.pravatar.cc/150?img=1',
    withPassword: true,
    withSession: true,
    withMagicLink: true,
  });

  const creators: any[] = [];
  for (let i = 0; i < 10; i++) {
    creators.push(
      await ensureUser(prisma, {
        email: `creator${i + 1}@seed.local`,
        name: `${COMPANY_NAMES[i]} Creator`,
        organizationId: null,
        departmentId: null,
        roleList: [UserRole.SUPER_ADMIN],
        withProfile: true,
        profilePictureUrl: `https://i.pravatar.cc/150?img=${2 + i}`,
        withPassword: true,
      }),
    );
  }

  const orgContexts: OrgContext[] = [];
  const orgUsersByOrg = new Map<string, any[]>();

  for (let i = 0; i < 10; i++) {
    const companyName = COMPANY_NAMES[i];
    const creator = creators[i];

    const org = await ensureOrg(prisma, {
      name: companyName,
      createdById: creator.id,
      approvedById: superAdmin.id,
    });

    const slug = slugify(companyName);
    const emailDomain = `${slug}.seed.local`;

    const branchMap = new Map<string, any>();
    for (const branchLabel of BRANCH_LABELS) {
      const name = `${companyName} ${branchLabel}`;
      const branch = await ensureBranch(prisma, org.id, name);
      branchMap.set(branchLabel, branch);
    }

    const departments: { id: string; name: string; branchId: string }[] = [];
    for (const spec of DEPARTMENT_SPECS) {
      const dept = await ensureDept(
        prisma,
        org.id,
        branchMap.get(spec.branchLabel).id,
        spec.name,
      );
      departments.push({
        id: dept.id,
        name: dept.name,
        branchId: dept.branchId,
      });
    }

    orgContexts.push({
      orgId: org.id,
      orgName: companyName,
      slug,
      emailDomain,
      branches: Array.from(branchMap.values()).map((b) => ({
        id: b.id,
        name: b.name,
      })),
      departments,
    });
  }

  for (const orgCtx of orgContexts) {
    const users: any[] = [];

    const deptByName = (name: string) =>
      orgCtx.departments.find((d) => d.name === name)!;

    const coreUsersSpec = [
      {
        email: `orgadmin@${orgCtx.emailDomain}`,
        name: `${orgCtx.orgName} Org Admin`,
        roleList: [UserRole.ORG_ADMIN],
        departmentId: deptByName('HR').id,
        profileImg: randInt(10, 40),
      },
      {
        email: `hradmin@${orgCtx.emailDomain}`,
        name: `${orgCtx.orgName} HR Admin`,
        roleList: [UserRole.HR_ADMIN],
        departmentId: deptByName('HR').id,
        profileImg: randInt(10, 40),
      },
      {
        email: `manager-engineering@${orgCtx.emailDomain}`,
        name: `${orgCtx.orgName} Engineering Manager`,
        roleList: [UserRole.MANAGER],
        departmentId: deptByName('Engineering').id,
        profileImg: randInt(10, 40),
      },
      {
        email: `manager-operations@${orgCtx.emailDomain}`,
        name: `${orgCtx.orgName} Operations Manager`,
        roleList: [UserRole.MANAGER],
        departmentId: deptByName('Operations').id,
        profileImg: randInt(10, 40),
      },
      {
        email: `manager-sales@${orgCtx.emailDomain}`,
        name: `${orgCtx.orgName} Sales Manager`,
        roleList: [UserRole.MANAGER],
        departmentId: deptByName('Sales').id,
        profileImg: randInt(10, 40),
      },
    ];

    for (const spec of coreUsersSpec) {
      const u = await ensureUser(prisma, {
        email: spec.email,
        name: spec.name,
        organizationId: orgCtx.orgId,
        departmentId: spec.departmentId,
        roleList: spec.roleList,
        withProfile: true,
        profilePictureUrl: `https://i.pravatar.cc/150?img=${spec.profileImg}`,
        withPassword: true,
        withSession: true,
      });
      users.push(u);
    }

    for (let i = 1; i <= 95; i++) {
      const fullName = generateFullName(usedNames);
      const dept = pickOne(orgCtx.departments);
      const email = `${slugify(fullName)}.${i}@${orgCtx.emailDomain}`;

      const u = await ensureUser(prisma, {
        email,
        name: fullName,
        organizationId: orgCtx.orgId,
        departmentId: dept.id,
        roleList: [UserRole.EMPLOYEE],
        withProfile: true,
        profilePictureUrl: `https://i.pravatar.cc/150?img=${randInt(41, 70)}`,
        withPassword: true,
        withSession: i <= 8,
      });

      users.push(u);
    }

    orgUsersByOrg.set(orgCtx.orgId, users);

    for (const u of users) {
      const userRoles = await prisma.userRoleAssignment.findMany({
        where: { userId: u.id },
      });
      const roleSet = userRoles.map((r) => r.role);

      const department =
        orgCtx.departments.find((d) => d.id === u.departmentId) ??
        pickOne(orgCtx.departments);

      const branch = getBranchForDepartment(orgCtx, department.id);

      let employmentStatus: EmploymentStatus;
      let employeeType: EmployeeType;
      let title: string;

      if (roleSet.includes(UserRole.ORG_ADMIN)) {
        employmentStatus = EmploymentStatus.ACTIVE;
        employeeType = EmployeeType.FULL_TIME;
        title = 'Organization Admin';
      } else if (roleSet.includes(UserRole.HR_ADMIN)) {
        employmentStatus = EmploymentStatus.ACTIVE;
        employeeType = EmployeeType.FULL_TIME;
        title = 'HR Administrator';
      } else if (roleSet.includes(UserRole.MANAGER)) {
        employmentStatus = EmploymentStatus.ACTIVE;
        employeeType = EmployeeType.FULL_TIME;
        title = `${department.name} Manager`;
      } else {
        employmentStatus = getStatusForEmployeeSeed();
        employeeType = pickOne([
          EmployeeType.FULL_TIME,
          EmployeeType.FULL_TIME,
          EmployeeType.FULL_TIME,
          EmployeeType.PART_TIME,
          EmployeeType.CONTRACT,
          EmployeeType.INTERN,
        ]);
        title = pickOne(
          EMPLOYEE_TITLES_BY_DEPT[department.name] ?? ['Specialist'],
        );
      }

      const joinDate = getJoinDateByStatus(employmentStatus);
      const exitDate = getExitDateByStatus(employmentStatus);

      await ensureEmployment(
        prisma,
        u.id,
        branch.id,
        department.id,
        employmentStatus,
        title,
        employeeType,
        joinDate,
        exitDate,
      );
    }
  }

  const allOrgUsers = Array.from(orgUsersByOrg.values()).flat();

  const orgChecklistTemplates = new Map<
    string,
    {
      onboardingActive: string;
      onboardingInactive: string;
      offboardingActive: string;
    }
  >();

  for (const orgCtx of orgContexts) {
    const onbActive = await ensureChecklistTemplate(
      prisma,
      orgCtx.orgId,
      ChecklistType.ONBOARDING,
      `${orgCtx.orgName} - Standard Onboarding`,
      true,
      `Default onboarding for ${orgCtx.orgName}`,
    );

    const onbInactive = await ensureChecklistTemplate(
      prisma,
      orgCtx.orgId,
      ChecklistType.ONBOARDING,
      `${orgCtx.orgName} - Legacy Onboarding`,
      false,
      `Legacy onboarding for ${orgCtx.orgName}`,
    );

    const offActive = await ensureChecklistTemplate(
      prisma,
      orgCtx.orgId,
      ChecklistType.OFFBOARDING,
      `${orgCtx.orgName} - Standard Offboarding`,
      true,
      `Default offboarding for ${orgCtx.orgName}`,
    );

    orgChecklistTemplates.set(orgCtx.orgId, {
      onboardingActive: onbActive.id,
      onboardingInactive: onbInactive.id,
      offboardingActive: offActive.id,
    });
  }

  const ttWelcome = await ensureTaskTemplate(
    prisma,
    'Send welcome email and create accounts',
    TaskType.GENERAL,
    true,
    [UserRole.HR_ADMIN, UserRole.ORG_ADMIN],
    'Send welcome email and ensure employee system accounts are ready',
  );

  const ttLaptop = await ensureTaskTemplate(
    prisma,
    'Prepare laptop and access',
    TaskType.GENERAL,
    true,
    [UserRole.MANAGER],
    'Prepare equipment and role-based access',
  );

  const ttDocs = await ensureTaskTemplate(
    prisma,
    'Sign employment documents',
    TaskType.DOCUMENT,
    true,
    [UserRole.EMPLOYEE],
    'Employee signs required employment documents',
  );

  const ttMeetLead = await ensureTaskTemplate(
    prisma,
    'Meet with team lead',
    TaskType.MEETING,
    false,
    [UserRole.MANAGER, UserRole.EMPLOYEE],
    'Introductory meeting with manager',
  );

  const ttCollectEquipment = await ensureTaskTemplate(
    prisma,
    'Collect equipment',
    TaskType.GENERAL,
    true,
    [UserRole.MANAGER],
    'Collect laptop, badge, and other company property',
  );

  const ttDisableAccounts = await ensureTaskTemplate(
    prisma,
    'Disable accounts and revoke access',
    TaskType.GENERAL,
    true,
    [UserRole.ORG_ADMIN, UserRole.HR_ADMIN],
    'Remove system access and deactivate accounts',
  );

  const ttFinalApproval = await ensureTaskTemplate(
    prisma,
    'Final HR approval',
    TaskType.APPROVAL,
    true,
    [UserRole.HR_ADMIN],
    'Final HR verification before closure',
  );

  for (const orgCtx of orgContexts) {
    const ids = orgChecklistTemplates.get(orgCtx.orgId)!;

    await linkTemplateTask(prisma, ids.onboardingActive, ttWelcome.id, 0, 0);
    await linkTemplateTask(prisma, ids.onboardingActive, ttLaptop.id, 1, 1);
    await linkTemplateTask(prisma, ids.onboardingActive, ttDocs.id, 2, 2);
    await linkTemplateTask(prisma, ids.onboardingActive, ttMeetLead.id, 3, 4);

    await linkTemplateTask(prisma, ids.onboardingInactive, ttWelcome.id, 0, 0);
    await linkTemplateTask(prisma, ids.onboardingInactive, ttDocs.id, 1, 2);

    await linkTemplateTask(
      prisma,
      ids.offboardingActive,
      ttCollectEquipment.id,
      0,
      0,
    );
    await linkTemplateTask(
      prisma,
      ids.offboardingActive,
      ttDisableAccounts.id,
      1,
      0,
    );
    await linkTemplateTask(
      prisma,
      ids.offboardingActive,
      ttFinalApproval.id,
      2,
      1,
    );
  }

  let checklistSeedCounter = 1;
  const allEmployees: any[] = [];

  for (const u of allOrgUsers) {
    const roles = await prisma.userRoleAssignment.findMany({
      where: { userId: u.id },
    });
    if (roles.some((r) => r.role === UserRole.EMPLOYEE)) {
      allEmployees.push(u);
    }
  }

  for (const employee of allEmployees) {
    const employment = await prisma.employment.findUnique({
      where: { userId: employee.id },
    });
    if (!employment || !employee.organizationId) continue;

    const templateIds = orgChecklistTemplates.get(employee.organizationId);
    if (!templateIds) continue;

    checklistSeedCounter = await createLifecyclesForEmployee(prisma, {
      employee,
      employment,
      organizationId: employee.organizationId,
      onboardingTemplateId: templateIds.onboardingActive,
      offboardingTemplateId: templateIds.offboardingActive,
      seedIndexBase: checklistSeedCounter,
    });
  }

  const documentTasks = await prisma.taskInstance.findMany({
    where: {
      taskTemplate: {
        type: TaskType.DOCUMENT,
      },
    },
    include: {
      assignedToUser: true,
      documents: true,
    },
    take: 500,
  });

  for (const task of documentTasks) {
    if (task.documents.length) continue;

    await prisma.document.create({
      data: {
        taskInstanceId: task.id,
        uploadedById: task.assignedToUserId,
        fileUrl: `https://example.com/files/${task.id}.pdf`,
        fileName: `document-${task.id.slice(0, 8)}.pdf`,
        mimeType: 'application/pdf',
        fileSize: randInt(90000, 450000),
        status: pickOne([
          DocumentStatus.UPLOADED,
          DocumentStatus.APPROVED,
          DocumentStatus.REJECTED,
        ]),
      },
    });
  }

  const checklistsForNotifications = await prisma.checklistInstance.findMany({
    take: 400,
    include: {
      employee: true,
    },
    orderBy: { startedAt: 'desc' },
  });

  for (const ci of checklistsForNotifications) {
    const existing = await prisma.notification.findFirst({
      where: {
        userId: ci.employeeId,
        checklistInstanceId: ci.id,
      },
    });
    if (existing) continue;

    const markRead = Math.random() < 0.45;

    await prisma.notification.create({
      data: {
        organizationId: ci.employee.organizationId!,
        userId: ci.employeeId,
        checklistInstanceId: ci.id,
        status: pickOne([
          NotificationStatus.SCHEDULED,
          NotificationStatus.SENT,
        ]),
        message:
          ci.type === ChecklistType.ONBOARDING
            ? 'Your onboarding checklist has been updated.'
            : 'Your offboarding checklist has been updated.',
        isRead: markRead,
        readAt: markRead ? daysFromNow(-randInt(1, 10)) : null,
        scheduledFor: hoursFromNow(randInt(-48, 48)),
        sentAt: Math.random() < 0.7 ? hoursFromNow(randInt(-48, -1)) : null,
      },
    });
  }

  for (const orgCtx of orgContexts) {
    const users = orgUsersByOrg.get(orgCtx.orgId) ?? [];
    const actor =
      users.find((u) => u.email.startsWith('orgadmin@')) ?? users[0];

    for (let i = 1; i <= 25; i++) {
      await prisma.activityLog.create({
        data: {
          organizationId: orgCtx.orgId,
          actorUserId: actor?.id ?? null,
          entityType: 'SEED_AUDIT',
          entityId: `${orgCtx.orgId}-audit-${i}`,
          action: `SEED_EVENT_${i}`,
          data: { note: `Seed audit event ${i}` } as any,
        },
      });
    }
  }

  for (const orgCtx of orgContexts) {
    const users = orgUsersByOrg.get(orgCtx.orgId) ?? [];
    const orgAdmin =
      users.find((u) => u.email.startsWith('orgadmin@')) ?? users[0];
    const hrAdmin =
      users.find((u) => u.email.startsWith('hradmin@')) ?? users[0];

    const reportTemplates = [
      {
        orgId: orgCtx.orgId,
        createdById: orgAdmin.id,
        name: 'Turnover Report',
        definition: { type: 'TURNOVER', filters: {} },
      },
      {
        orgId: orgCtx.orgId,
        createdById: hrAdmin.id,
        name: 'Headcount Report',
        definition: { type: 'HEADCOUNT', filters: {} },
      },
      {
        orgId: orgCtx.orgId,
        createdById: hrAdmin.id,
        name: 'Onboarding Progress Report',
        definition: { type: 'ONBOARDING_PROGRESS', filters: {} },
      },
    ];

    for (const rt of reportTemplates) {
      const report =
        (await prisma.reportTemplate.findFirst({
          where: {
            organizationId: rt.orgId,
            name: rt.name,
          },
        })) ??
        (await prisma.reportTemplate.create({
          data: {
            organizationId: rt.orgId,
            name: rt.name,
            description: `${rt.name} seed template`,
            definition: rt.definition as any,
            allowedFormats: [
              ReportFormat.CSV,
              ReportFormat.PDF,
              ReportFormat.XLSX,
            ],
            createdById: rt.createdById,
          },
        }));

      const widget = await prisma.dashboardWidget.findFirst({
        where: {
          organizationId: rt.orgId,
          title: `${rt.name} Widget`,
        },
      });

      if (!widget) {
        await prisma.dashboardWidget.create({
          data: {
            organizationId: rt.orgId,
            title: `${rt.name} Widget`,
            widgetType: pickOne([
              WidgetType.NUMBER_CARD,
              WidgetType.CHART,
              WidgetType.TABLE,
            ]),
            reportTemplateId: report.id,
            config: { seed: true, reportName: rt.name } as any,
            orderIndex: randInt(0, 6),
          },
        });
      }

      const schedule =
        (await prisma.scheduledReport.findFirst({
          where: {
            organizationId: rt.orgId,
            reportTemplateId: report.id,
          },
        })) ??
        (await prisma.scheduledReport.create({
          data: {
            organizationId: rt.orgId,
            reportTemplateId: report.id,
            frequency: pickOne([
              ReportFrequency.DAILY,
              ReportFrequency.WEEKLY,
              ReportFrequency.MONTHLY,
            ]),
            dayOfWeek: randInt(0, 6),
            dayOfMonth: randInt(1, 28),
            timeOfDay: '09:00',
            isEnabled: true,
          },
        }));

      const existingRuns = await prisma.generatedReport.count({
        where: {
          organizationId: rt.orgId,
          reportTemplateId: report.id,
        },
      });

      if (existingRuns < 3) {
        for (let i = existingRuns; i < 3; i++) {
          await prisma.generatedReport.create({
            data: {
              organizationId: rt.orgId,
              reportTemplateId: report.id,
              scheduledReportId: schedule.id,
              status: pickOne([
                ReportRunStatus.SUCCESS,
                ReportRunStatus.SUCCESS,
                ReportRunStatus.RUNNING,
                ReportRunStatus.FAILED,
              ]),
              format: pickOne([
                ReportFormat.PDF,
                ReportFormat.CSV,
                ReportFormat.XLSX,
              ]),
              fileUrl: `https://example.com/reports/${report.id}-${i}.pdf`,
              fileName: `${slugify(rt.name)}-${i}.pdf`,
              error: i === 2 ? 'Seeded intermittent failure' : null,
              createdById: rt.createdById,
              startedAt: daysFromNow(-randInt(1, 20)),
              finishedAt: daysFromNow(-randInt(1, 20)),
            },
          });
        }
      }
    }
  }

  console.log('🌴 Seeding TimeOffEntitlements...');
  const year = new Date().getFullYear();

  const orgUsers = await prisma.user.findMany({
    where: {
      organizationId: { not: null },
    },
    select: {
      id: true,
      organizationId: true,
    },
  });

  for (const u of orgUsers) {
    await prisma.timeOffEntitlement.upsert({
      where: {
        userId_year: {
          userId: u.id,
          year,
        },
      },
      update: {},
      create: {
        userId: u.id,
        year,
        totalDays: 18 + Math.floor(Math.random() * 8),
        carryOver: Math.floor(Math.random() * 5),
      },
    });
  }

  console.log(`✅ TimeOffEntitlements created: ${orgUsers.length}`);

  for (const employee of allEmployees) {
    const count = await prisma.timeOffRequest.count({
      where: { userId: employee.id },
    });

    if (count >= 3) continue;

    const toCreate = 3 - count;
    for (let i = 0; i < toCreate; i++) {
      const startOffset = randInt(-90, 90);
      const duration = randInt(1, 5);

      await prisma.timeOffRequest.create({
        data: {
          userId: employee.id,
          type: pickOne([
            TimeOffType.ANNUAL,
            TimeOffType.SICK,
            TimeOffType.UNPAID,
            TimeOffType.OTHER,
          ]),
          status: pickOne([
            TimeOffStatus.REQUESTED,
            TimeOffStatus.APPROVED,
            TimeOffStatus.REJECTED,
          ]),
          startDate: daysFromNow(startOffset),
          endDate: daysFromNow(startOffset + duration),
        },
      });
    }
  }

  console.log('✅ ALL DATA SEEDED');
  console.log(`✅ Organizations: ${orgContexts.length}`);
  console.log(`✅ Users in orgs: ${allOrgUsers.length}`);
  console.log(`✅ Employees: ${allEmployees.length}`);
  console.log(`✅ Checklist seeds processed: ${checklistSeedCounter - 1}`);
}
