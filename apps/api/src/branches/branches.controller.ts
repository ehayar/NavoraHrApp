import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { BranchListQuerySchema, type BranchListQuery } from '@repo/contracts';
import { BranchesService } from './branches.service';

@Controller('branches')
@UseGuards(AuthGuard)
export class BranchesController {
  constructor(private readonly service: BranchesService) {}

  @Get()
  list(
    @CurrentUser() user: any,
    @Query(new ZodValidationPipe(BranchListQuerySchema)) query: BranchListQuery,
  ) {
    return this.service.list(user, query);
  }
}
