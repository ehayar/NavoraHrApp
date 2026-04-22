import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { ActivityLogService } from '../activity-log/activity-log.service';

import {
  ChecklistTemplateListQuerySchema,
  CreateChecklistTemplateSchema,
  UpdateChecklistTemplateSchema,
  CreateChecklistTemplateTaskSchema,
  UpdateChecklistTemplateTaskSchema,
  ReorderChecklistTemplateTasksSchema,
} from '@repo/contracts';

type Role = 'SUPER_ADMIN' | 'ORG_ADMIN' | 'HR_ADMIN' | 'MANAGER' | 'EMPLOYEE';

@Injectable()
export class ChecklistSettingsService {
  private readonly logger = new Logger(ChecklistSettingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLog: ActivityLogService,
  ) {}

  private roles(user: any): Role[] {
    const raw = user?.roles ?? user?.user?.roles ?? [];
    if (!raw) return [];

    if (Array.isArray(raw)) {
      return raw
        .map((r: any) => {
          if (!r) return null;
          if (typeof r === 'string') return r as Role;
          return (r.role ?? r.name ?? null) as Role | null;
        })
        .filter(Boolean) as Role[];
    }

    return [];
  }

  private perms(user: any) {
    const roles = this.roles(user);

    const isSuperAdmin = roles.includes('SUPER_ADMIN');
    const isOrgAdmin = roles.includes('ORG_ADMIN');
    const isHrAdmin = roles.includes('HR_ADMIN');
    const isManager = roles.includes('MANAGER');
    const isEmployee = roles.includes('EMPLOYEE');

    const canAccessSettings =
      isSuperAdmin || isOrgAdmin || isHrAdmin || isManager;

    const isEmployeeOnly =
      roles.length > 0 && roles.every((r) => r === 'EMPLOYEE');

    return {
      roles,
      isSuperAdmin,
      isOrgAdmin,
      isHrAdmin,
      isManager,
      isEmployee,
      isEmployeeOnly,
      canAccessSettings,
    };
  }

  private isSuperAdmin(user: any) {
    return this.perms(user).isSuperAdmin;
  }

  private assertAdmin(user: any) {
    const { roles, isEmployeeOnly, canAccessSettings } = this.perms(user);

    if (!roles.length) {
      this.logger.warn(
        `Checklist settings blocked: user has no roles loaded (userId=${user?.id})`,
      );
      throw new ForbiddenException(
        'Insufficient permissions (no roles loaded)',
      );
    }

    if (isEmployeeOnly) {
      throw new ForbiddenException(
        'Employees cannot access checklist settings',
      );
    }

    if (!canAccessSettings) {
      throw new ForbiddenException('Insufficient permissions');
    }
  }

  private assertOrg(user: any) {
    if (this.isSuperAdmin(user)) return;

    if (!user?.organizationId) {
      throw new BadRequestException('User has no organization');
    }
  }

  private templateScopeWhere(user: any) {
    if (this.isSuperAdmin(user)) return {};
    return { organizationId: user.organizationId };
  }

  private resolveCreateOrgId(user: any): string | null {
    if (this.isSuperAdmin(user)) {
      return null;
    }

    return user.organizationId;
  }

  async listTemplates(user: any, query: unknown) {
    this.assertAdmin(user);
    this.assertOrg(user);

    const { type, search, isActive, page, limit } =
      ChecklistTemplateListQuerySchema.parse(query);
    const skip = (page - 1) * limit;

    const where: any = {
      ...this.templateScopeWhere(user),
      type,
      ...(typeof isActive === 'boolean' ? { isActive } : {}),
      ...(search?.trim()
        ? { name: { contains: search.trim(), mode: 'insensitive' } }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.checklistTemplate.findMany({
        where,
        include: { tasks: true },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.checklistTemplate.count({ where }),
    ]);

    return {
      data: items.map((t) => ({
        id: t.id,
        name: t.name,
        description: (t as any).description ?? null,
        type: t.type,
        isActive: t.isActive,
        tasksCount: t.tasks.length,
        updatedAt: t.updatedAt.toISOString(),
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getTemplateDetails(user: any, id: string) {
    this.assertAdmin(user);
    this.assertOrg(user);

    const template = await this.prisma.checklistTemplate.findFirst({
      where: { id, ...this.templateScopeWhere(user) } as any,
      include: {
        tasks: {
          include: {
            taskTemplate: { include: { assignedRoles: true } },
          },
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    if (!template) throw new NotFoundException('Template not found');

    return {
      id: template.id,
      name: template.name,
      description: (template as any).description ?? null,
      type: template.type,
      isActive: template.isActive,
      createdAt: template.createdAt.toISOString(),
      updatedAt: template.updatedAt.toISOString(),
      tasks: template.tasks.map((tt) => ({
        templateTaskId: tt.id,
        taskTemplateId: tt.taskTemplateId,
        orderIndex: tt.orderIndex,
        name: tt.taskTemplate.name,
        description: tt.taskTemplate.description ?? null,
        mandatory: tt.taskTemplate.mandatory,
        type: (tt.taskTemplate as any).type ?? 'GENERAL',
        defaultDueDays: (tt as any).defaultDueDays ?? null,
        assignedRoles: tt.taskTemplate.assignedRoles.map((r) => r.role),
      })),
    };
  }

  async createTemplate(user: any, dto: unknown) {
    this.assertAdmin(user);
    this.assertOrg(user);

    const parsed = CreateChecklistTemplateSchema.parse(dto);

    const orgId = this.resolveCreateOrgId(user);
    const name = parsed.name.trim();

    if (!name) throw new BadRequestException('Template name is required');

    const dup = await this.prisma.checklistTemplate.findFirst({
      where: {
        organizationId: orgId,
        type: parsed.type,
        name: { equals: name, mode: 'insensitive' },
      },
      select: { id: true },
    });

    if (dup) {
      const scopeLabel = orgId ? 'this organization' : 'global scope';
      throw new BadRequestException(
        `Template name "${name}" already exists for ${parsed.type} in ${scopeLabel}`,
      );
    }

    const created = await this.prisma.checklistTemplate.create({
      data: {
        organizationId: orgId,
        type: parsed.type,
        name,
        description: parsed.description?.trim() || null,
      } as any,
    });

    try {
      await this.activityLog.log(user, {
        entityType: 'CHECKLIST_TEMPLATE',
        entityId: created.id,
        action: 'CREATED',
        data: { ...parsed, name },
      });
    } catch (error) {
      this.logger.error(
        `Activity log failed after createTemplate | TemplateId=${created.id}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    return created;
  }

  async updateTemplate(user: any, id: string, dto: unknown) {
    this.assertAdmin(user);
    this.assertOrg(user);

    const parsed = UpdateChecklistTemplateSchema.parse(dto);

    const existing = await this.prisma.checklistTemplate.findFirst({
      where: { id, ...this.templateScopeWhere(user) } as any,
      select: { id: true, name: true, type: true, organizationId: true },
    });

    if (!existing) throw new NotFoundException('Template not found');

    const orgId = existing.organizationId;

    if (parsed.name !== undefined) {
      const nextName = parsed.name.trim();
      if (!nextName) throw new BadRequestException('Template name is required');

      const curName = (existing.name ?? '').trim();

      if (nextName.toLowerCase() !== curName.toLowerCase()) {
        const dup = await this.prisma.checklistTemplate.findFirst({
          where: {
            organizationId: orgId,
            type: existing.type,
            id: { not: id },
            name: { equals: nextName, mode: 'insensitive' },
          },
          select: { id: true },
        });

        if (dup) {
          const scopeLabel = orgId ? 'this organization' : 'global scope';
          throw new BadRequestException(
            `Template name "${nextName}" already exists for ${existing.type} in ${scopeLabel}`,
          );
        }
      }
    }

    const updated = await this.prisma.checklistTemplate.update({
      where: { id },
      data: {
        ...(parsed.name !== undefined ? { name: parsed.name.trim() } : {}),
        ...(parsed.description !== undefined
          ? { description: parsed.description?.trim() || null }
          : {}),
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
      } as any,
    });

    try {
      await this.activityLog.log(user, {
        entityType: 'CHECKLIST_TEMPLATE',
        entityId: id,
        action: 'UPDATED',
        data: parsed,
      });
    } catch (error) {
      this.logger.error(
        `Activity log failed after updateTemplate | TemplateId=${id}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    return updated;
  }

  async deleteTemplate(user: any, id: string) {
    this.assertAdmin(user);
    this.assertOrg(user);

    const existing = await this.prisma.checklistTemplate.findFirst({
      where: { id, ...this.templateScopeWhere(user) } as any,
      include: { checklistInstances: { select: { id: true } } },
    });

    if (!existing) throw new NotFoundException('Template not found');

    if (existing.checklistInstances.length) {
      const disabled = await this.prisma.checklistTemplate.update({
        where: { id },
        data: { isActive: false },
      });

      try {
        await this.activityLog.log(user, {
          entityType: 'CHECKLIST_TEMPLATE',
          entityId: id,
          action: 'DISABLED',
          data: { reason: 'Has checklist instances' },
        });
      } catch (error) {
        this.logger.error(
          `Activity log failed after disableTemplate | TemplateId=${id}`,
          error instanceof Error ? error.stack : undefined,
        );
      }

      return disabled;
    }

    await this.prisma.checklistTemplate.delete({ where: { id } });

    try {
      await this.activityLog.log(user, {
        entityType: 'CHECKLIST_TEMPLATE',
        entityId: id,
        action: 'DELETED',
      });
    } catch (error) {
      this.logger.error(
        `Activity log failed after deleteTemplate | TemplateId=${id}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    return { ok: true };
  }

  async addTask(user: any, templateId: string, dto: unknown) {
    this.assertAdmin(user);
    this.assertOrg(user);

    const parsed = CreateChecklistTemplateTaskSchema.parse(dto);
    const name = parsed.name.trim();

    if (!name) throw new BadRequestException('Task name is required');

    const template = await this.prisma.checklistTemplate.findFirst({
      where: { id: templateId, ...this.templateScopeWhere(user) } as any,
      include: { tasks: true },
    });

    if (!template) throw new NotFoundException('Template not found');

    const dup = await this.prisma.checklistTemplateTask.findFirst({
      where: {
        checklistTemplateId: templateId,
        taskTemplate: { name: { equals: name, mode: 'insensitive' } },
      },
      select: { id: true },
    });

    if (dup) {
      throw new BadRequestException(
        `Task name "${name}" already exists in this checklist template`,
      );
    }

    const nextOrderIndex =
      template.tasks.length > 0
        ? Math.max(...template.tasks.map((t) => t.orderIndex)) + 1
        : 0;

    const result = await this.prisma.$transaction(async (tx) => {
      const createdTaskTemplate = await tx.taskTemplate.create({
        data: {
          name,
          description: parsed.description?.trim() || null,
          mandatory: parsed.mandatory,
          type: parsed.type,
        } as any,
      });

      await tx.taskTemplateRole.createMany({
        data: (parsed.assignedRoles ?? []).map((role) => ({
          taskTemplateId: createdTaskTemplate.id,
          role,
        })),
        skipDuplicates: true,
      });

      const link = await tx.checklistTemplateTask.create({
        data: {
          checklistTemplateId: templateId,
          taskTemplateId: createdTaskTemplate.id,
          orderIndex: nextOrderIndex,
          defaultDueDays: parsed.defaultDueDays ?? null,
        } as any,
      });

      return { linkId: link.id, taskTemplateId: createdTaskTemplate.id };
    });

    try {
      await this.activityLog.log(user, {
        entityType: 'CHECKLIST_TEMPLATE',
        entityId: templateId,
        action: 'TASK_ADDED',
        data: { ...parsed, name },
      });
    } catch (error) {
      this.logger.error(
        `Activity log failed after addTask | TemplateId=${templateId}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    return result;
  }

  async updateTask(
    user: any,
    templateId: string,
    templateTaskId: string,
    dto: unknown,
  ) {
    this.assertAdmin(user);
    this.assertOrg(user);

    const parsed = UpdateChecklistTemplateTaskSchema.parse(dto);

    const templateTask = await this.prisma.checklistTemplateTask.findFirst({
      where: { id: templateTaskId, checklistTemplateId: templateId },
      include: {
        checklistTemplate: true,
        taskTemplate: { include: { assignedRoles: true } },
      },
    });

    if (!templateTask) throw new NotFoundException('Template task not found');

    const canAccessTemplate =
      this.isSuperAdmin(user) ||
      templateTask.checklistTemplate.organizationId === user.organizationId;

    if (!canAccessTemplate) {
      throw new ForbiddenException('Insufficient permissions');
    }

    if (parsed.name !== undefined) {
      const nextName = parsed.name.trim();
      if (!nextName) throw new BadRequestException('Task name is required');

      const currentName = (templateTask.taskTemplate.name ?? '').trim();

      if (nextName.toLowerCase() !== currentName.toLowerCase()) {
        const dup = await this.prisma.checklistTemplateTask.findFirst({
          where: {
            checklistTemplateId: templateId,
            id: { not: templateTaskId },
            taskTemplate: { name: { equals: nextName, mode: 'insensitive' } },
          },
          select: { id: true },
        });

        if (dup) {
          throw new BadRequestException(
            `Task name "${nextName}" already exists in this checklist template`,
          );
        }
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.taskTemplate.update({
        where: { id: templateTask.taskTemplateId },
        data: {
          ...(parsed.name !== undefined ? { name: parsed.name.trim() } : {}),
          ...(parsed.description !== undefined
            ? { description: parsed.description?.trim() || null }
            : {}),
          ...(parsed.mandatory !== undefined
            ? { mandatory: parsed.mandatory }
            : {}),
          ...(parsed.type !== undefined ? { type: parsed.type } : {}),
        } as any,
      });

      if (parsed.assignedRoles) {
        await tx.taskTemplateRole.deleteMany({
          where: { taskTemplateId: templateTask.taskTemplateId },
        });

        await tx.taskTemplateRole.createMany({
          data: parsed.assignedRoles.map((role) => ({
            taskTemplateId: templateTask.taskTemplateId,
            role,
          })),
          skipDuplicates: true,
        });
      }

      if (parsed.defaultDueDays !== undefined) {
        await tx.checklistTemplateTask.update({
          where: { id: templateTaskId },
          data: { defaultDueDays: parsed.defaultDueDays } as any,
        });
      }
    });

    try {
      await this.activityLog.log(user, {
        entityType: 'CHECKLIST_TEMPLATE',
        entityId: templateId,
        action: 'TASK_UPDATED',
        data: { templateTaskId, ...parsed },
      });
    } catch (error) {
      this.logger.error(
        `Activity log failed after updateTask | TemplateId=${templateId} | TemplateTaskId=${templateTaskId}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    return { ok: true };
  }

  async deleteTask(user: any, templateId: string, templateTaskId: string) {
    this.assertAdmin(user);
    this.assertOrg(user);

    const templateTask = await this.prisma.checklistTemplateTask.findFirst({
      where: { id: templateTaskId, checklistTemplateId: templateId },
      include: { checklistTemplate: true },
    });

    if (!templateTask) throw new NotFoundException('Template task not found');

    const canAccessTemplate =
      this.isSuperAdmin(user) ||
      templateTask.checklistTemplate.organizationId === user.organizationId;

    if (!canAccessTemplate) {
      throw new ForbiddenException('Insufficient permissions');
    }

    const taskTemplateId = templateTask.taskTemplateId;

    await this.prisma.checklistTemplateTask.delete({
      where: { id: templateTaskId },
    });

    const stillUsed = await this.prisma.checklistTemplateTask.count({
      where: { taskTemplateId },
    });

    if (!stillUsed) {
      await this.prisma.taskTemplate.update({
        where: { id: taskTemplateId },
        data: { isActive: false },
      });
    }

    try {
      await this.activityLog.log(user, {
        entityType: 'CHECKLIST_TEMPLATE',
        entityId: templateId,
        action: 'TASK_DELETED',
        data: { templateTaskId },
      });
    } catch (error) {
      this.logger.error(
        `Activity log failed after deleteTask | TemplateId=${templateId} | TemplateTaskId=${templateTaskId}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    return { ok: true };
  }

  async reorderTasks(user: any, templateId: string, dto: unknown) {
    this.assertAdmin(user);
    this.assertOrg(user);

    const parsed = ReorderChecklistTemplateTasksSchema.parse(dto);

    const template = await this.prisma.checklistTemplate.findFirst({
      where: { id: templateId, ...this.templateScopeWhere(user) } as any,
      include: { tasks: true },
    });

    if (!template) throw new NotFoundException('Template not found');

    const existingIds = new Set(template.tasks.map((t) => t.id));
    const incoming = parsed.orderedTemplateTaskIds;

    if (incoming.length !== existingIds.size) {
      throw new BadRequestException(
        'Invalid reorder payload (length mismatch)',
      );
    }

    for (const id of incoming) {
      if (!existingIds.has(id)) {
        throw new BadRequestException('Invalid reorder payload (unknown id)');
      }
    }

    await this.prisma.$transaction(async (tx) => {
      for (let i = 0; i < incoming.length; i++) {
        await tx.checklistTemplateTask.update({
          where: { id: incoming[i] },
          data: { orderIndex: i },
        });
      }
    });

    try {
      await this.activityLog.log(user, {
        entityType: 'CHECKLIST_TEMPLATE',
        entityId: templateId,
        action: 'TASKS_REORDERED',
        data: parsed,
      });
    } catch (error) {
      this.logger.error(
        `Activity log failed after reorderTasks | TemplateId=${templateId}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    return { ok: true };
  }
}
