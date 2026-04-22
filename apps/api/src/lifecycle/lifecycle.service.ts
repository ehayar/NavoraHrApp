import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import {
  deriveChecklistStatus,
  deriveTaskStatus,
} from '../shared/helpers/lifecycle-status.helper';
import {
  GetLifecycleQuerySchema,
  UpdateLifecycleSchema,
  UpdateLifecycleTaskSchema,
  type LifecycleListResponse,
  type LifecycleDetails,
} from '@repo/contracts';

import { Prisma } from '@repo/db';

type Role = 'SUPER_ADMIN' | 'ORG_ADMIN' | 'HR_ADMIN' | 'MANAGER' | 'EMPLOYEE';

function iso(d: Date | null | undefined): string | null {
  return d ? d.toISOString() : null;
}

function normalizeRoles(user: any): Role[] {
  const roles = Array.isArray(user?.roles) ? user.roles : [];
  return roles.map((r: any) => (r?.role ?? r) as Role).filter(Boolean);
}

@Injectable()
export class LifecycleService {
  private readonly logger = new Logger(LifecycleService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLogService: ActivityLogService,
  ) {}

  private perms(user: any) {
    const roles = normalizeRoles(user);

    const isSuperAdmin = roles.includes('SUPER_ADMIN');
    const isOrgAdmin = roles.includes('ORG_ADMIN');
    const isHrAdmin = roles.includes('HR_ADMIN');
    const isManager = roles.includes('MANAGER');
    const isEmployee = roles.includes('EMPLOYEE');

    const canAdminAll = isSuperAdmin || isOrgAdmin || isHrAdmin;
    const isManagerPlus = isManager || canAdminAll;

    return {
      roles,
      isSuperAdmin,
      isOrgAdmin,
      isHrAdmin,
      isManager,
      isEmployee,
      canAdminAll,
      isManagerPlus,
    };
  }

  private isSuperAdmin(user: any) {
    return this.perms(user).isSuperAdmin;
  }

  private assertOrg(user: any) {
    if (this.isSuperAdmin(user)) return;

    if (!user?.organizationId) {
      throw new ForbiddenException('User is not linked to an organization');
    }
  }

  private employeeOrgWhere(user: any) {
    if (this.isSuperAdmin(user)) return {};
    return { employee: { organizationId: user.organizationId } };
  }

  private userOrgWhere(user: any) {
    if (this.isSuperAdmin(user)) return {};
    return { organizationId: user.organizationId };
  }

  private templateOrgWhere(user: any) {
    if (this.isSuperAdmin(user)) return {};
    return { organizationId: user.organizationId };
  }

  private async syncTaskStatuses(checklistInstanceId: string) {
    const tasks = await this.prisma.taskInstance.findMany({
      where: { checklistInstanceId },
      select: {
        id: true,
        status: true,
        dueDate: true,
        completedAt: true,
      },
    });

    const updates: Prisma.PrismaPromise<any>[] = [];

    for (const task of tasks) {
      const nextStatus = deriveTaskStatus({
        status: task.status,
        dueDate: task.dueDate,
      });

      if (nextStatus !== task.status) {
        updates.push(
          this.prisma.taskInstance.update({
            where: { id: task.id },
            data: {
              status: nextStatus,
              completedAt:
                nextStatus === 'COMPLETED'
                  ? (task.completedAt ?? new Date())
                  : null,
            },
          }),
        );
      }
    }

    if (updates.length) {
      await this.prisma.$transaction(updates);
    }
  }

  private async syncChecklistStatus(checklistInstanceId: string) {
    await this.syncTaskStatuses(checklistInstanceId);

    const tasks = await this.prisma.taskInstance.findMany({
      where: { checklistInstanceId },
      select: { status: true, dueDate: true },
    });

    const nextStatus = deriveChecklistStatus(tasks);

    await this.prisma.checklistInstance.update({
      where: { id: checklistInstanceId },
      data: {
        status: nextStatus,
        completedAt: nextStatus === 'COMPLETED' ? new Date() : null,
      },
    });

    return nextStatus;
  }

  async findAll(user: any, query: unknown): Promise<LifecycleListResponse> {
    this.assertOrg(user);

    const { type, search, status, page, limit } =
      GetLifecycleQuerySchema.parse(query);

    const { isEmployee, isManagerPlus } = this.perms(user);
    const skip = (page - 1) * limit;

    const where: any = {
      ...this.employeeOrgWhere(user),
      type,
      ...(status ? { status } : {}),
    };

    if (isEmployee && !isManagerPlus) {
      where.employeeId = user.id;
    }

    if (search?.trim()) {
      const s = search.trim();
      where.OR = [
        { employee: { name: { contains: s, mode: 'insensitive' } } },
        { employee: { email: { contains: s, mode: 'insensitive' } } },
        { checklistTemplate: { name: { contains: s, mode: 'insensitive' } } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.checklistInstance.findMany({
        where,
        include: {
          employee: {
            include: {
              employments: true,
              profile: true,
            },
          },
          checklistTemplate: true,
          taskInstances: { select: { status: true } },
        },
        skip,
        take: limit,
        orderBy: { startedAt: 'desc' },
      }),
      this.prisma.checklistInstance.count({ where }),
    ]);

    const canEditOrDelete = isManagerPlus;

    const data = items.map((ci) => {
      const totalTasks = ci.taskInstances.length;
      const completedTasks = ci.taskInstances.filter(
        (t) => t.status === 'COMPLETED',
      ).length;

      const completionPercentage = totalTasks
        ? Math.round((completedTasks / totalTasks) * 100)
        : 0;

      const joinDate =
        ci.employee.employments?.joinDate ?? ci.employee.createdAt;

      return {
        id: ci.id,
        type: ci.type,
        status: ci.status,
        templateName: ci.checklistTemplate.name,
        startedAt: iso(ci.startedAt)!,
        completedAt: iso(ci.completedAt),
        user: {
          id: ci.employee.id,
          name: ci.employee.name,
          picture: ci.employee.profile?.profilePictureUrl ?? null,
          joinDate: iso(joinDate)!,
        },
        totalTasks,
        completedTasks,
        completionPercentage,
        canEdit: canEditOrDelete,
        canDelete: canEditOrDelete,
      };
    });

    return {
      data,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findDetails(user: any, id: string): Promise<LifecycleDetails> {
    this.assertOrg(user);

    const { isEmployee, isManagerPlus } = this.perms(user);

    const where: any = {
      id,
      ...this.employeeOrgWhere(user),
    };

    if (isEmployee && !isManagerPlus) {
      where.employeeId = user.id;
    }

    const ci = await this.prisma.checklistInstance.findFirst({
      where,
      include: {
        employee: {
          include: {
            employments: true,
            profile: true,
          },
        },
        checklistTemplate: true,
        taskInstances: {
          include: {
            assignedToUser: { include: { profile: true } },
            taskTemplate: true,
          },
          orderBy: [{ dueDate: 'asc' }, { id: 'asc' }],
        },
      },
    });

    if (!ci) throw new NotFoundException('Lifecycle instance not found');

    const totalTasks = ci.taskInstances.length;
    const completedTasks = ci.taskInstances.filter(
      (t) => t.status === 'COMPLETED',
    ).length;

    const completionPercentage = totalTasks
      ? Math.round((completedTasks / totalTasks) * 100)
      : 0;

    const joinDate = ci.employee.employments?.joinDate ?? ci.employee.createdAt;
    const employmentStatus = ci.employee.employments?.status ?? null;

    const tasks = ci.taskInstances.map((t) => {
      const isAssignee = t.assignedToUserId === user.id;

      const canMarkComplete =
        t.status !== 'COMPLETED' && (isManagerPlus || isAssignee);

      const canReopen = t.status === 'COMPLETED' && isManagerPlus;

      const canComplete = canMarkComplete || canReopen;
      const canEdit = t.status !== 'COMPLETED' && isManagerPlus;
      const canDelete = t.status !== 'COMPLETED' && isManagerPlus;
      const readOnly = !canEdit;

      return {
        id: t.id,
        title: t.title,
        description: t.description ?? t.taskTemplate?.description ?? null,
        mandatory: t.taskTemplate?.mandatory ?? false,
        dueDate: iso(t.dueDate),
        status: t.status,
        assignee: {
          id: t.assignedToUser.id,
          name: t.assignedToUser.name,
          picture: t.assignedToUser.profile?.profilePictureUrl ?? null,
        },
        readOnly,
        canComplete,
        canEdit,
        canDelete,
      };
    });

    const canEditOrDeleteLifecycle = isManagerPlus;

    const canAddTask =
      isManagerPlus &&
      !(
        (ci.type === 'ONBOARDING' && employmentStatus === 'ACTIVE') ||
        (ci.type === 'OFFBOARDING' && employmentStatus === 'OFFBOARDED')
      );

    return {
      id: ci.id,
      type: ci.type,
      status: ci.status,
      templateName: ci.checklistTemplate.name,
      startedAt: iso(ci.startedAt)!,
      completedAt: iso(ci.completedAt),
      user: {
        id: ci.employee.id,
        name: ci.employee.name,
        picture: ci.employee.profile?.profilePictureUrl ?? null,
        joinDate: iso(joinDate)!,
        employmentStatus,
      },
      totalTasks,
      completedTasks,
      completionPercentage,
      canEdit: canEditOrDeleteLifecycle,
      canDelete: canEditOrDeleteLifecycle,
      canAddTask,
      tasks,
    } as LifecycleDetails;
  }

  async getTaskDetails(user: any, lifecycleId: string, taskId: string) {
    this.assertOrg(user);

    const { isManagerPlus, isEmployee } = this.perms(user);

    const taskInstance = await this.prisma.taskInstance.findFirst({
      where: {
        id: taskId,
        checklistInstanceId: lifecycleId,
        checklistInstance: this.employeeOrgWhere(user),
      },
      include: {
        checklistInstance: {
          include: {
            employee: { include: { profile: true } },
          },
        },
        assignedToUser: { include: { profile: true } },
        taskTemplate: true,
      },
    });

    if (!taskInstance) throw new NotFoundException('Task not found');

    const isAssignee = taskInstance.assignedToUserId === user.id;
    const isLifecycleOwner =
      taskInstance.checklistInstance.employeeId === user.id;

    const canView =
      isManagerPlus || (isEmployee && isLifecycleOwner) || isAssignee;

    if (!canView) {
      throw new ForbiddenException('Insufficient permissions');
    }

    const canMarkComplete =
      taskInstance.status !== 'COMPLETED' && (isManagerPlus || isAssignee);

    const canReopen = taskInstance.status === 'COMPLETED' && isManagerPlus;
    const canComplete = canMarkComplete || canReopen;

    const canEdit = taskInstance.status !== 'COMPLETED' && isManagerPlus;
    const canDelete = taskInstance.status !== 'COMPLETED' && isManagerPlus;
    const readOnly = !canEdit;

    const mandatory = taskInstance.taskTemplate?.mandatory ?? false;
    const typeLabel = mandatory ? 'MANDATORY' : 'OPTIONAL';

    return {
      id: taskInstance.id,
      lifecycleId,
      checklistType: taskInstance.checklistInstance.type,
      task: {
        id: taskInstance.taskTemplateId ?? taskInstance.id,
        name: taskInstance.title,
        description:
          taskInstance.description ??
          taskInstance.taskTemplate?.description ??
          null,
        mandatory,
        typeLabel,
      },
      assignee: {
        id: taskInstance.assignedToUser.id,
        name: taskInstance.assignedToUser.name,
        email: taskInstance.assignedToUser.email,
        picture: taskInstance.assignedToUser.profile?.profilePictureUrl ?? null,
      },
      dueDate: taskInstance.dueDate ? taskInstance.dueDate.toISOString() : null,
      status: taskInstance.status,
      completedAt: taskInstance.completedAt
        ? taskInstance.completedAt.toISOString()
        : null,
      permissions: {
        readOnly,
        canComplete,
        canEdit,
        canDelete,
      },
    };
  }

  private async notifyChecklistAssigneesOnTaskCompleted(
    actor: any,
    taskId: string,
    checklistInstanceId: string,
  ) {
    const task = await this.prisma.taskInstance.findFirst({
      where: { id: taskId, checklistInstanceId },
      include: {
        checklistInstance: {
          include: {
            employee: true,
            taskInstances: {
              select: {
                assignedToUserId: true,
              },
            },
          },
        },
      },
    });

    if (!task) return;

    const organizationId = task.checklistInstance.employee.organizationId;
    if (!organizationId) return;

    const relatedAssigneeIds = task.checklistInstance.taskInstances
      .map((t) => t.assignedToUserId)
      .filter((id): id is string => Boolean(id));

    const adminUsers = await this.prisma.user.findMany({
      where: {
        organizationId,
        roles: {
          some: {
            role: {
              in: ['ORG_ADMIN', 'HR_ADMIN', 'MANAGER'] as any,
            },
          },
        },
      },
      select: { id: true },
    });

    const adminIds = adminUsers.map((u) => u.id);

    const recipientIds = Array.from(
      new Set([...relatedAssigneeIds, ...adminIds]),
    ).filter((id) => id !== actor.id);

    if (!recipientIds.length) return;

    const now = new Date();
    const checklistType = task.checklistInstance.type.toLowerCase();

    await this.prisma.notification.createMany({
      data: recipientIds.map((userId) => ({
        organizationId,
        userId,
        taskInstanceId: task.id,
        checklistInstanceId,
        message: `${actor.name} completed "${task.title}" in ${checklistType} for ${task.checklistInstance.employee.name}.`,
        scheduledFor: now,
        status: 'SENT',
        sentAt: now,
        isRead: false,
        readAt: null,
      })),
    });
  }

  async updateLifecycle(user: any, id: string, dto: unknown) {
    this.assertOrg(user);

    const parsed = UpdateLifecycleSchema.parse(dto);
    const { isManagerPlus } = this.perms(user);

    if (!isManagerPlus) {
      throw new ForbiddenException('Insufficient permissions');
    }

    const ci = await this.prisma.checklistInstance.findFirst({
      where: {
        id,
        ...this.employeeOrgWhere(user),
      },
      include: { employee: { include: { employments: true } } },
    });

    if (!ci) throw new NotFoundException('Lifecycle instance not found');

    const tx: Prisma.PrismaPromise<any>[] = [];

    if (parsed.status) {
      tx.push(
        this.prisma.checklistInstance.update({
          where: { id },
          data: {
            status: parsed.status,
            completedAt: parsed.status === 'COMPLETED' ? new Date() : null,
          },
        }),
      );
    }

    if (parsed.joinDate) {
      const joinDate = new Date(parsed.joinDate);
      if (isNaN(joinDate.getTime())) {
        throw new BadRequestException('Invalid joinDate');
      }

      const employment = ci.employee.employments;
      if (!employment) {
        throw new BadRequestException(
          'Cannot update joinDate because Employment record does not exist for this user',
        );
      }

      tx.push(
        this.prisma.employment.update({
          where: { id: employment.id },
          data: { joinDate },
        }),
      );
    }

    if (!tx.length) return { ok: true };

    const result = await this.prisma.$transaction(tx);

    await this.activityLogService.log(user, {
      entityType: 'LIFECYCLE',
      entityId: id,
      action: 'UPDATED',
      data: parsed,
    });

    this.logger.log(`Lifecycle updated | ID=${id} | UserId=${user.id}`);
    return result[result.length - 1];
  }

  async updateTask(
    user: any,
    lifecycleId: string,
    taskId: string,
    dto: unknown,
  ) {
    this.assertOrg(user);

    const parsed = UpdateLifecycleTaskSchema.parse(dto);
    const { isManagerPlus } = this.perms(user);

    const task = await this.prisma.taskInstance.findFirst({
      where: {
        id: taskId,
        checklistInstanceId: lifecycleId,
        checklistInstance: this.employeeOrgWhere(user),
      },
      include: { checklistInstance: true },
    });

    if (!task) throw new NotFoundException('Task not found');

    const isAssignee = task.assignedToUserId === user.id;

    if (task.status === 'COMPLETED') {
      const tryingToReopen = parsed.status && parsed.status !== 'COMPLETED';

      if (tryingToReopen && !isManagerPlus) {
        throw new ForbiddenException('Only managers/admins can reopen tasks');
      }

      if (!tryingToReopen) {
        throw new ForbiddenException('Completed tasks are read-only');
      }
    }

    const data: any = {};

    if (parsed.status) {
      const isReopen =
        task.status === 'COMPLETED' && parsed.status !== 'COMPLETED';

      if (isReopen && !isManagerPlus) {
        throw new ForbiddenException('Only managers/admins can reopen tasks');
      }

      if (!(isManagerPlus || isAssignee)) {
        throw new ForbiddenException('Cannot change task status');
      }

      data.status = parsed.status;
      data.completedAt = parsed.status === 'COMPLETED' ? new Date() : null;
    }

    if (parsed.dueDate !== undefined || parsed.assignedToUserId !== undefined) {
      if (!isManagerPlus) {
        throw new ForbiddenException('Cannot edit task fields');
      }

      if (task.status === 'COMPLETED') {
        throw new ForbiddenException('Completed tasks are read-only');
      }

      if (parsed.dueDate !== undefined) {
        data.dueDate = parsed.dueDate ? new Date(parsed.dueDate) : null;
      }

      if (parsed.assignedToUserId !== undefined) {
        data.assignedToUserId = parsed.assignedToUserId;
      }
    }

    if (!Object.keys(data).length) return { ok: true };

    const becameCompleted =
      task.status !== 'COMPLETED' && data.status === 'COMPLETED';

    const updated = await this.prisma.taskInstance.update({
      where: { id: taskId },
      data,
    });

    try {
      await this.activityLogService.log(user, {
        entityType: 'TASK_INSTANCE',
        entityId: taskId,
        action: 'UPDATED',
        data,
      });
    } catch (error) {
      this.logger.error(
        `Activity log failed after updateTask | TaskId=${taskId} | LifecycleId=${lifecycleId}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    if (becameCompleted) {
      try {
        await this.notifyChecklistAssigneesOnTaskCompleted(
          user,
          taskId,
          lifecycleId,
        );
      } catch (error) {
        this.logger.error(
          `Notification failed after updateTask | TaskId=${taskId} | LifecycleId=${lifecycleId}`,
          error instanceof Error ? error.stack : undefined,
        );
      }
    }

    try {
      await this.syncChecklistStatus(lifecycleId);
    } catch (error) {
      this.logger.error(
        `Checklist status sync failed after updateTask | TaskId=${taskId} | LifecycleId=${lifecycleId}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    return updated;
  }

  async deleteTask(user: any, lifecycleId: string, taskId: string) {
    this.assertOrg(user);

    const { isManagerPlus } = this.perms(user);
    if (!isManagerPlus) {
      throw new ForbiddenException('Insufficient permissions');
    }

    const task = await this.prisma.taskInstance.findFirst({
      where: {
        id: taskId,
        checklistInstanceId: lifecycleId,
        checklistInstance: this.employeeOrgWhere(user),
      },
      select: { id: true, status: true },
    });

    if (!task) throw new NotFoundException('Task not found');

    if (task.status === 'COMPLETED') {
      throw new ForbiddenException('Completed tasks are read-only');
    }

    await this.prisma.taskInstance.delete({ where: { id: taskId } });

    try {
      await this.activityLogService.log(user, {
        entityType: 'TASK_INSTANCE',
        entityId: taskId,
        action: 'DELETED',
        data: { lifecycleId },
      });
    } catch (error) {
      this.logger.error(
        `Activity log failed after deleteTask | TaskId=${taskId} | LifecycleId=${lifecycleId}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    try {
      await this.syncChecklistStatus(lifecycleId);
    } catch (error) {
      this.logger.error(
        `Checklist status sync failed after deleteTask | TaskId=${taskId} | LifecycleId=${lifecycleId}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    return { ok: true };
  }

  private async pickAssigneeByRole(
    organizationId: string,
    requestedRole: Role,
    lifecycleEmployeeId: string,
    actorUserId: string,
  ) {
    if (requestedRole === 'EMPLOYEE') {
      return lifecycleEmployeeId;
    }

    const actor = await this.prisma.user.findFirst({
      where: { id: actorUserId },
      include: { roles: true },
    });

    const actorRoles = (actor?.roles ?? []).map((r: any) => r.role as Role);

    if (actorRoles.includes(requestedRole)) {
      return actorUserId;
    }

    const eligible = await this.prisma.user.findFirst({
      where: {
        organizationId,
        roles: {
          some: {
            role: requestedRole as any,
          },
        },
      },
      select: { id: true },
      orderBy: { createdAt: 'asc' },
    });

    if (eligible) {
      return eligible.id;
    }

    return lifecycleEmployeeId;
  }

  async startLifecycle(user: any, dto: any) {
    this.assertOrg(user);

    const { isManagerPlus, isSuperAdmin } = this.perms(user);
    if (!isManagerPlus) {
      throw new ForbiddenException('Insufficient permissions');
    }

    const employeeId =
      typeof dto?.employeeId === 'string' ? dto.employeeId.trim() : '';
    const checklistTemplateId =
      typeof dto?.checklistTemplateId === 'string'
        ? dto.checklistTemplateId.trim()
        : '';

    if (!employeeId || !checklistTemplateId) {
      throw new BadRequestException(
        'employeeId and checklistTemplateId are required',
      );
    }

    const employee = await this.prisma.user.findFirst({
      where: {
        id: employeeId,
        ...this.userOrgWhere(user),
      },
      include: {
        employments: true,
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    if (!employee.organizationId) {
      throw new BadRequestException(
        'Selected employee is not attached to an organization',
      );
    }

    if (!employee.employments) {
      throw new BadRequestException('Employee has no employment record');
    }

    const template = await this.prisma.checklistTemplate.findFirst({
      where: {
        id: checklistTemplateId,
        isActive: true,
        ...(isSuperAdmin ? {} : { organizationId: employee.organizationId }),
      },
      include: { tasks: true },
    });

    if (!template) {
      throw new NotFoundException('Checklist template not found');
    }

    if (
      !isSuperAdmin &&
      template.organizationId &&
      template.organizationId !== employee.organizationId
    ) {
      throw new ForbiddenException(
        'Checklist template does not belong to the employee organization',
      );
    }

    if (template.type === 'ONBOARDING') {
      if (employee.employments.status === 'ACTIVE') {
        throw new ForbiddenException(
          'Cannot assign onboarding checklist to an ACTIVE employee',
        );
      }

      if (employee.employments.status === 'OFFBOARDED') {
        throw new ForbiddenException(
          'Cannot assign onboarding checklist to an OFFBOARDED employee',
        );
      }

      const existingOnboarding = await this.prisma.checklistInstance.findFirst({
        where: {
          employeeId,
          type: 'ONBOARDING',
        },
        select: { id: true, status: true },
        orderBy: { startedAt: 'desc' },
      });

      if (existingOnboarding) {
        throw new ForbiddenException(
          'Employee already has an onboarding checklist. Add tasks to the existing checklist instead.',
        );
      }
    }

    if (template.type === 'OFFBOARDING') {
      if (employee.employments.status !== 'ACTIVE') {
        throw new ForbiddenException(
          'Only ACTIVE employees can be assigned an offboarding checklist',
        );
      }

      const activeOffboarding = await this.prisma.checklistInstance.findFirst({
        where: {
          employeeId,
          type: 'OFFBOARDING',
          status: { in: ['IN_PROGRESS', 'OVERDUE'] as any },
        },
        select: { id: true, status: true },
        orderBy: { startedAt: 'desc' },
      });

      if (activeOffboarding) {
        throw new ForbiddenException(
          'Employee already has an active offboarding checklist',
        );
      }
    }

    const starter = await this.prisma.user.findFirst({
      where: { id: user.id },
      include: { roles: true },
    });

    if (!starter) {
      throw new NotFoundException('Starter user not found');
    }

    const starterRoles = (starter.roles ?? []).map((r: any) => r.role);

    const instance = await this.prisma.checklistInstance.create({
      data: {
        employeeId,
        checklistTemplateId,
        type: template.type,
        status: 'IN_PROGRESS',
        startedAt: new Date(),
      },
    });

    const now = new Date();

    const templateTasks = await this.prisma.checklistTemplateTask.findMany({
      where: { checklistTemplateId },
      include: {
        taskTemplate: {
          include: {
            assignedRoles: true,
          },
        },
      },
      orderBy: { orderIndex: 'asc' },
    });

    const pickAssignee = async (requiredRoles: string[]): Promise<string> => {
      if (!requiredRoles.length) return employeeId;
      if (requiredRoles.includes('EMPLOYEE')) return employeeId;

      const starterMatches = requiredRoles.some((rr) =>
        starterRoles.includes(rr),
      );
      if (starterMatches) return starter.id;

      const eligible = await this.prisma.user.findFirst({
        where: {
          organizationId: employee.organizationId,
          roles: { some: { role: { in: requiredRoles as any } } },
        },
        select: { id: true },
        orderBy: { createdAt: 'asc' },
      });

      if (eligible) return eligible.id;

      return employeeId;
    };

    if (templateTasks.length) {
      for (const tt of templateTasks) {
        const dueDate =
          typeof tt.defaultDueDays === 'number'
            ? new Date(now.getTime() + tt.defaultDueDays * 86400000)
            : null;

        const requiredRoles = (tt.taskTemplate.assignedRoles ?? []).map(
          (r: any) => r.role,
        );

        const assignedToUserId = await pickAssignee(requiredRoles);

        await this.prisma.taskInstance.create({
          data: {
            checklistInstanceId: instance.id,
            taskTemplateId: tt.taskTemplateId,
            assignedToUserId,
            title: tt.taskTemplate.name,
            description: tt.taskTemplate.description ?? null,
            status: 'PENDING',
            dueDate,
            sourceType: 'TEMPLATE',
            createdById: user.id,
          },
        });
      }
    }

    try {
      await this.syncChecklistStatus(instance.id);
    } catch (error) {
      this.logger.error(
        `Checklist status sync failed after startLifecycle | LifecycleId=${instance.id}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    try {
      await this.activityLogService.log(user, {
        entityType: 'LIFECYCLE',
        entityId: instance.id,
        action: 'CREATED',
        data: { employeeId, checklistTemplateId },
      });
    } catch (error) {
      this.logger.error(
        `Activity log failed after startLifecycle | LifecycleId=${instance.id}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    return instance;
  }

  async finalizeLifecycle(user: any, id: string) {
    this.assertOrg(user);

    const { isManagerPlus } = this.perms(user);
    if (!isManagerPlus) {
      throw new ForbiddenException('Insufficient permissions');
    }

    const ci = await this.prisma.checklistInstance.findFirst({
      where: {
        id,
        ...this.employeeOrgWhere(user),
      },
      select: { id: true },
    });

    if (!ci) throw new NotFoundException('Lifecycle instance not found');

    const nextStatus = await this.syncChecklistStatus(id);

    await this.activityLogService.log(user, {
      entityType: 'LIFECYCLE',
      entityId: id,
      action: 'FINALIZED',
      data: { status: nextStatus },
    });

    return { ok: true, status: nextStatus };
  }

  async getMyNotifications(user: any) {
    this.assertOrg(user);

    if (this.isSuperAdmin(user)) {
      return [];
    }

    const notifications = await this.prisma.notification.findMany({
      where: {
        userId: user.id,
        organizationId: user.organizationId,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        taskInstance: {
          include: {
            taskTemplate: true,
          },
        },
        checklistInstance: {
          include: {
            employee: true,
          },
        },
      },
    });

    return notifications.map((n) => ({
      id: n.id,
      message: n.message,
      status: n.status,
      isRead: n.isRead,
      readAt: n.readAt ? n.readAt.toISOString() : null,
      createdAt: n.createdAt.toISOString(),
      taskInstanceId: n.taskInstanceId ?? null,
      checklistInstanceId: n.checklistInstanceId ?? null,
      checklistType: n.checklistInstance?.type ?? null,
      taskName:
        n.taskInstance?.title ?? n.taskInstance?.taskTemplate?.name ?? null,
      employeeName: n.checklistInstance?.employee.name ?? null,
    }));
  }

  async getUnreadNotificationsCount(user: any) {
    this.assertOrg(user);

    if (this.isSuperAdmin(user)) {
      return { count: 0 };
    }

    const count = await this.prisma.notification.count({
      where: {
        userId: user.id,
        organizationId: user.organizationId,
        isRead: false,
      },
    });

    return { count };
  }

  async markNotificationAsRead(user: any, notificationId: string) {
    this.assertOrg(user);

    if (this.isSuperAdmin(user)) {
      return { ok: true };
    }

    const notification = await this.prisma.notification.findFirst({
      where: {
        id: notificationId,
        userId: user.id,
        organizationId: user.organizationId,
      },
      select: {
        id: true,
        isRead: true,
      },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    if (notification.isRead) {
      return { ok: true };
    }

    await this.prisma.notification.update({
      where: { id: notificationId },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return { ok: true };
  }

  async markAllNotificationsAsRead(user: any) {
    this.assertOrg(user);

    if (this.isSuperAdmin(user)) {
      return { ok: true };
    }

    await this.prisma.notification.updateMany({
      where: {
        userId: user.id,
        organizationId: user.organizationId,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return { ok: true };
  }

  async addTask(user: any, lifecycleId: string, dto: unknown) {
    this.assertOrg(user);

    const { isManagerPlus } = this.perms(user);

    if (!isManagerPlus) {
      throw new ForbiddenException('Insufficient permissions');
    }

    const raw = (dto ?? {}) as any;

    const title = typeof raw.title === 'string' ? raw.title.trim() : '';
    if (!title) {
      throw new BadRequestException('Task title is required');
    }

    const description =
      typeof raw.description === 'string' ? raw.description.trim() : null;

    const dueDate =
      raw.dueDate !== undefined && raw.dueDate !== null && raw.dueDate !== ''
        ? new Date(raw.dueDate)
        : null;

    if (dueDate && Number.isNaN(dueDate.getTime())) {
      throw new BadRequestException('Invalid dueDate');
    }

    const assignedRole =
      typeof raw.assignedRole === 'string' ? raw.assignedRole.trim() : null;

    const directAssignedToUserId =
      typeof raw.assignedToUserId === 'string' &&
      raw.assignedToUserId.trim() !== ''
        ? raw.assignedToUserId.trim()
        : null;

    if (!assignedRole && !directAssignedToUserId) {
      throw new BadRequestException(
        'assignedRole or assignedToUserId is required',
      );
    }

    const lifecycle = await this.prisma.checklistInstance.findFirst({
      where: {
        id: lifecycleId,
        ...this.employeeOrgWhere(user),
      },
      include: {
        employee: {
          include: {
            employments: true,
          },
        },
      },
    });

    if (!lifecycle) {
      throw new NotFoundException('Lifecycle instance not found');
    }

    const employmentStatus = lifecycle.employee.employments?.status ?? null;

    if (lifecycle.type === 'ONBOARDING' && employmentStatus === 'ACTIVE') {
      throw new BadRequestException(
        'Cannot add tasks to onboarding after employee becomes ACTIVE',
      );
    }

    if (lifecycle.type === 'OFFBOARDING' && employmentStatus === 'OFFBOARDED') {
      throw new BadRequestException(
        'Cannot add tasks to offboarding after employee is OFFBOARDED',
      );
    }

    const lifecycleOrgId = lifecycle.employee.organizationId;

    if (!lifecycleOrgId) {
      throw new BadRequestException(
        'Lifecycle employee is not attached to an organization',
      );
    }

    let assignedToUserId = directAssignedToUserId;

    if (assignedToUserId) {
      const assignee = await this.prisma.user.findFirst({
        where: {
          id: assignedToUserId,
          organizationId: lifecycleOrgId,
        },
        select: { id: true },
      });

      if (!assignee) {
        throw new NotFoundException('Assignee not found');
      }
    } else {
      assignedToUserId = await this.pickAssigneeByRole(
        lifecycleOrgId,
        assignedRole as Role,
        lifecycle.employeeId,
        user.id,
      );
    }

    const created = await this.prisma.taskInstance.create({
      data: {
        checklistInstanceId: lifecycleId,
        taskTemplateId: null,
        assignedToUserId,
        title,
        description,
        status: 'PENDING',
        dueDate,
        sourceType: 'MANUAL',
        createdById: user.id,
      },
    });

    try {
      await this.activityLogService.log(user, {
        entityType: 'TASK_INSTANCE',
        entityId: created.id,
        action: 'CREATED',
        data: {
          lifecycleId,
          sourceType: 'MANUAL',
          title: created.title,
          assignedRole: assignedRole ?? null,
          assignedToUserId: created.assignedToUserId,
        },
      });
    } catch (error) {
      this.logger.error(
        `Activity log failed after task creation | TaskId=${created.id} | LifecycleId=${lifecycleId}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    try {
      await this.syncChecklistStatus(lifecycleId);
    } catch (error) {
      this.logger.error(
        `Checklist status sync failed after task creation | TaskId=${created.id} | LifecycleId=${lifecycleId}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    return created;
  }
}
