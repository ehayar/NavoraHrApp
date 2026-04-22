import { Test, TestingModule } from '@nestjs/testing';
import { LifecycleController } from './lifecycle.controller';
import { LifecycleService } from './lifecycle.service';

describe('LifecycleController', () => {
  let controller: LifecycleController;
  let service: LifecycleService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LifecycleController],
      providers: [
        {
          provide: LifecycleService,
          useValue: {
            findAll: jest.fn(),
            findDetails: jest.fn(),
            getTaskDetails: jest.fn(),
            updateLifecycle: jest.fn(),
            updateTask: jest.fn(),
            deleteTask: jest.fn(),
            startLifecycle: jest.fn(),
            finalizeLifecycle: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<LifecycleController>(LifecycleController);
    service = module.get<LifecycleService>(LifecycleService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should call service.findAll when controller.findAll is invoked', async () => {
    (service.findAll as jest.Mock).mockResolvedValue({ data: [] });

    const result = await controller.findAll(
      { id: 'user1' },
      { page: 1, limit: 10 },
    );
    expect(service.findAll).toHaveBeenCalledWith(
      { id: 'user1' },
      { page: 1, limit: 10 },
    );
    expect(result).toEqual({ data: [] });
  });

  it('should call service.findDetails when controller.findDetails is invoked', async () => {
    (service.findDetails as jest.Mock).mockResolvedValue({ id: 'lifecycle1' });

    const result = await controller.findDetails({ id: 'user1' }, 'lifecycle1');
    expect(service.findDetails).toHaveBeenCalledWith(
      { id: 'user1' },
      'lifecycle1',
    );
    expect(result).toEqual({ id: 'lifecycle1' });
  });

  it('should call service.startLifecycle when controller.start is invoked', async () => {
    (service.startLifecycle as jest.Mock).mockResolvedValue({ id: 'started' });

    const result = await controller.start({ id: 'user1' }, { some: 'dto' });
    expect(service.startLifecycle).toHaveBeenCalledWith(
      { id: 'user1' },
      { some: 'dto' },
    );
    expect(result).toEqual({ id: 'started' });
  });
});
