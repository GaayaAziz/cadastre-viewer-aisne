import { Module } from '@nestjs/common';
import { ParcellesController } from './parcelles.controller';
import { ParcellesService } from './parcelles.service';
import { DatabaseModule } from '../database/database.module';
import { ParcellesRepository } from './parcelles.repository';

@Module({
  imports: [DatabaseModule],
  controllers: [ParcellesController],
  providers: [ParcellesService, ParcellesRepository]
})
export class ParcellesModule {}