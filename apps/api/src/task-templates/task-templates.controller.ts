import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { TaskTemplateService } from './task-templates.service';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

import {
  CreateTaskTemplateSchema,
  UpdateTaskTemplateSchema,
} from '@repo/contracts';

@Controller('task-templates')
@UseGuards(AuthGuard)
export class TaskTemplateController {
  constructor(private readonly service: TaskTemplateService) {}

  @Post()
  create(
    @CurrentUser() user: any,
    @Body(new ZodValidationPipe(CreateTaskTemplateSchema)) dto: any,
  ) {
    return this.service.create(user, dto);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(UpdateTaskTemplateSchema)) dto: any,
  ) {
    return this.service.update(user, id, dto);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.service.delete(id);
  }
}
