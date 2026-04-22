import { Test, TestingModule } from '@nestjs/testing';
import { TaskTemplateController } from './task-templates.controller';

describe('TaskTemplateController', () => {
  let controller: TaskTemplateController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TaskTemplateController],
    }).compile();

    controller = module.get<TaskTemplateController>(TaskTemplateController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
