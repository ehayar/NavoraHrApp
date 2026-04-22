import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import type {
  DepartmentListQuery,
  DepartmentListResponse,
} from '@repo/contracts';

@Injectable()
export class DepartmentsService {
  constructor(private readonly prisma: PrismaService) {}

  private isSuperAdmin(user: any): boolean {
    const roles = Array.isArray(user?.roles) ? user.roles : [];
    return roles.some((r: any) => (r?.role ?? r) === 'SUPER_ADMIN');
  }

  async list(
    user: any,
    query: DepartmentListQuery,
  ): Promise<DepartmentListResponse> {
    const { branchId, search, page = 1, limit = 50 } = query;

    const where: any = {
      ...(this.isSuperAdmin(user)
        ? {}
        : { organizationId: user.organizationId }),
      deletedAt: null,
      ...(branchId ? { branchId } : {}),
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    };

    const skip = (page - 1) * limit;

    const [total, rows] = await Promise.all([
      this.prisma.department.count({ where }),
      this.prisma.department.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          branchId: true,
          organizationId: true,
        },
      }),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    return {
      data: rows,
      total,
      page,
      totalPages,
    };
  }
}
