import {
  PrismaClient,
  OrganizationStatus,
} from '../../src/generated/prisma/client';
import { logSeed } from './_seed.utils';

export async function seedOrgMembership(prisma: PrismaClient) {
  console.log('🌱 Seeding Org Membership (User.organizationId)...');

  const org = await prisma.organization.findFirst({
    where: { status: OrganizationStatus.ACTIVE },
    orderBy: { createdAt: 'asc' },
  });

  if (!org) {
    console.warn('No ACTIVE organization found. Skipping org membership.');
    return;
  }

  const dangling = await prisma.user.findMany({
    where: { organizationId: null },
  });

  for (const u of dangling) {
    await prisma.user.update({
      where: { id: u.id },
      data: { organizationId: org.id },
    });
    logSeed(`Attached ${u.email} -> ${org.name}`);
  }

  console.log('✅ Org Membership Seeded');
}
