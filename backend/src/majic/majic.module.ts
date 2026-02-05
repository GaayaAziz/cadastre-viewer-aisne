import { Module } from '@nestjs/common';
import { MajicController } from './majic.controller';
import { MajicService } from './majic.service';
import { SirenService } from './siren.service';

@Module({
  controllers: [MajicController],
  providers: [MajicService, SirenService]
})
export class MajicModule {}
