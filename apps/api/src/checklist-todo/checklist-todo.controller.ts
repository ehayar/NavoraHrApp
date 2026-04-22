import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import { ChecklistTodoService } from './checklist-todo.service';
import {
  GetChecklistTodosQuerySchema,
  UpdateChecklistTodoStatusSchema,
} from '@repo/contracts';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { CurrentUser } from '../auth/decorators';
import { AuthGuard } from '../auth/guards/auth.guard';

@Controller('checklist-todos')
@UseGuards(AuthGuard)
export class ChecklistTodoController {
  constructor(private readonly checklistTodoService: ChecklistTodoService) {}

  /**
   * GET /checklist-todos
   * With search + filters + pagination
   */
  @Get()
  async findAll(
    @CurrentUser() user: any,
    @Query(new ZodValidationPipe(GetChecklistTodosQuerySchema))
    query: any,
  ) {
    return this.checklistTodoService.findAllForUser(user, query);
  }

  /**
   * PATCH /checklist-todos/:id/status
   * Toggle checkbox
   */
  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateChecklistTodoStatusSchema))
    dto: any,
  ) {
    return this.checklistTodoService.updateStatusForUser(user, id, dto);
  }

  @Get(':id')
  async getTaskDetails(@CurrentUser() user: any, @Param('id') id: string) {
    return this.checklistTodoService.findTaskDetailsForUser(user, id);
  }
}
