import { Module } from '@nestjs/common';
import { ChecklistSettingsController } from './checklist-settings.controller';
import { ChecklistSettingsService } from './checklist-settings.service';
import { PrismaService } from '../database/prisma.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AuthModule } from 'src/auth/auth.module';

@Module({
  imports: [AuthModule], // ✅ this makes SessionService available for AuthGuard
  controllers: [ChecklistSettingsController],
  providers: [ChecklistSettingsService, PrismaService, ActivityLogService],
})
export class ChecklistSettingsModule {}
