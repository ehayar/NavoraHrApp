import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ChecklistSettingsService } from './checklist-settings.service';

import {
  ChecklistTemplateListQuerySchema,
  CreateChecklistTemplateSchema,
  UpdateChecklistTemplateSchema,
  CreateChecklistTemplateTaskSchema,
  UpdateChecklistTemplateTaskSchema,
  ReorderChecklistTemplateTasksSchema,
} from '@repo/contracts';

@Controller('checklist-templates')
@UseGuards(AuthGuard)
export class ChecklistSettingsController {
  constructor(private readonly service: ChecklistSettingsService) {}

  // Tabs list + filters + pagination
  @Get()
  listTemplates(
    @CurrentUser() user: any,
    @Query(new ZodValidationPipe(ChecklistTemplateListQuerySchema)) query: any,
  ) {
    return this.service.listTemplates(user, query);
  }

  // New template
  @Post()
  createTemplate(
    @CurrentUser() user: any,
    @Body(new ZodValidationPipe(CreateChecklistTemplateSchema)) dto: any,
  ) {
    return this.service.createTemplate(user, dto);
  }

  // Eye (view) + edit page load
  @Get(':id')
  getTemplateDetails(@CurrentUser() user: any, @Param('id') id: string) {
    return this.service.getTemplateDetails(user, id);
  }

  // Update template
  @Patch(':id')
  updateTemplate(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateChecklistTemplateSchema)) dto: any,
  ) {
    return this.service.updateTemplate(user, id, dto);
  }

  // Delete template (soft disable if used)
  @Delete(':id')
  deleteTemplate(@CurrentUser() user: any, @Param('id') id: string) {
    return this.service.deleteTemplate(user, id);
  }

  // Add task to template
  @Post(':id/tasks')
  addTask(
    @CurrentUser() user: any,
    @Param('id') templateId: string,
    @Body(new ZodValidationPipe(CreateChecklistTemplateTaskSchema)) dto: any,
  ) {
    return this.service.addTask(user, templateId, dto);
  }

  // Update task
  @Patch(':id/tasks/:templateTaskId')
  updateTask(
    @CurrentUser() user: any,
    @Param('id') templateId: string,
    @Param('templateTaskId') templateTaskId: string,
    @Body(new ZodValidationPipe(UpdateChecklistTemplateTaskSchema)) dto: any,
  ) {
    return this.service.updateTask(user, templateId, templateTaskId, dto);
  }

  // Delete task
  @Delete(':id/tasks/:templateTaskId')
  deleteTask(
    @CurrentUser() user: any,
    @Param('id') templateId: string,
    @Param('templateTaskId') templateTaskId: string,
  ) {
    return this.service.deleteTask(user, templateId, templateTaskId);
  }

  // Reorder tasks (drag/drop)
  @Patch(':id/tasks/reorder')
  reorderTasks(
    @CurrentUser() user: any,
    @Param('id') templateId: string,
    @Body(new ZodValidationPipe(ReorderChecklistTemplateTasksSchema)) dto: any,
  ) {
    return this.service.reorderTasks(user, templateId, dto);
  }
}
