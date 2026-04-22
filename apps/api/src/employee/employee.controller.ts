import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  CreateEmployeeSchema,
  ListEmployeesQuerySchema,
} from '@repo/contracts';
import { EmployeeService } from './employee.service';

@Controller('employee')
@UseGuards(AuthGuard)
export class EmployeeController {
  constructor(private readonly service: EmployeeService) {}

  @Get()
  list(
    @CurrentUser() user: any,
    @Query(new ZodValidationPipe(ListEmployeesQuerySchema)) query: any,
  ) {
    return this.service.listEmployees(user, query);
  }

  @Post()
  create(
    @CurrentUser() user: any,
    @Body(new ZodValidationPipe(CreateEmployeeSchema)) dto: any,
  ) {
    return this.service.createEmployee(user, dto);
  }

  @Patch(':id/activate')
  activate(@CurrentUser() user: any, @Param('id') employeeId: string) {
    return this.service.activateEmployee(user, employeeId);
  }

  @Patch(':id/offboard')
  offboard(@CurrentUser() user: any, @Param('id') employeeId: string) {
    return this.service.offboardEmployee(user, employeeId);
  }
}
