import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { MailModule } from './mail/mail.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { DatabaseModule } from './database/database.module';
import { MenuModule } from './menu/menu.module';
import { ChecklistTodoModule } from './checklist-todo/checklist-todo.module';
import { ActivityLogModule } from './activity-log/activity-log.module';
import { LifecycleModule } from './lifecycle/lifecycle.module';
import { ChecklistSettingsModule } from './checklist-settings/checklist-settings.module';
import { EmployeeModule } from './employee/employee.module';
import { TaskTemplateModule } from './task-templates/task-templates.module';
import { TaskTemplateController } from './task-templates/task-templates.controller';
import { TaskTemplateService } from './task-templates/task-templates.service';
import { BranchesModule } from './branches/branches.module';
import { DepartmentsModule } from './departments/departments.module';
import { ReportsModule } from './reports/reports.module';
import { ScheduleModule } from '@nestjs/schedule';
@Module({
  imports: [
    ConfigModule.forRoot(),
    ScheduleModule.forRoot(),
    BullModule.forRoot({
      connection: {
        url: process.env.REDIS_URL,
      },
    }),
    DatabaseModule,
    AuthModule,
    MailModule,
    OrganizationsModule,
    MenuModule,
    ChecklistTodoModule,
    ActivityLogModule,
    LifecycleModule,
    ChecklistSettingsModule,
    EmployeeModule,
    TaskTemplateModule,
    BranchesModule,
    DepartmentsModule,
    ReportsModule,
  ],
  controllers: [AppController, TaskTemplateController],
  providers: [AppService, TaskTemplateService],
})
export class AppModule {}
