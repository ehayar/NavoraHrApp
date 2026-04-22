import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class ActivityLogService {
  constructor(private readonly prisma: PrismaService) {}

  async log(
    user: { id: string; organizationId: string },
    payload: {
      entityType: string;
      entityId: string;
      action: string;
      data?: any;
    },
  ) {
    return this.prisma.activityLog.create({
      data: {
        organizationId: user.organizationId,
        actorUserId: user.id,
        entityType: payload.entityType,
        entityId: payload.entityId,
        action: payload.action,
        data: payload.data,
      },
    });
  }
}
