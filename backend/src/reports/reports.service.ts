import { Injectable, Logger } from '@nestjs/common';
import { GeminiService } from 'src/gemini/gemini.service';
import { PdfService } from 'src/gemini/pdf.service';


/**
 * Service orchestrateur pour la génération de rapports de décarbonation.
 * 
 * Workflow:
 * 1. Appel GeminiService pour l'analyse IA
 * 2. Appel PdfService pour générer le PDF
 * 3. Retour du buffer PDF au controller
 */
@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(
    private readonly geminiService: GeminiService,
    private readonly pdfService: PdfService,
  ) {}

  /**
   * Génère un rapport complet de décarbonation.
   * 
   * @param parcelData - Données de la parcelle
   * @param ownerData - Données du propriétaire (avec SIREN enrichi)
   * @returns Buffer du PDF généré
   */
  async generateReport(parcelData: any, ownerData: any): Promise<Buffer> {
    this.logger.log(`Generating report for parcel: ${parcelData.idu}`);

    // Étape 1 : Analyse IA avec Gemini
    const analysis = await this.geminiService.generateDecarbonationAnalysis(
      parcelData,
      ownerData,
    );

    // Étape 2 : Génération du PDF
    const pdfBuffer = await this.pdfService.generateDecarbonationReport(
      parcelData,
      ownerData,
      analysis,
    );

    this.logger.log('Report generated successfully');
    return pdfBuffer;
  }
}