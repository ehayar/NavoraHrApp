import { Module } from '@nestjs/common';
import { TaskTemplateController } from './task-templates.controller';
import { TaskTemplateService } from './task-templates.service';
import { PrismaService } from '../database/prisma.service';
import { AuthModule } from 'src/auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [TaskTemplateController],
  providers: [TaskTemplateService, PrismaService],
  exports: [TaskTemplateService],
})
export class TaskTemplateModule {}
