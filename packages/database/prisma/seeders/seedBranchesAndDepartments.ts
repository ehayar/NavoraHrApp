import {
  PrismaClient,
  OrganizationStatus,
} from '../../src/generated/prisma/client';
import { logSeed } from './_seed.utils';

export async function seedBranchesAndDepartments(prisma: PrismaClient) {
  console.log('🌱 Seeding Branches & Departments...');

  const orgs = await prisma.organization.findMany({
    where: { status: OrganizationStatus.ACTIVE },
  });

  for (const org of orgs) {
    const branchNames = [`${org.name} HQ`, `${org.name} Branch`];

    for (const bn of branchNames) {
      let branch = await prisma.branch.findFirst({
        where: { organizationId: org.id, name: bn, deletedAt: null },
      });

      if (!branch) {
        branch = await prisma.branch.create({
          data: {
            organizationId: org.id,
            name: bn,
            country: 'LB',
            city: 'Beirut',
            street1: 'Seed Street',
          },
        });
      }

      const deptNames = ['Engineering', 'HR'];
      for (const dn of deptNames) {
        let dept = await prisma.department.findFirst({
          where: {
            organizationId: org.id,
            branchId: branch.id,
            name: dn,
            deletedAt: null,
          },
        });

        if (!dept) {
          dept = await prisma.department.create({
            data: {
              organizationId: org.id,
              branchId: branch.id,
              name: dn,
              description: `${dn} department for ${org.name}`,
            },
          });
        }

        logSeed(`Dept ${org.name} / ${branch.name} / ${dept.name}`);
      }
    }
  }

  console.log('✅ Branches & Departments Seeded');
}
