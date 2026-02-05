import { Test, TestingModule } from '@nestjs/testing';
import { MajicController } from './majic.controller';

describe('MajicController', () => {
  let controller: MajicController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MajicController],
    }).compile();

    controller = module.get<MajicController>(MajicController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
