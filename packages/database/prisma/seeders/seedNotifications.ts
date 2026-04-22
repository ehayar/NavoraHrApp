import {
  PrismaClient,
  NotificationStatus,
  OrganizationStatus,
} from '../../src/generated/prisma/client';
import { daysFromNow, logSeed } from './_seed.utils';

export async function seedNotifications(prisma: PrismaClient) {
  console.log('🌱 Seeding Notifications...');

  const orgs = await prisma.organization.findMany({
    where: { status: OrganizationStatus.ACTIVE },
  });

  for (const org of orgs) {
    const users = await prisma.user.findMany({
      where: { organizationId: org.id },
      take: 5,
    });

    const anyTask = await prisma.taskInstance.findFirst({
      where: {
        checklistInstance: { checklistTemplate: { organizationId: org.id } },
      },
    });

    const anyChecklist = await prisma.checklistInstance.findFirst({
      where: { checklistTemplate: { organizationId: org.id } },
    });

    for (const u of users) {
      const defs = [
        {
          status: NotificationStatus.SCHEDULED,
          when: daysFromNow(1),
          msg: `Seed: scheduled reminder for ${u.email}`,
        },
        {
          status: NotificationStatus.SENT,
          when: daysFromNow(-1),
          msg: `Seed: sent notification for ${u.email}`,
          sentAt: daysFromNow(-1),
        },
        {
          status: NotificationStatus.FAILED,
          when: daysFromNow(0),
          msg: `Seed: failed notification for ${u.email}`,
        },
        {
          status: NotificationStatus.CANCELLED,
          when: daysFromNow(2),
          msg: `Seed: cancelled notification for ${u.email}`,
        },
      ] as const;

      for (const d of defs) {
        const existing = await prisma.notification.findFirst({
          where: {
            organizationId: org.id,
            userId: u.id,
            status: d.status,
            message: d.msg,
          },
        });
        if (existing) continue;

        await prisma.notification.create({
          data: {
            organizationId: org.id,
            userId: u.id,
            status: d.status,
            message: d.msg,
            scheduledFor: d.when,
            sentAt: (d as any).sentAt ?? null,
            taskInstanceId: anyTask?.id ?? null,
            checklistInstanceId: anyChecklist?.id ?? null,
          },
        });

        logSeed(`Notification ${d.status} -> ${u.email}`);
      }
    }
  }

  console.log('✅ Notifications Seeded');
}
