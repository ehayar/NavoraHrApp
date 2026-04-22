import { Module } from '@nestjs/common';
import { ChecklistTodoController } from './checklist-todo.controller';
import { ChecklistTodoService } from './checklist-todo.service';
import { PrismaService } from '../database/prisma.service'; // adjust path if needed
import { AuthGuard } from '../auth/guards/auth.guard';
import { AuthModule } from 'src/auth/auth.module';
import { ActivityLogModule } from 'src/activity-log/activity-log.module';

@Module({
  imports: [AuthModule, ActivityLogModule],
  controllers: [ChecklistTodoController],
  providers: [ChecklistTodoService, PrismaService, AuthGuard],
})
export class ChecklistTodoModule {}
