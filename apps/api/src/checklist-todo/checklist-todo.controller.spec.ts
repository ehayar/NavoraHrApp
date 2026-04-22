import { Test, TestingModule } from '@nestjs/testing';
import { ChecklistTodoController } from './checklist-todo.controller';
import { ChecklistTodoService } from './checklist-todo.service';

describe('ChecklistTodoController', () => {
  let controller: ChecklistTodoController;
  let service: ChecklistTodoService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChecklistTodoController],
      providers: [
        {
          provide: ChecklistTodoService,
          useValue: {
            findAllForUser: jest.fn(),
            updateStatusForUser: jest.fn(),
            findTaskDetailsForUser: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<ChecklistTodoController>(ChecklistTodoController);
    service = module.get<ChecklistTodoService>(ChecklistTodoService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should call service.findAllForUser when controller.findAll is invoked', async () => {
    (service.findAllForUser as jest.Mock).mockResolvedValue({ data: [] });

    const result = await controller.findAll(
      { id: 'user1' },
      { page: 1, limit: 10 },
    );
    expect(service.findAllForUser).toHaveBeenCalledWith(
      { id: 'user1' },
      { page: 1, limit: 10 },
    );
    expect(result).toEqual({ data: [] });
  });

  it('should call service.updateStatusForUser when controller.updateStatus is invoked', async () => {
    (service.updateStatusForUser as jest.Mock).mockResolvedValue({
      id: 'task1',
      status: 'COMPLETED',
    });

    const result = await controller.updateStatus({ id: 'user1' }, 'task1', {
      status: 'COMPLETED',
    });
    expect(service.updateStatusForUser).toHaveBeenCalledWith(
      { id: 'user1' },
      'task1',
      { status: 'COMPLETED' },
    );
    expect(result).toEqual({ id: 'task1', status: 'COMPLETED' });
  });

  it('should call service.findTaskDetailsForUser when controller.getTaskDetails is invoked', async () => {
    (service.findTaskDetailsForUser as jest.Mock).mockResolvedValue({
      id: 'task1',
      title: 'Test Task',
    });

    const result = await controller.getTaskDetails({ id: 'user1' }, 'task1');
    expect(service.findTaskDetailsForUser).toHaveBeenCalledWith(
      { id: 'user1' },
      'task1',
    );
    expect(result).toEqual({ id: 'task1', title: 'Test Task' });
  });
});
