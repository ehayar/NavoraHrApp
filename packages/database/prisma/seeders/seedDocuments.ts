import {
  PrismaClient,
  DocumentStatus,
  OrganizationStatus,
} from '../../src/generated/prisma/client';
import { logSeed } from './_seed.utils';

export async function seedDocuments(prisma: PrismaClient) {
  console.log('🌱 Seeding Documents...');

  const orgs = await prisma.organization.findMany({
    where: { status: OrganizationStatus.ACTIVE },
  });

  for (const org of orgs) {
    const tasks = await prisma.taskInstance.findMany({
      where: {
        checklistInstance: { checklistTemplate: { organizationId: org.id } },
      },
      include: { assignedToUser: true },
      take: 10,
    });

    for (const t of tasks.slice(0, 3)) {
      const docs = [
        {
          status: DocumentStatus.UPLOADED,
          suffix: 'uploaded',
          mimeType: 'application/pdf',
        },
        {
          status: DocumentStatus.APPROVED,
          suffix: 'approved',
          mimeType: 'application/pdf',
        },
        {
          status: DocumentStatus.REJECTED,
          suffix: 'rejected',
          mimeType: 'application/pdf',
        },
      ] as const;

      for (const d of docs) {
        const fileName = `seed-${t.id}-${d.suffix}.pdf`;

        const existing = await prisma.document.findFirst({
          where: { taskInstanceId: t.id, fileName },
        });

        if (existing) continue;

        await prisma.document.create({
          data: {
            taskInstanceId: t.id,
            uploadedById: t.assignedToUserId,
            fileUrl: `https://example.com/files/${fileName}`,
            fileName,
            mimeType: d.mimeType,
            fileSize: 150_000,
            status: d.status,
          },
        });

        logSeed(`Document ${fileName} (${d.status})`);
      }
    }
  }

  console.log('✅ Documents Seeded');
}
