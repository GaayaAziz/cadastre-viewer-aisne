import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ParcellesModule } from './parcelles/parcelles.module';
import { ConfigModule } from '@nestjs/config';
import { MajicModule } from './majic/majic.module';
import { DatabaseModule } from './database/database.module';
import { ReportsModule } from './reports/reports.module';


@Module({
  imports: [ParcellesModule,
    DatabaseModule,
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    MajicModule,
    ReportsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
