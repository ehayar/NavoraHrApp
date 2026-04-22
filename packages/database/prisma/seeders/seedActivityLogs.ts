import {
  PrismaClient,
  OrganizationStatus,
} from '../../src/generated/prisma/client';
import { logSeed } from './_seed.utils';

export async function seedActivityLogs(prisma: PrismaClient) {
  console.log('🌱 Seeding Activity Logs...');

  const orgs = await prisma.organization.findMany({
    where: { status: OrganizationStatus.ACTIVE },
  });

  for (const org of orgs) {
    const actor = await prisma.user.findFirst({
      where: { organizationId: org.id },
    });

    const checklist = await prisma.checklistInstance.findFirst({
      where: { checklistTemplate: { organizationId: org.id } },
    });

    const task = await prisma.taskInstance.findFirst({
      where: {
        checklistInstance: { checklistTemplate: { organizationId: org.id } },
      },
    });

    const entries = [
      checklist && {
        entityType: 'ChecklistInstance',
        entityId: checklist.id,
        action: 'SEED_CHECKLIST_CREATED',
        data: { note: 'seed scenario checklist' },
      },
      task && {
        entityType: 'TaskInstance',
        entityId: task.id,
        action: 'SEED_TASK_STATUS_UPDATED',
        data: { note: 'seed scenario task' },
      },
    ].filter(Boolean) as Array<{
      entityType: string;
      entityId: string;
      action: string;
      data?: any;
    }>;

    for (const e of entries) {
      const existing = await prisma.activityLog.findFirst({
        where: {
          organizationId: org.id,
          entityType: e.entityType,
          entityId: e.entityId,
          action: e.action,
        },
      });
      if (existing) continue;

      await prisma.activityLog.create({
        data: {
          organizationId: org.id,
          actorUserId: actor?.id ?? null,
          entityType: e.entityType,
          entityId: e.entityId,
          action: e.action,
          data: e.data ?? null,
        },
      });

      logSeed(`ActivityLog ${e.action} org=${org.name}`);
    }
  }

  console.log('✅ Activity Logs Seeded');
}
