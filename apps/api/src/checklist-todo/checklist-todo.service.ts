import {
  Injectable,
  NotFoundException,
  Logger,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { TaskStatus, UserRole } from '@repo/db';
import {
  GetChecklistTodosQueryDto,
  UpdateChecklistTodoStatusDto,
  GetTaskDetailsResponseDto,
  GetChecklistTodosResponseDto,
  UpdateChecklistTodoResponseDto,
  GetChecklistTodosResponseSchema,
  GetTaskDetailsResponseSchema,
} from '@repo/contracts';
import { ActivityLogService } from 'src/activity-log/activity-log.service';

@Injectable()
export class ChecklistTodoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityLogService: ActivityLogService,
  ) {}

  private readonly logger = new Logger(ChecklistTodoService.name);

  /**
   * Normalize roles from the "user" object.
   * Supports:
   * - user.roles = [{ role: 'ORG_ADMIN' }, ...]
   * - user.roles = ['ORG_ADMIN', ...]
   * - user.role = 'ORG_ADMIN'
   */
  private getUserRoles(user: any): UserRole[] {
    const roles: any[] = Array.isArray(user?.roles) ? user.roles : [];
    const mapped = roles
      .map((r) => (typeof r === 'string' ? r : r?.role))
      .filter(Boolean);

    if (typeof user?.role === 'string') mapped.push(user.role);

    return Array.from(new Set(mapped)) as UserRole[];
  }

  private isSuperAdmin(user: any): boolean {
    return this.getUserRoles(user).includes(UserRole.SUPER_ADMIN);
  }

  private isAdminLike(user: any): boolean {
    const roles = this.getUserRoles(user);
    return (
      roles.includes(UserRole.SUPER_ADMIN) ||
      roles.includes(UserRole.ORG_ADMIN) ||
      roles.includes(UserRole.HR_ADMIN)
    );
  }

  private assertOrg(user: any) {
    if (this.isSuperAdmin(user)) return;

    if (!user?.organizationId) {
      throw new ForbiddenException('User is not attached to an organization');
    }
  }

  /**
   * SUPER_ADMIN can access all organizations.
   * Everyone else stays restricted to their own organization.
   */
  private getChecklistTemplateOrgWhere(user: any) {
    if (this.isSuperAdmin(user)) return {};
    return { organizationId: user.organizationId };
  }

  /**
   * List tasks for logged-in user:
   * - Admin-like users see all tasks in their org
   * - Employees see only tasks assigned to them
   * - SUPER_ADMIN sees tasks across all orgs
   */
  async findAllForUser(
    user: any,
    query: GetChecklistTodosQueryDto,
  ): Promise<GetChecklistTodosResponseDto> {
    this.assertOrg(user);

    const { search, status, type, page, limit } = query;
    const skip = (page - 1) * limit;

    const admin = this.isAdminLike(user);

    // UI "IN_PROGRESS" => DB statuses PENDING + OVERDUE
    const statusFilter =
      status === 'IN_PROGRESS'
        ? { in: [TaskStatus.PENDING, TaskStatus.OVERDUE] }
        : status
          ? (status as TaskStatus)
          : undefined;

    const where: any = {
      checklistInstance: {
        checklistTemplate: this.getChecklistTemplateOrgWhere(user),
        ...(type ? { type } : {}),
      },

      ...(admin ? {} : { assignedToUserId: user.id }),

      ...(statusFilter ? { status: statusFilter } : {}),

      ...(search && {
        OR: [
          {
            taskTemplate: {
              name: { contains: search, mode: 'insensitive' },
            },
          },
          {
            checklistInstance: {
              employee: {
                name: { contains: search, mode: 'insensitive' },
              },
            },
          },
        ],
      }),
    };

    const [tasks, total] = await Promise.all([
      this.prisma.taskInstance.findMany({
        where,
        skip,
        take: limit,
        orderBy: { dueDate: 'asc' },
        include: {
          taskTemplate: true,
          checklistInstance: {
            select: {
              type: true,
              employee: { select: { id: true, name: true } },
            },
          },
          assignedToUser: {
            select: {
              id: true,
              name: true,
              profile: { select: { profilePictureUrl: true } },
            },
          },
        },
      }),
      this.prisma.taskInstance.count({ where }),
    ]);

    const response = {
      data: tasks.map((task) => ({
        id: task.id,
        title: task.title || task.taskTemplate?.name || 'Untitled task',
        dueDate: task.dueDate,
        status: task.status,
        type: task.checklistInstance.type,

        onboardingFor: task.checklistInstance.employee
          ? {
              id: task.checklistInstance.employee.id,
              name: task.checklistInstance.employee.name,
            }
          : null,

        assignedTo: {
          id: task.assignedToUser.id,
          name: task.assignedToUser.name,
          picture: task.assignedToUser.profile?.profilePictureUrl ?? null,
        },
      })),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };

    return GetChecklistTodosResponseSchema.parse(response);
  }

  /**
   * Toggle task status (checkbox)
   * - Employee can update only their assigned tasks
   * - Admin-like can update any task in their org
   * - SUPER_ADMIN can update any task across all orgs
   */
  async updateStatusForUser(
    user: any,
    taskId: string,
    dto: UpdateChecklistTodoStatusDto,
  ): Promise<UpdateChecklistTodoResponseDto> {
    this.assertOrg(user);

    const admin = this.isAdminLike(user);

    try {
      const task = await this.prisma.taskInstance.findFirst({
        where: {
          id: taskId,
          checklistInstance: {
            checklistTemplate: this.getChecklistTemplateOrgWhere(user),
          },
          ...(admin ? {} : { assignedToUserId: user.id }),
        },
      });

      if (!task) {
        this.logger.warn(
          `Task not found | TaskId=${taskId} | UserId=${user.id}`,
        );
        throw new NotFoundException('Task not found');
      }

      const updated = await this.prisma.taskInstance.update({
        where: { id: taskId },
        data: {
          status: dto.status,
          completedAt: dto.status === TaskStatus.COMPLETED ? new Date() : null,
        },
      });

      await this.activityLogService.log(user, {
        entityType: 'CHECKLIST_TASK',
        entityId: taskId,
        action:
          dto.status === TaskStatus.COMPLETED
            ? 'TASK_COMPLETED'
            : 'TASK_REOPENED',
        data: {
          previousStatus: task.status,
          newStatus: dto.status,
        },
      });

      this.logger.log(
        `Task updated | TaskId=${taskId} | UserId=${user.id} | NewStatus=${dto.status}`,
      );

      return {
        id: updated.id,
        status: updated.status,
        completedAt: updated.completedAt,
      };
    } catch (error) {
      const stack = error instanceof Error ? error.stack : undefined;
      this.logger.error(
        `Failed to update task | TaskId=${taskId} | UserId=${user.id}`,
        stack,
      );
      throw error;
    }
  }

  /**
   * Task details:
   * - Employee can read only their assigned tasks
   * - Admin-like can read any task in their org
   * - SUPER_ADMIN can read any task across all orgs
   */
  async findTaskDetailsForUser(
    user: any,
    taskId: string,
  ): Promise<GetTaskDetailsResponseDto> {
    this.assertOrg(user);

    const admin = this.isAdminLike(user);

    const task = await this.prisma.taskInstance.findFirst({
      where: {
        id: taskId,
        checklistInstance: {
          checklistTemplate: this.getChecklistTemplateOrgWhere(user),
        },
        ...(admin ? {} : { assignedToUserId: user.id }),
      },
      include: {
        taskTemplate: true,
        checklistInstance: {
          include: { employee: true },
        },
        assignedToUser: {
          include: { profile: true },
        },
      },
    });

    if (!task) throw new NotFoundException('Task not found');

    const response = {
      id: task.id,
      title: task.title || task.taskTemplate?.name || 'Untitled task',
      description: task.description ?? task.taskTemplate?.description ?? null,
      dueDate: task.dueDate,
      type: task.checklistInstance.type,

      onboardingFor: {
        id: task.checklistInstance.employee.id,
        name: task.checklistInstance.employee.name,
      },

      assignee: {
        id: task.assignedToUser.id,
        name: task.assignedToUser.name,
        picture: task.assignedToUser.profile?.profilePictureUrl ?? null,
      },
    };

    return GetTaskDetailsResponseSchema.parse(response);
  }
}
