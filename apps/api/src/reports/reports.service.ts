import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import {
  EmployeeDataReportQuerySchema,
  HeadcountPointInTimeQuerySchema,
  OffboardingReportQuerySchema,
  OnboardingReportQuerySchema,
  TimeOffBalanceReportQuerySchema,
  TimeOffScheduleReportQuerySchema,
  TurnoverReportQuerySchema,
  type EmployeeDataReportResponse,
  type HeadcountPointInTimeResponse,
  type OffboardingReportResponse,
  type OnboardingReportResponse,
  type TimeOffBalanceReportResponse,
  type TimeOffScheduleReportResponse,
  type TurnoverReportResponse,
} from '@repo/contracts';

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

function monthsAgo(n: number) {
  const d = new Date();
  d.setMonth(d.getMonth() - n);
  return d;
}

function currentYearStart() {
  return new Date(new Date().getFullYear(), 0, 1);
}

function currentYearEnd() {
  return new Date(new Date().getFullYear(), 11, 31, 23, 59, 59, 999);
}

function average(nums: number[]): number | null {
  if (!nums.length) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function diffDays(a: Date, b: Date): number {
  const ms = b.getTime() - a.getTime();
  return Math.round(ms / 86400000);
}

function monthKey(d: Date | null | undefined): string {
  if (!d) return 'Unknown';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function pct(numerator: number, denominator: number): number {
  if (!denominator) return 0;
  return numerator / denominator;
}

function clampDateRange(
  from?: Date,
  to?: Date,
  fallbackMonths = 6,
): { from: Date; to: Date } {
  const safeTo = to ? endOfDay(to) : endOfDay(new Date());
  const safeFrom = from
    ? startOfDay(from)
    : startOfDay(monthsAgo(fallbackMonths));
  return { from: safeFrom, to: safeTo };
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  private assertOrg(user: any) {
    if (!user?.organizationId) {
      throw new ForbiddenException('User is not linked to an organization');
    }
  }

  async employeeData(
    user: any,
    query: unknown,
  ): Promise<EmployeeDataReportResponse> {
    this.assertOrg(user);

    const parsed = EmployeeDataReportQuerySchema.parse(query);
    const {
      search,
      departmentId,
      branchId,
      status,
      page,
      limit,
      sortBy,
      sortOrder,
    } = parsed;

    const skip = (page - 1) * limit;

    const where: any = {
      organizationId: user.organizationId,
    };

    if (search?.trim()) {
      const s = search.trim();
      where.OR = [
        { name: { contains: s, mode: 'insensitive' } },
        { email: { contains: s, mode: 'insensitive' } },
        {
          employments: {
            is: {
              jobTitle: { contains: s, mode: 'insensitive' },
            },
          },
        },
        { department: { name: { contains: s, mode: 'insensitive' } } },
      ];
    }

    if (departmentId) {
      where.OR = [{ departmentId }, { employments: { is: { departmentId } } }];
    }

    if (status || branchId) {
      where.employments = {
        is: {
          ...(status ? { status } : {}),
          ...(branchId ? { branchId } : {}),
        },
      };
    }

    const orderBy: any =
      sortBy === 'joinDate'
        ? { employments: { joinDate: sortOrder } }
        : sortBy === 'status'
          ? { employments: { status: sortOrder } }
          : sortBy === 'department'
            ? { department: { name: sortOrder } }
            : { name: sortOrder };

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          profile: true,
          department: true,
          employments: {
            include: {
              branch: true,
              department: true,
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: items.map((u) => ({
        employeeId: u.id,
        name: u.name,
        email: u.email,
        picture: u.profile?.profilePictureUrl ?? null,
        department:
          u.employments?.department?.name ?? u.department?.name ?? null,
        branch: u.employments?.branch?.name ?? null,
        jobTitle: u.employments?.jobTitle ?? null,
        employeeType: u.employments?.employeeType ?? null,
        status: u.employments?.status ?? null,
        joinDate: u.employments?.joinDate ?? null,
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async headcount(
    user: any,
    query: unknown,
  ): Promise<HeadcountPointInTimeResponse> {
    this.assertOrg(user);

    const parsed = HeadcountPointInTimeQuerySchema.parse(query);
    const at = parsed.at ? endOfDay(new Date(parsed.at)) : endOfDay(new Date());

    const employees = await this.prisma.employment.findMany({
      where: {
        user: {
          organizationId: user.organizationId,
        },
        joinDate: { lte: at },
        OR: [{ exitDate: null }, { exitDate: { gt: at } }],
      },
      include: {
        department: true,
      },
    });

    const byDepartmentMap = new Map<string, number>();
    const byTypeMap = new Map<string, number>();

    for (const e of employees) {
      const dept = e.department?.name ?? 'Unassigned';
      const type = e.employeeType ?? 'Unknown';

      byDepartmentMap.set(dept, (byDepartmentMap.get(dept) ?? 0) + 1);
      byTypeMap.set(type, (byTypeMap.get(type) ?? 0) + 1);
    }

    return {
      at,
      total: employees.length,
      byDepartment: Array.from(byDepartmentMap.entries()).map(
        ([label, value]) => ({
          label,
          value,
        }),
      ),
      byEmployeeType: Array.from(byTypeMap.entries()).map(([label, value]) => ({
        label,
        value,
      })),
    };
  }

  async onboarding(
    user: any,
    query: unknown,
  ): Promise<OnboardingReportResponse> {
    this.assertOrg(user);

    const parsed = OnboardingReportQuerySchema.parse(query);
    const { from, to } = clampDateRange(
      parsed.from ? new Date(parsed.from) : undefined,
      parsed.to ? new Date(parsed.to) : undefined,
      6,
    );

    const where: any = {
      type: 'ONBOARDING',
      employee: {
        organizationId: user.organizationId,
      },
      startedAt: {
        gte: from,
        lte: to,
      },
    };

    if (parsed.departmentId) {
      where.employee = {
        ...where.employee,
        OR: [
          { departmentId: parsed.departmentId },
          { employments: { is: { departmentId: parsed.departmentId } } },
        ],
      };
    }

    if (parsed.branchId) {
      where.employee = {
        ...where.employee,
        employments: {
          is: {
            ...(where.employee?.employments?.is ?? {}),
            branchId: parsed.branchId,
          },
        },
      };
    }

    const rows = await this.prisma.checklistInstance.findMany({
      where,
      include: {
        employee: {
          include: {
            department: true,
            roles: true,
            employments: {
              include: {
                department: true,
              },
            },
          },
        },
        taskInstances: {
          select: {
            status: true,
          },
        },
      },
      orderBy: { startedAt: 'desc' },
    });

    const started = rows.length;
    const completed = rows.filter((r) => r.status === 'COMPLETED').length;
    const inProgress = rows.filter((r) => r.status === 'IN_PROGRESS').length;

    const completionDurations = rows
      .filter((r) => r.completedAt)
      .map((r) => diffDays(r.startedAt, r.completedAt!));

    const trendMap = new Map<string, { started: number; completed: number }>();
    const deptMap = new Map<string, { started: number; completed: number }>();
    const roleMap = new Map<string, { started: number; completed: number }>();

    for (const row of rows) {
      const mk = monthKey(row.startedAt);
      const t = trendMap.get(mk) ?? { started: 0, completed: 0 };
      t.started += 1;
      if (row.status === 'COMPLETED') t.completed += 1;
      trendMap.set(mk, t);

      const dept =
        row.employee.employments?.department?.name ??
        row.employee.department?.name ??
        'Unassigned';

      const d = deptMap.get(dept) ?? { started: 0, completed: 0 };
      d.started += 1;
      if (row.status === 'COMPLETED') d.completed += 1;
      deptMap.set(dept, d);

      const roles = row.employee.roles.map((r) => r.role);
      const labels = roles.length ? roles : ['UNASSIGNED'];
      for (const label of labels) {
        const rr = roleMap.get(label) ?? { started: 0, completed: 0 };
        rr.started += 1;
        if (row.status === 'COMPLETED') rr.completed += 1;
        roleMap.set(label, rr);
      }
    }

    return {
      from,
      to,
      totals: {
        started,
        completed,
        inProgress,
        completionRate: pct(completed, started),
        avgCompletionDays: average(completionDurations),
      },
      trend: Array.from(trendMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([period, v]) => ({
          period,
          started: v.started,
          completed: v.completed,
        })),
      byDepartment: Array.from(deptMap.entries()).map(([label, v]) => ({
        label,
        started: v.started,
        completed: v.completed,
        completionRate: pct(v.completed, v.started),
      })),
      byRole: Array.from(roleMap.entries()).map(([label, v]) => ({
        label,
        started: v.started,
        completed: v.completed,
      })),
      recent: rows.map((r) => {
        const totalTasks = r.taskInstances.length;
        const completedTasks = r.taskInstances.filter(
          (t) => t.status === 'COMPLETED',
        ).length;

        return {
          checklistInstanceId: r.id,
          employeeId: r.employeeId,
          employeeName: r.employee.name,
          department:
            r.employee.employments?.department?.name ??
            r.employee.department?.name ??
            null,
          startedAt: r.startedAt,
          completedAt: r.completedAt ?? null,
          status: r.status,
          completionPercentage: totalTasks
            ? Math.round((completedTasks / totalTasks) * 100)
            : 0,
        };
      }),
    };
  }

  async offboarding(
    user: any,
    query: unknown,
  ): Promise<OffboardingReportResponse> {
    this.assertOrg(user);

    const parsed = OffboardingReportQuerySchema.parse(query);
    const { from, to } = clampDateRange(
      parsed.from ? new Date(parsed.from) : undefined,
      parsed.to ? new Date(parsed.to) : undefined,
      6,
    );

    const where: any = {
      type: 'OFFBOARDING',
      employee: {
        organizationId: user.organizationId,
      },
      startedAt: {
        gte: from,
        lte: to,
      },
    };

    if (parsed.departmentId) {
      where.employee = {
        ...where.employee,
        OR: [
          { departmentId: parsed.departmentId },
          { employments: { is: { departmentId: parsed.departmentId } } },
        ],
      };
    }

    if (parsed.branchId) {
      where.employee = {
        ...where.employee,
        employments: {
          is: {
            ...(where.employee?.employments?.is ?? {}),
            branchId: parsed.branchId,
          },
        },
      };
    }

    const rows = await this.prisma.checklistInstance.findMany({
      where,
      include: {
        employee: {
          include: {
            department: true,
            employments: {
              include: {
                department: true,
              },
            },
          },
        },
        taskInstances: {
          include: {
            taskTemplate: true,
          },
        },
      },
      orderBy: { startedAt: 'desc' },
    });

    const started = rows.length;
    const completed = rows.filter((r) => r.status === 'COMPLETED').length;
    const inProgress = rows.filter((r) => r.status === 'IN_PROGRESS').length;

    const completionDurations = rows
      .filter((r) => r.completedAt)
      .map((r) => diffDays(r.startedAt, r.completedAt!));

    const trendMap = new Map<string, { started: number; completed: number }>();
    const deptMap = new Map<string, { started: number; completed: number }>();
    const blockerMap = new Map<string, number>();

    for (const row of rows) {
      const mk = monthKey(row.startedAt);
      const t = trendMap.get(mk) ?? { started: 0, completed: 0 };
      t.started += 1;
      if (row.status === 'COMPLETED') t.completed += 1;
      trendMap.set(mk, t);

      const dept =
        row.employee.employments?.department?.name ??
        row.employee.department?.name ??
        'Unassigned';

      const d = deptMap.get(dept) ?? { started: 0, completed: 0 };
      d.started += 1;
      if (row.status === 'COMPLETED') d.completed += 1;
      deptMap.set(dept, d);

      for (const task of row.taskInstances) {
        if (task.status === 'OVERDUE') {
          const label = task.taskTemplate?.name ?? 'Unknown task';
          blockerMap.set(label, (blockerMap.get(label) ?? 0) + 1);
        }
      }
    }

    return {
      from,
      to,
      totals: {
        started,
        completed,
        inProgress,
        completionRate: pct(completed, started),
        avgCompletionDays: average(completionDurations),
      },
      trend: Array.from(trendMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([period, v]) => ({
          period,
          started: v.started,
          completed: v.completed,
        })),
      byDepartment: Array.from(deptMap.entries()).map(([label, v]) => ({
        label,
        started: v.started,
        completed: v.completed,
        completionRate: pct(v.completed, v.started),
      })),
      blockers: Array.from(blockerMap.entries())
        .map(([label, overdueCount]) => ({
          label,
          overdueCount,
        }))
        .sort((a, b) => b.overdueCount - a.overdueCount),
      recent: rows.map((r) => {
        const totalTasks = r.taskInstances.length;
        const completedTasks = r.taskInstances.filter(
          (t) => t.status === 'COMPLETED',
        ).length;

        return {
          checklistInstanceId: r.id,
          employeeId: r.employeeId,
          employeeName: r.employee.name,
          department:
            r.employee.employments?.department?.name ??
            r.employee.department?.name ??
            null,
          startedAt: r.startedAt,
          completedAt: r.completedAt ?? null,
          status: r.status,
          completionPercentage: totalTasks
            ? Math.round((completedTasks / totalTasks) * 100)
            : 0,
        };
      }),
    };
  }

  async timeOffBalance(
    user: any,
    query: unknown,
  ): Promise<TimeOffBalanceReportResponse> {
    this.assertOrg(user);

    const parsed = TimeOffBalanceReportQuerySchema.parse(query);
    const from = parsed.from
      ? startOfDay(new Date(parsed.from))
      : currentYearStart();
    const to = parsed.to ? endOfDay(new Date(parsed.to)) : currentYearEnd();

    const year = from.getFullYear();

    const entitlements = await this.prisma.timeOffEntitlement.findMany({
      where: {
        year,
        user: {
          organizationId: user.organizationId,
          ...(parsed.employeeId ? { id: parsed.employeeId } : {}),
          ...(parsed.departmentId
            ? {
                OR: [
                  { departmentId: parsed.departmentId },
                  {
                    employments: { is: { departmentId: parsed.departmentId } },
                  },
                ],
              }
            : {}),
          ...(parsed.branchId
            ? { employments: { is: { branchId: parsed.branchId } } }
            : {}),
        },
      },
      include: {
        user: {
          include: {
            department: true,
            employments: {
              include: {
                department: true,
              },
            },
          },
        },
      },
    });

    const approvedRequests = await this.prisma.timeOffRequest.findMany({
      where: {
        user: {
          organizationId: user.organizationId,
          ...(parsed.employeeId ? { id: parsed.employeeId } : {}),
          ...(parsed.departmentId
            ? {
                OR: [
                  { departmentId: parsed.departmentId },
                  {
                    employments: { is: { departmentId: parsed.departmentId } },
                  },
                ],
              }
            : {}),
          ...(parsed.branchId
            ? { employments: { is: { branchId: parsed.branchId } } }
            : {}),
        },
        status: 'APPROVED',
        startDate: { lte: to },
        endDate: { gte: from },
      },
    });

    const usedDaysMap = new Map<string, number>();
    for (const r of approvedRequests) {
      const days = Math.max(
        1,
        diffDays(startOfDay(r.startDate), endOfDay(r.endDate)) + 1,
      );
      usedDaysMap.set(r.userId, (usedDaysMap.get(r.userId) ?? 0) + days);
    }

    const rows = entitlements.map((e) => {
      const usedDays = usedDaysMap.get(e.userId) ?? 0;
      const balanceDays = e.totalDays + e.carryOver;
      const remainingDays = balanceDays - usedDays;

      return {
        employeeId: e.userId,
        employeeName: e.user.name,
        department:
          e.user.employments?.department?.name ??
          e.user.department?.name ??
          null,
        policyName: 'Time Off',
        balanceDays,
        usedDays,
        remainingDays,
      };
    });

    const distributionMap = new Map<string, number>();
    for (const row of rows) {
      const label =
        row.remainingDays <= 5
          ? '0-5'
          : row.remainingDays <= 10
            ? '6-10'
            : row.remainingDays <= 20
              ? '11-20'
              : '20+';
      distributionMap.set(label, (distributionMap.get(label) ?? 0) + 1);
    }

    return {
      totals: {
        employees: rows.length,
        totalRemainingDays: rows.reduce((a, b) => a + b.remainingDays, 0),
        totalUsedDays: rows.reduce((a, b) => a + b.usedDays, 0),
      },
      distribution: Array.from(distributionMap.entries()).map(
        ([label, value]) => ({
          label,
          value,
        }),
      ),
      rows,
    };
  }

  async timeOffSchedule(
    user: any,
    query: unknown,
  ): Promise<TimeOffScheduleReportResponse> {
    this.assertOrg(user);

    const parsed = TimeOffScheduleReportQuerySchema.parse(query);
    const { from, to } = clampDateRange(
      parsed.from ? new Date(parsed.from) : undefined,
      parsed.to ? new Date(parsed.to) : undefined,
      1,
    );

    const requests = await this.prisma.timeOffRequest.findMany({
      where: {
        user: {
          organizationId: user.organizationId,
          ...(parsed.employeeId ? { id: parsed.employeeId } : {}),
          ...(parsed.departmentId
            ? {
                OR: [
                  { departmentId: parsed.departmentId },
                  {
                    employments: { is: { departmentId: parsed.departmentId } },
                  },
                ],
              }
            : {}),
          ...(parsed.branchId
            ? { employments: { is: { branchId: parsed.branchId } } }
            : {}),
        },
        ...(parsed.status ? { status: parsed.status } : {}),
        startDate: { lte: to },
        endDate: { gte: from },
      },
      include: {
        user: {
          include: {
            profile: true,
            department: true,
            employments: {
              include: {
                department: true,
              },
            },
          },
        },
      },
      orderBy: { startDate: 'asc' },
    });

    const events = requests.map((r) => ({
      requestId: r.id,
      employeeId: r.userId,
      employeeName: r.user.name,
      picture: r.user.profile?.profilePictureUrl ?? null,
      department:
        r.user.employments?.department?.name ?? r.user.department?.name ?? null,
      type: r.type,
      status: r.status,
      startDate: r.startDate,
      endDate: r.endDate,
      days: Math.max(
        1,
        diffDays(startOfDay(r.startDate), endOfDay(r.endDate)) + 1,
      ),
    }));

    const daySummaryMap = new Map<
      string,
      { approvedCount: number; pendingCount: number; rejectedCount: number }
    >();

    const cursor = new Date(from);
    while (cursor <= to) {
      daySummaryMap.set(cursor.toISOString().slice(0, 10), {
        approvedCount: 0,
        pendingCount: 0,
        rejectedCount: 0,
      });
      cursor.setDate(cursor.getDate() + 1);
    }

    for (const r of requests) {
      const day = startOfDay(r.startDate > from ? r.startDate : from);
      const last = endOfDay(r.endDate < to ? r.endDate : to);

      while (day <= last) {
        const key = day.toISOString().slice(0, 10);
        const entry = daySummaryMap.get(key);
        if (entry) {
          if (r.status === 'APPROVED') entry.approvedCount += 1;
          if (r.status === 'REQUESTED') entry.pendingCount += 1;
          if (r.status === 'REJECTED') entry.rejectedCount += 1;
        }
        day.setDate(day.getDate() + 1);
      }
    }

    return {
      from,
      to,
      daySummary: Array.from(daySummaryMap.entries()).map(([date, v]) => ({
        date: new Date(date),
        approvedCount: v.approvedCount,
        pendingCount: v.pendingCount,
        rejectedCount: v.rejectedCount,
      })),
      events,
    };
  }

  async turnover(user: any, query: unknown): Promise<TurnoverReportResponse> {
    this.assertOrg(user);

    const parsed = TurnoverReportQuerySchema.parse(query);

    const { from, to } = clampDateRange(
      parsed.from ? new Date(parsed.from) : undefined,
      parsed.to ? new Date(parsed.to) : undefined,
      6,
    );

    const exits = await this.prisma.employment.findMany({
      where: {
        user: {
          organizationId: user.organizationId,
        },
        exitDate: {
          gte: from,
          lte: to,
        },
      },
      include: {
        user: true,
        department: true,
      },
      orderBy: { exitDate: 'desc' },
    });

    const recent = exits.map((e) => ({
      employeeId: e.userId,
      employeeName: e.user.name,
      department: e.department?.name ?? null,
      jobTitle: e.jobTitle ?? null,
      employeeType: e.employeeType ?? null,
      joinDate: e.joinDate ?? null,
      exitDate: e.exitDate ?? null,
      reason: null,
    }));

    const trendMap = new Map<
      string,
      { exitCount: number; headcount: number }
    >();

    let d = new Date(from.getFullYear(), from.getMonth(), 1);
    const endMonth = new Date(to.getFullYear(), to.getMonth(), 1);

    while (d <= endMonth) {
      const period = monthKey(d);

      const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
      const monthEnd = new Date(
        d.getFullYear(),
        d.getMonth() + 1,
        0,
        23,
        59,
        59,
        999,
      );

      const exitCount = exits.filter((e) => {
        if (!e.exitDate) return false;
        return e.exitDate >= monthStart && e.exitDate <= monthEnd;
      }).length;

      const headcount = await this.prisma.employment.count({
        where: {
          user: { organizationId: user.organizationId },
          joinDate: { lte: monthEnd },
          OR: [{ exitDate: null }, { exitDate: { gt: monthEnd } }],
        },
      });

      trendMap.set(period, { exitCount, headcount });
      d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    }

    const trend = Array.from(trendMap.entries()).map(([period, v]) => ({
      period,
      turnoverRate: pct(v.exitCount, v.headcount),
      exitCount: v.exitCount,
      headcount: v.headcount,
    }));

    return {
      recent,
      trend,
      summary: {
        totalExits: recent.length,
        avgTurnoverRate: average(trend.map((t) => t.turnoverRate)) ?? 0,
      },
    };
  }
}
