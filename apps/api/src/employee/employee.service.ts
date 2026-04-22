import {
  Injectable,
  ForbiddenException,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import type {
  CreateEmployeeRequest,
  ListEmployeesQuery,
} from '@repo/contracts';

const STAFF_ROLES = new Set([
  'SUPER_ADMIN',
  'ORG_ADMIN',
  'HR_ADMIN',
  'MANAGER',
]);

@Injectable()
export class EmployeeService {
  constructor(private readonly prisma: PrismaService) {}

  private normalizeRoles(actor: any): string[] {
    const raw = actor?.roles;
    if (!raw) return [];

    if (Array.isArray(raw)) {
      return raw
        .map((r: any) => (typeof r === 'string' ? r : r?.role))
        .filter(Boolean);
    }

    return [];
  }

  private isSuperAdmin(actor: any) {
    return this.normalizeRoles(actor).includes('SUPER_ADMIN');
  }

  private async assertStaff(actorId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: actorId },
      select: {
        roles: { select: { role: true } },
        employments: { select: { status: true } },
        organizationId: true,
      },
    });

    if (!user) throw new ForbiddenException('User not found');

    const storedRoles = user.roles.map((r) => r.role);
    const employmentStatus = user.employments?.status ?? null;
    const isSuperAdmin = storedRoles.includes('SUPER_ADMIN');

    if (!isSuperAdmin && employmentStatus !== 'ACTIVE') {
      throw new ForbiddenException('Not allowed (user is not ACTIVE)');
    }

    const ok = storedRoles.some((r) => STAFF_ROLES.has(r));
    if (!ok) throw new ForbiddenException('Not allowed');

    return { isSuperAdmin, organizationId: user.organizationId };
  }

  private async assertOrgScope(actor: any, targetOrgId: string | null) {
    if (this.isSuperAdmin(actor)) return;

    if (
      actor?.organizationId &&
      targetOrgId &&
      actor.organizationId !== targetOrgId
    ) {
      throw new ForbiddenException('Not allowed for this organization');
    }

    if (actor?.organizationId && !targetOrgId) {
      throw new ForbiddenException('Not allowed for this organization');
    }
  }

  async offboardEmployee(actor: any, employeeId: string) {
    const { isSuperAdmin, organizationId: actorOrgId } = await this.assertStaff(
      actor.id,
    );

    const employee = await this.prisma.user.findFirst({
      where: {
        id: employeeId,
        ...(isSuperAdmin ? {} : { organizationId: actorOrgId }),
      },
      include: {
        employments: true,
        checklistInstances: {
          select: { id: true, status: true, type: true },
          orderBy: { startedAt: 'desc' },
        },
      },
    });

    if (!employee) throw new NotFoundException('Employee not found');

    if (!employee.employments) {
      throw new BadRequestException('Employee has no employment record');
    }

    if (employee.employments.status === 'OFFBOARDED') {
      return { ok: true, note: 'Already OFFBOARDED' };
    }

    if (employee.employments.status !== 'ACTIVE') {
      throw new BadRequestException('Only ACTIVE employees can be offboarded');
    }

    const latestOffboarding = employee.checklistInstances.find(
      (c) => c.type === 'OFFBOARDING',
    );

    if (!latestOffboarding) {
      throw new BadRequestException(
        'Cannot offboard: assign an offboarding checklist first',
      );
    }

    if (latestOffboarding.status !== 'COMPLETED') {
      throw new BadRequestException(
        'Cannot offboard: offboarding checklist must be completed first',
      );
    }

    const now = new Date();

    const result = await this.prisma.$transaction(async (tx) => {
      const updatedEmployment = await tx.employment.update({
        where: { id: employee.employments!.id },
        data: {
          status: 'OFFBOARDED',
          exitDate: employee.employments!.exitDate ?? now,
        },
      });

      const updatedChecklists = await tx.checklistInstance.updateMany({
        where: {
          employeeId,
          type: 'OFFBOARDING',
          status: { not: 'COMPLETED' },
        },
        data: {
          status: 'COMPLETED',
          completedAt: now,
        },
      });

      await tx.taskInstance.updateMany({
        where: {
          checklistInstance: { employeeId, type: 'OFFBOARDING' },
          status: 'COMPLETED',
          completedAt: null,
        },
        data: { completedAt: now },
      });

      return {
        employmentStatus: updatedEmployment.status,
        updatedChecklistCount: updatedChecklists.count,
      };
    });

    return {
      data: {
        employeeId,
        status: result.employmentStatus,
        checklistInstancesCompleted: result.updatedChecklistCount,
      },
    };
  }

  async createEmployee(actor: any, dto: CreateEmployeeRequest) {
    const { isSuperAdmin, organizationId: actorOrgId } = await this.assertStaff(
      actor.id,
    );

    const departmentIdRaw =
      dto.departmentId ?? dto.employment?.departmentId ?? null;
    const branchIdRaw = dto.employment?.branchId ?? null;

    const departmentId =
      typeof departmentIdRaw === 'string' && departmentIdRaw.trim() !== ''
        ? departmentIdRaw.trim()
        : null;

    const branchId =
      typeof branchIdRaw === 'string' && branchIdRaw.trim() !== ''
        ? branchIdRaw.trim()
        : null;

    const requestedOrgId =
      typeof dto.organizationId === 'string' && dto.organizationId.trim() !== ''
        ? dto.organizationId.trim()
        : null;

    let departmentRecord: {
      id: string;
      organizationId: string;
      branchId: string | null;
    } | null = null;

    if (departmentId) {
      departmentRecord = await this.prisma.department.findFirst({
        where: {
          id: departmentId,
          deletedAt: null,
        },
        select: {
          id: true,
          organizationId: true,
          branchId: true,
        },
      });

      if (!departmentRecord) {
        throw new BadRequestException('Invalid department');
      }
    }

    let branchRecord: {
      id: string;
      organizationId: string;
    } | null = null;

    if (branchId) {
      branchRecord = await this.prisma.branch.findFirst({
        where: {
          id: branchId,
          deletedAt: null,
        },
        select: {
          id: true,
          organizationId: true,
        },
      });

      if (!branchRecord) {
        throw new BadRequestException('Invalid branch');
      }
    }

    const inferredOrgId =
      requestedOrgId ??
      departmentRecord?.organizationId ??
      branchRecord?.organizationId ??
      actorOrgId ??
      null;

    if (!inferredOrgId) {
      throw new BadRequestException(
        isSuperAdmin
          ? 'Select a department or branch, or send organizationId'
          : 'No organization on actor or request',
      );
    }

    if (!isSuperAdmin && actorOrgId && inferredOrgId !== actorOrgId) {
      throw new ForbiddenException('Not allowed for this organization');
    }

    if (departmentRecord && departmentRecord.organizationId !== inferredOrgId) {
      throw new BadRequestException(
        'Selected department does not belong to the selected organization',
      );
    }

    if (branchRecord && branchRecord.organizationId !== inferredOrgId) {
      throw new BadRequestException(
        'Selected branch does not belong to the selected organization',
      );
    }

    if (
      departmentRecord &&
      branchId &&
      departmentRecord.branchId &&
      departmentRecord.branchId !== branchId
    ) {
      throw new BadRequestException(
        'Selected department does not belong to the selected branch',
      );
    }

    const email = dto.email.trim().toLowerCase();
    const name = dto.name.trim();

    if (!name) {
      throw new BadRequestException('Name is required');
    }

    if (!email) {
      throw new BadRequestException('Email is required');
    }

    const exists = await this.prisma.user.findUnique({
      where: { email },
    });

    if (exists) {
      throw new ConflictException('Email already exists');
    }

    const joinDateValue =
      dto.employment.joinDate instanceof Date
        ? dto.employment.joinDate
        : new Date(dto.employment.joinDate);

    if (Number.isNaN(joinDateValue.getTime())) {
      throw new BadRequestException('Invalid join date');
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          name,
          organizationId: inferredOrgId,
          departmentId,
          isConfirmed: false,
        },
      });

      await tx.userRoleAssignment.createMany({
        data: dto.roles.map((role) => ({ userId: user.id, role })),
        skipDuplicates: true,
      });

      if (dto.createProfile) {
        await tx.userProfile.create({
          data: { userId: user.id },
        });
      }

      const employment = await tx.employment.create({
        data: {
          userId: user.id,
          jobTitle: dto.employment.jobTitle,
          employeeType: dto.employment.employeeType,
          status: dto.employment.status,
          joinDate: joinDateValue,
          branchId,
          departmentId,
        },
      });

      await tx.activityLog.create({
        data: {
          organization: { connect: { id: inferredOrgId } },
          actor: actor?.id ? { connect: { id: actor.id } } : undefined,
          entityType: 'User',
          entityId: user.id,
          action: 'EMPLOYEE_CREATED',
          data: {
            employmentId: employment.id,
            departmentId,
            branchId,
          },
        },
      });

      return { user, employment };
    });

    return { data: created };
  }

  async getEmployee(actor: any, employeeId: string) {
    await this.assertStaff(actor.id);

    const u = await this.prisma.user.findUnique({
      where: { id: employeeId },
      include: {
        roles: { select: { role: true } },
        profile: true,
        employments: true,
      },
    });

    if (!u) throw new NotFoundException('Employee not found');

    await this.assertOrgScope(actor, u.organizationId);

    return {
      data: {
        id: u.id,
        email: u.email,
        name: u.name,
        isConfirmed: u.isConfirmed,
        organizationId: u.organizationId,
        departmentId: u.departmentId,
        createdAt: u.createdAt.toISOString(),
        updatedAt: u.updatedAt.toISOString(),
        roles: u.roles.map((r) => ({ role: r.role })),
        profile: u.profile
          ? {
              dateOfBirth: u.profile.dateOfBirth?.toISOString() ?? null,
              gender: u.profile.gender ?? null,
              bio: u.profile.bio ?? null,
              phoneNumber: u.profile.phoneNumber ?? null,
              street1: u.profile.street1 ?? null,
              street2: u.profile.street2 ?? null,
              city: u.profile.city ?? null,
              state: u.profile.state ?? null,
              postalCode: u.profile.postalCode ?? null,
              country: u.profile.country ?? null,
              emergencyContactName: u.profile.emergencyContactName ?? null,
              emergencyContactPhone: u.profile.emergencyContactPhone ?? null,
              emergencyContactRelation:
                u.profile.emergencyContactRelation ?? null,
              nationality: u.profile.nationality ?? null,
              profilePictureUrl: u.profile.profilePictureUrl ?? null,
              createdAt: u.profile.createdAt.toISOString(),
              updatedAt: u.profile.updatedAt.toISOString(),
            }
          : null,
        employment: u.employments
          ? {
              id: u.employments.id,
              jobTitle: u.employments.jobTitle,
              employeeType: u.employments.employeeType,
              status: u.employments.status,
              joinDate: u.employments.joinDate.toISOString(),
              exitDate: u.employments.exitDate?.toISOString() ?? null,
              branchId: u.employments.branchId ?? null,
              departmentId: u.employments.departmentId ?? null,
              createdAt: u.employments.createdAt.toISOString(),
              updatedAt: u.employments.updatedAt.toISOString(),
            }
          : null,
      },
    };
  }

  async deleteEmployee(actor: any, employeeId: string) {
    await this.assertStaff(actor.id);

    if (actor?.id === employeeId) {
      throw new ForbiddenException('You cannot delete yourself');
    }

    const target = await this.prisma.user.findUnique({
      where: { id: employeeId },
      select: {
        id: true,
        organizationId: true,
        roles: { select: { role: true } },
      },
    });

    if (!target) throw new NotFoundException('Employee not found');

    await this.assertOrgScope(actor, target.organizationId);

    const targetRoles = target.roles.map((r) => r.role);
    if (!this.isSuperAdmin(actor) && targetRoles.includes('SUPER_ADMIN')) {
      throw new ForbiddenException('Not allowed');
    }

    await this.prisma.$transaction(async (tx) => {
      if (target.organizationId) {
        await tx.activityLog.create({
          data: {
            organization: { connect: { id: target.organizationId } },
            actor: actor?.id ? { connect: { id: actor.id } } : undefined,
            entityType: 'User',
            entityId: target.id,
            action: 'EMPLOYEE_DELETED',
            data: {},
          },
        });
      }

      await tx.user.delete({ where: { id: employeeId } });
    });

    return { data: { id: employeeId, deleted: true } };
  }

  async listEmployees(actor: any, query: ListEmployeesQuery) {
    const { isSuperAdmin, organizationId: actorOrgId } = await this.assertStaff(
      actor.id,
    );

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const orgId = isSuperAdmin
      ? (query.organizationId ?? actorOrgId)
      : actorOrgId;

    if (!isSuperAdmin && !orgId) {
      throw new ForbiddenException('No organization scope');
    }

    const where: any = {
      ...(orgId ? { organizationId: orgId } : {}),
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      ...(query.role ? { roles: { some: { role: query.role } } } : {}),
      ...(query.status
        ? { employments: { is: { status: query.status } } }
        : {}),
    };

    if (query.search?.trim()) {
      const s = query.search.trim();
      where.OR = [
        { name: { contains: s, mode: 'insensitive' } },
        { email: { contains: s, mode: 'insensitive' } },
        {
          employments: {
            is: { jobTitle: { contains: s, mode: 'insensitive' } },
          },
        },
      ];
    }

    const [total, users] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          roles: { select: { role: true } },
          profile: { select: { profilePictureUrl: true } },
          employments: { select: { status: true, jobTitle: true } },
        },
      }),
    ]);

    const userIds = users.map((u) => u.id);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    if (userIds.length === 0) {
      return { data: [], pagination: { page, limit, total, totalPages } };
    }

    const [tasks, checklists] = await Promise.all([
      this.prisma.taskInstance.findMany({
        where: { checklistInstance: { employeeId: { in: userIds } } },
        select: {
          status: true,
          checklistInstance: {
            select: {
              employeeId: true,
            },
          },
        },
      }),
      this.prisma.checklistInstance.findMany({
        where: { employeeId: { in: userIds } },
        include: {
          checklistTemplate: {
            select: { name: true },
          },
        },
        orderBy: { startedAt: 'desc' },
      }),
    ]);

    const tasksCountMap = new Map<
      string,
      { total: number; completed: number }
    >();
    for (const id of userIds) {
      tasksCountMap.set(id, { total: 0, completed: 0 });
    }

    for (const t of tasks) {
      const employeeId = t.checklistInstance.employeeId;
      const entry = tasksCountMap.get(employeeId);
      if (!entry) continue;

      entry.total += 1;
      if (t.status === 'COMPLETED') entry.completed += 1;
    }

    const latestChecklistMap = new Map<
      string,
      {
        onboarding: null | {
          id: string;
          status: 'IN_PROGRESS' | 'OVERDUE' | 'COMPLETED';
          templateName: string;
          startedAt: string;
          completedAt: string | null;
        };
        offboarding: null | {
          id: string;
          status: 'IN_PROGRESS' | 'OVERDUE' | 'COMPLETED';
          templateName: string;
          startedAt: string;
          completedAt: string | null;
        };
      }
    >();

    for (const id of userIds) {
      latestChecklistMap.set(id, { onboarding: null, offboarding: null });
    }

    for (const c of checklists) {
      const entry = latestChecklistMap.get(c.employeeId);
      if (!entry) continue;

      if (c.type === 'ONBOARDING' && !entry.onboarding) {
        entry.onboarding = {
          id: c.id,
          status: c.status as 'IN_PROGRESS' | 'OVERDUE' | 'COMPLETED',
          templateName: c.checklistTemplate.name,
          startedAt: c.startedAt.toISOString(),
          completedAt: c.completedAt ? c.completedAt.toISOString() : null,
        };
      }

      if (c.type === 'OFFBOARDING' && !entry.offboarding) {
        entry.offboarding = {
          id: c.id,
          status: c.status as 'IN_PROGRESS' | 'OVERDUE' | 'COMPLETED',
          templateName: c.checklistTemplate.name,
          startedAt: c.startedAt.toISOString(),
          completedAt: c.completedAt ? c.completedAt.toISOString() : null,
        };
      }
    }

    return {
      data: users.map((u) => {
        const counts = tasksCountMap.get(u.id) ?? { total: 0, completed: 0 };
        const employmentStatus = u.employments?.status ?? null;
        const assigned = latestChecklistMap.get(u.id) ?? {
          onboarding: null,
          offboarding: null,
        };

        const hasOnboardingChecklist = !!assigned.onboarding;
        const hasOffboardingChecklist = !!assigned.offboarding;

        const hasActiveOnboardingChecklist =
          !!assigned.onboarding && assigned.onboarding.status !== 'COMPLETED';

        const hasActiveOffboardingChecklist =
          !!assigned.offboarding && assigned.offboarding.status !== 'COMPLETED';

        const canActivate =
          employmentStatus !== 'ACTIVE' &&
          hasOnboardingChecklist &&
          counts.total > 0 &&
          counts.completed === counts.total;

        const canAssignOnboarding =
          employmentStatus !== 'ACTIVE' &&
          employmentStatus !== 'OFFBOARDED' &&
          !hasOnboardingChecklist;

        const canAssignOffboarding =
          employmentStatus === 'ACTIVE' && !hasOffboardingChecklist;

        const canAssignChecklist =
          employmentStatus !== 'ACTIVE' &&
          !hasActiveOnboardingChecklist &&
          !hasActiveOffboardingChecklist;

        const canOffboard =
          employmentStatus === 'ACTIVE' &&
          !!assigned.offboarding &&
          assigned.offboarding.status === 'COMPLETED';

        return {
          id: u.id,
          email: u.email,
          name: u.name,
          organizationId: u.organizationId ?? null,
          departmentId: u.departmentId ?? null,
          assignedChecklists: assigned,
          employmentStatus,
          jobTitle: u.employments?.jobTitle ?? null,
          profilePictureUrl: u.profile?.profilePictureUrl ?? null,
          roles: u.roles.map((r) => ({ role: r.role })),
          tasksTotal: counts.total,
          tasksCompleted: counts.completed,

          canActivate,
          canOffboard,
          canAssignChecklist,
          canAssignOnboarding,
          canAssignOffboarding,

          hasOnboardingChecklist,
          hasOffboardingChecklist,
          hasActiveOnboardingChecklist,
          hasActiveOffboardingChecklist,

          createdAt: u.createdAt.toISOString(),
          updatedAt: u.updatedAt.toISOString(),
        };
      }),
      pagination: { page, limit, total, totalPages },
    };
  }

  async activateEmployee(actor: any, employeeId: string) {
    const { isSuperAdmin, organizationId: actorOrgId } = await this.assertStaff(
      actor.id,
    );

    const employee = await this.prisma.user.findFirst({
      where: {
        id: employeeId,
        ...(isSuperAdmin ? {} : { organizationId: actorOrgId }),
      },
      include: {
        employments: true,
        checklistInstances: {
          select: { id: true, status: true, type: true },
          orderBy: { startedAt: 'desc' },
        },
      },
    });

    if (!employee) throw new NotFoundException('Employee not found');

    if (!employee.employments) {
      throw new BadRequestException('Employee has no employment record');
    }

    if (employee.employments.status === 'ACTIVE') {
      return { ok: true, note: 'Already ACTIVE' };
    }

    if (!employee.checklistInstances.length) {
      throw new BadRequestException(
        'Cannot activate: employee must have an assigned checklist',
      );
    }

    const tasks = await this.prisma.taskInstance.findMany({
      where: { checklistInstance: { employeeId } },
      select: { id: true, status: true, completedAt: true },
    });

    if (!tasks.length) {
      throw new BadRequestException(
        'Cannot activate: assigned checklist has no tasks',
      );
    }

    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'COMPLETED').length;

    if (completed !== total) {
      throw new BadRequestException('Cannot activate: tasks still pending');
    }

    const now = new Date();

    const result = await this.prisma.$transaction(async (tx) => {
      const updatedEmployment = await tx.employment.update({
        where: { id: employee.employments!.id },
        data: { status: 'ACTIVE' },
      });

      const updatedChecklists = await tx.checklistInstance.updateMany({
        where: { employeeId, status: { not: 'COMPLETED' } },
        data: { status: 'COMPLETED', completedAt: now },
      });

      await tx.taskInstance.updateMany({
        where: {
          checklistInstance: { employeeId },
          status: 'COMPLETED',
          completedAt: null,
        },
        data: { completedAt: now },
      });

      return {
        employmentStatus: updatedEmployment.status,
        updatedChecklistCount: updatedChecklists.count,
      };
    });

    return {
      data: {
        employeeId,
        status: result.employmentStatus,
        checklistInstancesCompleted: result.updatedChecklistCount,
      },
    };
  }
}
