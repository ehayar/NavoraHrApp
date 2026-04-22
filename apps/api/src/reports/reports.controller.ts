import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { CurrentUser } from '../auth/decorators';
import { AuthGuard } from '../auth/guards/auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  EmployeeDataReportQuerySchema,
  HeadcountPointInTimeQuerySchema,
  OffboardingReportQuerySchema,
  OnboardingReportQuerySchema,
  TimeOffBalanceReportQuerySchema,
  TimeOffScheduleReportQuerySchema,
  TurnoverReportQuerySchema,
} from '@repo/contracts';

@Controller('reports')
@UseGuards(AuthGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('employeedatareport')
  employeeData(
    @CurrentUser() user: any,
    @Query(new ZodValidationPipe(EmployeeDataReportQuerySchema)) query: any,
  ) {
    return this.reportsService.employeeData(user, query);
  }

  @Get('headcount')
  headcount(
    @CurrentUser() user: any,
    @Query(new ZodValidationPipe(HeadcountPointInTimeQuerySchema)) query: any,
  ) {
    return this.reportsService.headcount(user, query);
  }

  @Get('onboarding')
  onboarding(
    @CurrentUser() user: any,
    @Query(new ZodValidationPipe(OnboardingReportQuerySchema)) query: any,
  ) {
    return this.reportsService.onboarding(user, query);
  }

  @Get('offboarding')
  offboarding(
    @CurrentUser() user: any,
    @Query(new ZodValidationPipe(OffboardingReportQuerySchema)) query: any,
  ) {
    return this.reportsService.offboarding(user, query);
  }

  @Get('timeoffbalance')
  timeOffBalance(
    @CurrentUser() user: any,
    @Query(new ZodValidationPipe(TimeOffBalanceReportQuerySchema)) query: any,
  ) {
    return this.reportsService.timeOffBalance(user, query);
  }

  @Get('timeoffschedule')
  timeOffSchedule(
    @CurrentUser() user: any,
    @Query(new ZodValidationPipe(TimeOffScheduleReportQuerySchema)) query: any,
  ) {
    return this.reportsService.timeOffSchedule(user, query);
  }

  @Get('turnover')
  turnover(
    @CurrentUser() user: any,
    @Query(new ZodValidationPipe(TurnoverReportQuerySchema)) query: any,
  ) {
    return this.reportsService.turnover(user, query);
  }
}
