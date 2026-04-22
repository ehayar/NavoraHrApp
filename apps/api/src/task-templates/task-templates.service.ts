import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import type {
  CreateTaskTemplateRequest,
  UpdateTaskTemplateRequest,
} from '@repo/contracts';

@Injectable()
export class TaskTemplateService {
  constructor(private readonly prisma: PrismaService) {}

  async create(user: any, dto: CreateTaskTemplateRequest) {
    if (!user.organizationId) {
      throw new ForbiddenException('User not linked to organization');
    }

    const task = await this.prisma.taskTemplate.create({
      data: {
        name: dto.name,
        description: dto.description ?? null,
        type: dto.type,
        mandatory: dto.mandatory,
        isActive: dto.isActive,
        assignedRoles: {
          create: dto.assignedRoles.map((role) => ({
            role,
          })),
        },
      },
      include: {
        assignedRoles: true,
      },
    });

    return { data: task };
  }

  async findAll() {
    const tasks = await this.prisma.taskTemplate.findMany({
      include: { assignedRoles: true },
      orderBy: { createdAt: 'desc' },
    });

    return { data: tasks };
  }

  async findOne(id: string) {
    const task = await this.prisma.taskTemplate.findUnique({
      where: { id },
      include: { assignedRoles: true },
    });

    if (!task) throw new NotFoundException('TaskTemplate not found');

    return { data: task };
  }

  async update(user: any, id: string, dto: UpdateTaskTemplateRequest) {
    const existing = await this.prisma.taskTemplate.findUnique({
      where: { id },
    });

    if (!existing) throw new NotFoundException('TaskTemplate not found');

    const updated = await this.prisma.taskTemplate.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        type: dto.type,
        mandatory: dto.mandatory,
        isActive: dto.isActive,
        ...(dto.assignedRoles && {
          assignedRoles: {
            deleteMany: {},
            create: dto.assignedRoles.map((role) => ({ role })),
          },
        }),
      },
      include: { assignedRoles: true },
    });

    return { data: updated };
  }

  async delete(id: string) {
    await this.prisma.taskTemplate.delete({
      where: { id },
    });

    return { ok: true };
  }
}
