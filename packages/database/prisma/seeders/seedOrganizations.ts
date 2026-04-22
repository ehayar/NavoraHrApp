import {
  PrismaClient,
  OrganizationStatus,
} from '../../src/generated/prisma/client';
import { ORG_SCENARIOS } from './_seed.scenarios';
import { logSeed } from './_seed.utils';

export async function seedOrganizations(prisma: PrismaClient) {
  console.log('🌱 Seeding Organizations...');

  for (const o of ORG_SCENARIOS) {
    const createdBy = await prisma.user.findUnique({
      where: { email: o.createdByEmail },
    });
    if (!createdBy)
      throw new Error(`Missing org creator user: ${o.createdByEmail}`);

    const approvedBy = o.approvedByEmail
      ? await prisma.user.findUnique({ where: { email: o.approvedByEmail } })
      : null;

    const org = await prisma.organization.upsert({
      // createdById is UNIQUE => safe for upsert
      where: { createdById: createdBy.id },
      update: {
        name: o.name,
        status: o.status as OrganizationStatus,
        description: `${o.name} (${o.status}) seeded`,
        website: `https://${o.name.toLowerCase()}.example.com`,
        approvedById: approvedBy?.id ?? null,
        approvedAt: approvedBy ? new Date() : null,
        deletedAt: null,
      },
      create: {
        name: o.name,
        status: o.status as OrganizationStatus,
        description: `${o.name} (${o.status}) seeded`,
        website: `https://${o.name.toLowerCase()}.example.com`,
        createdById: createdBy.id,
        approvedById: approvedBy?.id ?? null,
        approvedAt: approvedBy ? new Date() : null,
      },
    });

    // Ensure creator is member too (membership is organizationId on User)
    await prisma.user.update({
      where: { id: createdBy.id },
      data: { organizationId: org.id },
    });

    logSeed(
      `Organization ${org.name} (${org.status}) createdBy=${o.createdByEmail}`,
    );
  }

  console.log('✅ Organizations Seeded');
}
