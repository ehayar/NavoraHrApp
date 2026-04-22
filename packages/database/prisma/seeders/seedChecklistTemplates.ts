import {
  PrismaClient,
  OrganizationStatus,
} from '../../src/generated/prisma/client';
import { CHECKLIST_TEMPLATES } from './_seed.scenarios';
import { logSeed } from './_seed.utils';

export async function seedChecklistTemplates(prisma: PrismaClient) {
  console.log('🌱 Seeding TaskTemplates + ChecklistTemplates...');

  // 1) ensure TaskTemplates exist (no unique on name -> findFirst/create)
  const taskTemplateIdByName = new Map<string, string>();

  for (const block of CHECKLIST_TEMPLATES) {
    for (const t of block.tasks) {
      if (taskTemplateIdByName.has(t.name)) continue;

      let tt = await prisma.taskTemplate.findFirst({ where: { name: t.name } });
      if (!tt) {
        tt = await prisma.taskTemplate.create({
          data: {
            name: t.name,
            description: `${t.name} (${t.type})`,
            type: t.type,
            mandatory: t.mandatory,
            isActive: true,
          },
        });
      }

      // assignedRoles
      for (const role of t.roles) {
        await prisma.taskTemplateRole.upsert({
          where: { taskTemplateId_role: { taskTemplateId: tt.id, role } },
          update: {},
          create: { taskTemplateId: tt.id, role },
        });
      }

      taskTemplateIdByName.set(t.name, tt.id);
      logSeed(`TaskTemplate ${t.name} (${t.type}) roles=${t.roles.join(',')}`);
    }
  }

  // 2) org-specific ChecklistTemplates + tasks
  const orgs = await prisma.organization.findMany({
    where: { status: OrganizationStatus.ACTIVE },
  });

  for (const org of orgs) {
    for (const block of CHECKLIST_TEMPLATES) {
      const name = `${org.name} - ${block.baseName}`;

      let ct = await prisma.checklistTemplate.findFirst({
        where: { organizationId: org.id, type: block.type, name },
      });

      if (!ct) {
        ct = await prisma.checklistTemplate.create({
          data: {
            organizationId: org.id,
            name,
            description: `${block.type} template for ${org.name}`,
            type: block.type,
            isActive: true,
          },
        });
      }

      // checklist template tasks
      for (let i = 0; i < block.tasks.length; i++) {
        const taskName = block.tasks[i].name;
        const taskTemplateId = taskTemplateIdByName.get(taskName);
        if (!taskTemplateId)
          throw new Error(`Missing taskTemplateId for ${taskName}`);

        await prisma.checklistTemplateTask.upsert({
          where: {
            checklistTemplateId_taskTemplateId: {
              checklistTemplateId: ct.id,
              taskTemplateId,
            },
          },
          update: { orderIndex: i, defaultDueDays: i === 0 ? 2 : 5 },
          create: {
            checklistTemplateId: ct.id,
            taskTemplateId,
            orderIndex: i,
            defaultDueDays: i === 0 ? 2 : 5,
          },
        });
      }

      logSeed(`ChecklistTemplate ${ct.name} (${ct.type})`);
    }
  }

  console.log('✅ Checklist Templates Seeded');
}
