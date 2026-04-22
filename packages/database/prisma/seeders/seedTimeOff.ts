import {
  PrismaClient,
  OrganizationStatus,
  TimeOffStatus,
} from '../../src/generated/prisma/client';
import { TIME_OFF_TYPES } from './_seed.scenarios';
import { daysFromNow, logSeed } from './_seed.utils';

export async function seedTimeOff(prisma: PrismaClient) {
  console.log('🌱 Seeding Time Off (Entitlements + Requests)...');

  const year = new Date().getFullYear();

  const orgs = await prisma.organization.findMany({
    where: { status: OrganizationStatus.ACTIVE },
  });

  for (const org of orgs) {
    const users = await prisma.user.findMany({
      where: { organizationId: org.id },
      take: 5,
    });

    for (const u of users) {
      // Entitlements for current year + next year
      for (const y of [year, year + 1]) {
        await prisma.timeOffEntitlement.upsert({
          where: { userId_year: { userId: u.id, year: y } },
          update: { totalDays: 20, carryOver: 2 },
          create: { userId: u.id, year: y, totalDays: 20, carryOver: 2 },
        });
      }

      // Requests covering all statuses
      const reqs = [
        {
          status: TimeOffStatus.REQUESTED,
          start: daysFromNow(10),
          end: daysFromNow(12),
        },
        {
          status: TimeOffStatus.APPROVED,
          start: daysFromNow(-20),
          end: daysFromNow(-18),
        },
        {
          status: TimeOffStatus.REJECTED,
          start: daysFromNow(-40),
          end: daysFromNow(-39),
        },
      ] as const;

      for (const [idx, r] of reqs.entries()) {
        const type = TIME_OFF_TYPES[idx % TIME_OFF_TYPES.length];

        const existing = await prisma.timeOffRequest.findFirst({
          where: {
            userId: u.id,
            status: r.status,
            type,
            startDate: r.start,
            endDate: r.end,
          },
        });
        if (existing) continue;

        await prisma.timeOffRequest.create({
          data: {
            userId: u.id,
            type,
            status: r.status,
            startDate: r.start,
            endDate: r.end,
          },
        });

        logSeed(`TimeOffRequest ${r.status} ${type} -> ${u.email}`);
      }
    }
  }

  console.log('✅ Time Off Seeded');
}
