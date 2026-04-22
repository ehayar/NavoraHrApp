import { Test, TestingModule } from '@nestjs/testing';
import { ChecklistSettingsController } from './checklist-settings.controller';
import { ChecklistSettingsService } from './checklist-settings.service';

describe('ChecklistSettingsController', () => {
  let controller: ChecklistSettingsController;
  let service: ChecklistSettingsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChecklistSettingsController],
      providers: [
        {
          provide: ChecklistSettingsService,
          useValue: {
            // mock methods you expect the controller to call
            listTemplates: jest.fn(),
            createTemplate: jest.fn(),
            getTemplateDetails: jest.fn(),
            updateTemplate: jest.fn(),
            deleteTemplate: jest.fn(),
            addTask: jest.fn(),
            updateTask: jest.fn(),
            deleteTask: jest.fn(),
            reorderTasks: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<ChecklistSettingsController>(
      ChecklistSettingsController,
    );
    service = module.get<ChecklistSettingsService>(ChecklistSettingsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // Example test: adjust to your actual controller methods
  it('should call service.listTemplates when listing templates', async () => {
    (service.listTemplates as jest.Mock).mockResolvedValue([
      { id: '1', name: 'Test Template' },
    ]);

    const result = await controller.listTemplates(
      { roles: ['SUPER_ADMIN'] },
      {},
    );
    expect(service.listTemplates).toHaveBeenCalled();
    expect(result).toEqual([{ id: '1', name: 'Test Template' }]);
  });
});
