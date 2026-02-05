import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { GeminiService } from 'src/gemini/gemini.service';
import { PdfService } from 'src/gemini/pdf.service';


/**
 * Module Reports pour la génération de rapports de décarbonation.
 * 
 * Composants:
 * - ReportsController: endpoint POST /reports/generate
 * - ReportsService: orchestration du workflow
 * - GeminiService: analyse IA avec l'API Google Gemini
 * - PdfService: génération de PDFs avec PDFKit
 * 
 * Configuration requise:
 * - GEMINI_API_KEY dans .env
 */
@Module({
  controllers: [ReportsController],
  providers: [ReportsService, GeminiService, PdfService],
  exports: [ReportsService],
})
export class ReportsModule {}