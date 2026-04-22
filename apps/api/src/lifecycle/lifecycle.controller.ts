import {
  Controller,
  Get,
  Param,
  Query,
  Patch,
  Body,
  Delete,
  UseGuards,
  Post,
} from '@nestjs/common';
import { LifecycleService } from './lifecycle.service';
import { CurrentUser } from '../auth/decorators';
import { AuthGuard } from '../auth/guards/auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

import {
  GetLifecycleQuerySchema,
  UpdateLifecycleSchema,
  UpdateLifecycleTaskSchema,
  StartLifecycleSchema,
  AddLifecycleTaskSchema,
} from '@repo/contracts';

@Controller('lifecycle')
@UseGuards(AuthGuard)
export class LifecycleController {
  constructor(private readonly service: LifecycleService) {}

  @Get('notifications')
  getMyNotifications(@CurrentUser() user: any) {
    return this.service.getMyNotifications(user);
  }

  @Get('notifications/unread-count')
  getUnreadNotificationsCount(@CurrentUser() user: any) {
    return this.service.getUnreadNotificationsCount(user);
  }

  @Patch('notifications/read-all')
  markAllNotificationsAsRead(@CurrentUser() user: any) {
    return this.service.markAllNotificationsAsRead(user);
  }

  @Patch('notifications/:notificationId/read')
  markNotificationAsRead(
    @CurrentUser() user: any,
    @Param('notificationId') notificationId: string,
  ) {
    return this.service.markNotificationAsRead(user, notificationId);
  }

  @Get()
  findAll(
    @CurrentUser() user: any,
    @Query(new ZodValidationPipe(GetLifecycleQuerySchema)) query: any,
  ) {
    return this.service.findAll(user, query);
  }

  @Get(':id')
  findDetails(@CurrentUser() user: any, @Param('id') id: string) {
    return this.service.findDetails(user, id);
  }

  @Get(':id/tasks/:taskId')
  getTaskDetails(
    @CurrentUser() user: any,
    @Param('id') lifecycleId: string,
    @Param('taskId') taskId: string,
  ) {
    return this.service.getTaskDetails(user, lifecycleId, taskId);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateLifecycleSchema)) dto: any,
  ) {
    return this.service.updateLifecycle(user, id, dto);
  }

  @Patch(':id/tasks/:taskId')
  updateTask(
    @CurrentUser() user: any,
    @Param('id') lifecycleId: string,
    @Param('taskId') taskId: string,
    @Body(new ZodValidationPipe(UpdateLifecycleTaskSchema)) dto: any,
  ) {
    return this.service.updateTask(user, lifecycleId, taskId, dto);
  }

  @Delete(':id/tasks/:taskId')
  deleteTask(
    @CurrentUser() user: any,
    @Param('id') lifecycleId: string,
    @Param('taskId') taskId: string,
  ) {
    return this.service.deleteTask(user, lifecycleId, taskId);
  }

  @Post(':id/tasks')
  addTask(
    @CurrentUser() user: any,
    @Param('id') lifecycleId: string,
    @Body(new ZodValidationPipe(AddLifecycleTaskSchema)) dto: any,
  ) {
    return this.service.addTask(user, lifecycleId, dto);
  }

  @Post('start')
  start(
    @CurrentUser() user: any,
    @Body(new ZodValidationPipe(StartLifecycleSchema)) dto: any,
  ) {
    return this.service.startLifecycle(user, dto);
  }

  @Post(':id/finalize')
  finalize(@CurrentUser() user: any, @Param('id') id: string) {
    return this.service.finalizeLifecycle(user, id);
  }
}
