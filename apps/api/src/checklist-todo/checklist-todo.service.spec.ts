import { PrismaService } from '../database/prisma.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { ChecklistTodoService } from './checklist-todo.service';
import { Test, TestingModule } from '@nestjs/testing';
describe('ChecklistTodoService', () => {
  let service: ChecklistTodoService;
  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChecklistTodoService,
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

    service = module.get<ChecklistTodoService>(ChecklistTodoService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
