import { Module } from '@nestjs/common';
import { LifecycleController } from './lifecycle.controller';
import { LifecycleService } from './lifecycle.service';
import { PrismaService } from '../database/prisma.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AuthModule } from '../auth/auth.module'; // ✅ import this
import { OverdueScheduler } from './overdue.scheduler';
@Module({
  imports: [AuthModule], // ✅ this makes SessionService available for AuthGuard
  controllers: [LifecycleController],
  providers: [
    LifecycleService,
    PrismaService,
    ActivityLogService,
    OverdueScheduler,
  ],
})
export class LifecycleModule {}
