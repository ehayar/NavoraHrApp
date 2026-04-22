import { PrismaService } from '../database/prisma.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { LifecycleService } from './lifecycle.service';
import { Test, TestingModule } from '@nestjs/testing';
describe('LifecycleService', () => {
  let service: LifecycleService;
  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LifecycleService,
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

    service = module.get<LifecycleService>(LifecycleService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
