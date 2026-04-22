import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../database/prisma.service';
import {
  deriveChecklistStatus,
  deriveTaskStatus,
} from '../shared/helpers/lifecycle-status.helper';

@Injectable()
export class OverdueScheduler {
  private readonly logger = new Logger(OverdueScheduler.name);

  constructor(private readonly prisma: PrismaService) {}

  // every 5 minutes
  @Cron('*/5 * * * *')
  async syncOverdueStatuses() {
    this.logger.debug('Running overdue sync job');

    const checklists = await this.prisma.checklistInstance.findMany({
      where: {
        status: { in: ['IN_PROGRESS', 'OVERDUE'] },
      },
      select: { id: true },
    });

    for (const checklist of checklists) {
      const tasks = await this.prisma.taskInstance.findMany({
        where: { checklistInstanceId: checklist.id },
        select: {
          id: true,
          status: true,
          dueDate: true,
          completedAt: true,
        },
      });

      // 1) sync task statuses
      for (const task of tasks) {
        const nextTaskStatus = deriveTaskStatus({
          status: task.status,
          dueDate: task.dueDate,
        });

        if (nextTaskStatus !== task.status) {
          await this.prisma.taskInstance.update({
            where: { id: task.id },
            data: {
              status: nextTaskStatus,
              completedAt:
                nextTaskStatus === 'COMPLETED'
                  ? (task.completedAt ?? new Date())
                  : null,
            },
          });
        }
      }

      // 2) reload tasks after updates
      const refreshedTasks = await this.prisma.taskInstance.findMany({
        where: { checklistInstanceId: checklist.id },
        select: {
          status: true,
          dueDate: true,
        },
      });

      // 3) sync checklist status
      const nextChecklistStatus = deriveChecklistStatus(refreshedTasks);

      await this.prisma.checklistInstance.update({
        where: { id: checklist.id },
        data: {
          status: nextChecklistStatus,
          completedAt: nextChecklistStatus === 'COMPLETED' ? new Date() : null,
        },
      });
    }
  }
}
