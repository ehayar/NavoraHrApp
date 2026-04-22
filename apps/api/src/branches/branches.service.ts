import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import type { BranchListQuery, BranchListResponse } from '@repo/contracts';

@Injectable()
export class BranchesService {
  constructor(private readonly prisma: PrismaService) {}

  private isSuperAdmin(user: any): boolean {
    const roles = Array.isArray(user?.roles) ? user.roles : [];
    return roles.some((r: any) => (r?.role ?? r) === 'SUPER_ADMIN');
  }

  async list(user: any, query: BranchListQuery): Promise<BranchListResponse> {
    const { search, page = 1, limit = 20 } = query;

    const where: any = {
      ...(this.isSuperAdmin(user)
        ? {}
        : { organizationId: user.organizationId }),
      deletedAt: null,
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    };

    const skip = (page - 1) * limit;

    const [total, rows] = await Promise.all([
      this.prisma.branch.count({ where }),
      this.prisma.branch.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          organizationId: true,
          country: true,
          city: true,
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
