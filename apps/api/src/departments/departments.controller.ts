import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  DepartmentListQuerySchema,
  type DepartmentListQuery,
} from '@repo/contracts';
import { DepartmentsService } from './departments.service';

@Controller('departments')
@UseGuards(AuthGuard)
export class DepartmentsController {
  constructor(private readonly service: DepartmentsService) {}

  @Get()
  list(
    @CurrentUser() user: any,
    @Query(new ZodValidationPipe(DepartmentListQuerySchema))
    query: DepartmentListQuery,
  ) {
    return this.service.list(user, query);
  }
}
