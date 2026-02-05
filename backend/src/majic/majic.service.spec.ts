import { Test, TestingModule } from '@nestjs/testing';
import { MajicService } from './majic.service';

describe('MajicService', () => {
  let service: MajicService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MajicService],
    }).compile();

    service = module.get<MajicService>(MajicService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
