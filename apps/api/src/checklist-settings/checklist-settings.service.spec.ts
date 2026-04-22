import { PrismaService } from '../database/prisma.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { ChecklistSettingsService } from './checklist-settings.service';
import { Test, TestingModule } from '@nestjs/testing';
describe('ChecklistSettingsService', () => {
  let service: ChecklistSettingsService;
  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChecklistSettingsService,
        {
          provide: PrismaService,
          useValue: {},
        },
        {
          provide: ActivityLogService,
          useValue: {},
        },
      ],
    }).compile();

    service = module.get<ChecklistSettingsService>(ChecklistSettingsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
