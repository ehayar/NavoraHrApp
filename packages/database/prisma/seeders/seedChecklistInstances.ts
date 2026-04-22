import {
  PrismaClient,
  ChecklistStatus,
  ChecklistType,
  EmploymentStatus,
  OrganizationStatus,
  TaskStatus,
  UserRole,
} from '../../src/generated/prisma/client';
import { daysFromNow, logSeed } from './_seed.utils';

export async function seedChecklistInstances(prisma: PrismaClient) {
  console.log('🌱 Seeding Checklist Instances + Task Instances...');

  const orgs = await prisma.organization.findMany({
    where: { status: OrganizationStatus.ACTIVE },
  });

  for (const org of orgs) {
    const [manager] = await prisma.user.findMany({
      where: {
        organizationId: org.id,
        roles: { some: { role: UserRole.MANAGER } },
      },
      take: 1,
    });

    const [onboardingUser] = await prisma.user.findMany({
      where: {
        organizationId: org.id,
        employments: { is: { status: EmploymentStatus.ONBOARDING } },
      },
      take: 1,
    });

    const [offboardedUser] = await prisma.user.findMany({
      where: {
        organizationId: org.id,
        employments: { is: { status: EmploymentStatus.OFFBOARDED } },
      },
      take: 1,
    });

    if (!manager || !onboardingUser || !offboardedUser) {
      logSeed(
        `Skip checklist instances for org=${org.name} (missing manager/onboarding/offboarded users)`,
      );
      continue;
    }

    const templates = await prisma.checklistTemplate.findMany({
      where: { organizationId: org.id, isActive: true },
      include: {
        tasks: { orderBy: { orderIndex: 'asc' } },
      },
    });

    const targetStatuses: ChecklistStatus[] = [
      ChecklistStatus.IN_PROGRESS,
      ChecklistStatus.COMPLETED,
      ChecklistStatus.OVERDUE,
    ];

    for (const template of templates) {
      const employeeId =
        template.type === ChecklistType.ONBOARDING
          ? onboardingUser.id
          : offboardedUser.id;

      for (const st of targetStatuses) {
        let instance = await prisma.checklistInstance.findFirst({
          where: { employeeId, checklistTemplateId: template.id, status: st },
        });

        const startedAt =
          st === ChecklistStatus.COMPLETED ? daysFromNow(-10) : daysFromNow(-3);
        const completedAt =
          st === ChecklistStatus.COMPLETED ? daysFromNow(-2) : null;

        if (!instance) {
          instance = await prisma.checklistInstance.create({
            data: {
              employeeId,
              checklistTemplateId: template.id,
              type: template.type,
              status: st,
              startedAt,
              completedAt,
            },
          });
        } else {
          instance = await prisma.checklistInstance.update({
            where: { id: instance.id },
            data: { startedAt, completedAt },
          });
        }

        // Task instances: one per checklistTemplateTask
        for (let i = 0; i < template.tasks.length; i++) {
          const tplTask = template.tasks[i];
          const dueDate =
            st === ChecklistStatus.OVERDUE
              ? daysFromNow(-1)
              : daysFromNow(3 + i);

          let taskStatus: TaskStatus = TaskStatus.PENDING;
          let taskCompletedAt: Date | null = null;

          if (st === ChecklistStatus.COMPLETED) {
            taskStatus = TaskStatus.COMPLETED;
            taskCompletedAt = daysFromNow(-2);
          } else if (st === ChecklistStatus.OVERDUE && i === 0) {
            taskStatus = TaskStatus.OVERDUE;
          } else if (st === ChecklistStatus.IN_PROGRESS && i === 0) {
            taskStatus = TaskStatus.COMPLETED;
            taskCompletedAt = daysFromNow(-1);
          }

          const existingTask = await prisma.taskInstance.findFirst({
            where: {
              checklistInstanceId: instance.id,
              taskTemplateId: tplTask.taskTemplateId,
            },
          });

          if (!existingTask) {
            await prisma.taskInstance.create({
              data: {
                checklistInstanceId: instance.id,
                taskTemplateId: tplTask.taskTemplateId,
                assignedToUserId: manager.id,
                status: taskStatus,
                dueDate,
                completedAt: taskCompletedAt,
              },
            });
          } else {
            await prisma.taskInstance.update({
              where: { id: existingTask.id },
              data: {
                status: taskStatus,
                dueDate,
                completedAt: taskCompletedAt,
                assignedToUserId: manager.id,
              },
            });
          }
        }

        logSeed(
          `ChecklistInstance org=${org.name} type=${template.type} status=${st}`,
        );
      }
    }
  }

  console.log('✅ Checklist Instances Seeded');
}
