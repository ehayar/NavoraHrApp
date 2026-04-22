import {
  PrismaClient,
  OrganizationStatus,
  UserRole,
} from '../../src/generated/prisma/client';
import { logSeed } from './_seed.utils';

function emailFor(orgName: string, label: string) {
  return `${label.toLowerCase()}@${orgName.toLowerCase()}.example.com`;
}

async function ensureRole(
  prisma: PrismaClient,
  userId: string,
  role: UserRole,
) {
  await prisma.userRoleAssignment.upsert({
    where: { userId_role: { userId, role } },
    update: {},
    create: { userId, role },
  });
}

export async function seedOrgScenarioUsers(prisma: PrismaClient) {
  console.log('🌱 Seeding Scenario Users for ACTIVE orgs...');

  const orgs = await prisma.organization.findMany({
    where: { status: OrganizationStatus.ACTIVE },
  });

  for (const org of orgs) {
    const defs = [
      {
        email: emailFor(org.name, 'admin'),
        name: `${org.name} Org Admin`,
        roles: [UserRole.ORG_ADMIN],
      },
      {
        email: emailFor(org.name, 'hr'),
        name: `${org.name} HR Admin`,
        roles: [UserRole.HR_ADMIN],
      },
      {
        email: emailFor(org.name, 'manager'),
        name: `${org.name} Manager`,
        roles: [UserRole.MANAGER],
      },
      {
        email: emailFor(org.name, 'employee'),
        name: `${org.name} Employee`,
        roles: [UserRole.EMPLOYEE],
      },
    ] as const;

    for (const d of defs) {
      const user = await prisma.user.upsert({
        where: { email: d.email },
        update: { name: d.name, isConfirmed: true, organizationId: org.id },
        create: {
          email: d.email,
          name: d.name,
          isConfirmed: true,
          organizationId: org.id,
        },
      });

      for (const r of d.roles) await ensureRole(prisma, user.id, r);

      logSeed(`${d.email} -> org=${org.name} roles=${d.roles.join(',')}`);
    }
  }

  console.log('✅ Scenario Users Seeded');
}
