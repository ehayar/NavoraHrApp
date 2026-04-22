import { Test, TestingModule } from '@nestjs/testing';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

describe('ReportsController', () => {
  let controller: ReportsController;

  const reportsServiceMock = {
    headcountPointInTime: jest.fn(),
    onboardingReport: jest.fn(),
    offboardingReport: jest.fn(),
    timeOffBalanceReport: jest.fn(),
    timeOffScheduleReport: jest.fn(),
    employeeDataReport: jest.fn(),
    turnoverReport: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReportsController],
      providers: [
        {
          provide: ReportsService,
          useValue: reportsServiceMock,
        },
      ],
    }).compile();

    controller = module.get<ReportsController>(ReportsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
