import {
  PrismaClient,
  OrganizationStatus,
  EmploymentStatus,
  EmployeeType,
} from '../../src/generated/prisma/client';
import { daysFromNow, logSeed } from './_seed.utils';

function pick<T>(arr: T[], idx: number): T | null {
  return arr.length ? arr[idx % arr.length] : null;
}

function statusForIndex(i: number): EmploymentStatus {
  // distribution: ~20% ONBOARDING, ~65% ACTIVE, ~15% OFFBOARDED
  if (i % 20 === 0 || i % 20 === 1 || i % 20 === 2 || i % 20 === 3)
    return EmploymentStatus.ONBOARDING; // 4/20
  if (i % 20 === 4 || i % 20 === 5 || i % 20 === 6)
    return EmploymentStatus.OFFBOARDED; // 3/20
  return EmploymentStatus.ACTIVE; // 13/20
}

function typeForIndex(i: number): EmployeeType {
  // mostly full time, some part time/contract/intern
  if (i % 10 === 0) return EmployeeType.INTERN;
  if (i % 10 === 1) return EmployeeType.CONTRACT;
  if (i % 10 === 2) return EmployeeType.PART_TIME;
  return EmployeeType.FULL_TIME;
}

function titleFor(
  status: EmploymentStatus,
  type: EmployeeType,
  i: number,
): string {
  if (type === EmployeeType.INTERN) return 'Intern';
  if (type === EmployeeType.CONTRACT) return 'Contractor';
  if (type === EmployeeType.PART_TIME) return 'Part-time Associate';

  // FULL_TIME titles
  if (status === EmploymentStatus.ONBOARDING)
    return i % 2 === 0 ? 'Junior Engineer' : 'Junior Analyst';
  if (status === EmploymentStatus.OFFBOARDED)
    return i % 2 === 0 ? 'Former Specialist' : 'Former Associate';
  return i % 3 === 0
    ? 'Software Engineer'
    : i % 3 === 1
      ? 'Analyst'
      : 'Operations Associate';
}

export async function seedEmployments(prisma: PrismaClient) {
  console.log('🌱 Seeding Employments...');

  const orgs = await prisma.organization.findMany({
    where: { status: OrganizationStatus.ACTIVE },
    include: { branches: { include: { departments: true } } },
  });

  for (const org of orgs) {
    const users = await prisma.user.findMany({
      where: { organizationId: org.id },
      orderBy: { createdAt: 'asc' },
      select: { id: true, email: true },
    });

    if (!users.length) continue;

    const branch = org.branches[0] ?? null;
    const departments = branch?.departments ?? [];
    const deptFallback = departments[0] ?? null;

    for (let i = 0; i < users.length; i++) {
      const u = users[i];

      const status = statusForIndex(i);
      const employeeType = typeForIndex(i);
      const jobTitle = titleFor(status, employeeType, i);

      const joinDate =
        status === EmploymentStatus.OFFBOARDED
          ? daysFromNow(-120)
          : status === EmploymentStatus.ACTIVE
            ? daysFromNow(-60)
            : daysFromNow(-10);

      const exitDate =
        status === EmploymentStatus.OFFBOARDED ? daysFromNow(-5) : null;

      const dept = pick(departments, i) ?? deptFallback;

      const emp = await prisma.employment.upsert({
        where: { userId: u.id },
        update: {
          status,
          employeeType,
          jobTitle,
          joinDate,
          exitDate,
          branchId: branch?.id ?? null,
          departmentId: dept?.id ?? null,
        },
        create: {
          userId: u.id,
          status,
          employeeType,
          jobTitle,
          joinDate,
          exitDate,
          branchId: branch?.id ?? null,
          departmentId: dept?.id ?? null,
        },
      });

      logSeed(`Employment ${u.email} -> ${emp.status} (${emp.employeeType})`);
    }
  }

  console.log('✅ Employments Seeded');
}
