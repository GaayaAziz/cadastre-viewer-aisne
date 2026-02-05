import { Injectable, Logger } from '@nestjs/common';
import * as PDFDocument from 'pdfkit';
import * as fs from 'fs';
import * as path from 'path';
import { DecarbonationAnalysis } from './gemini.service';

/**
 * PDF generator for decarbonation reports.
 *
 * Implementation notes:
 * - Uses PDFKit with `bufferPages: true` so we can add header/footer after content is laid out.
 * - Header/footer are drawn using absolute coordinates (no-flow) to avoid blank pages caused by cursor state.
 */
@Injectable()
export class PdfService {
  private readonly logger = new Logger(PdfService.name);

  /** ADAPT AI color palette */
  private readonly colors = {
    primary: '#1abc9c',
    primaryDark: '#16a085',
    dark: '#2c3e50',
    gray: '#7f8c8d',
    lightGray: '#ecf0f1',
    success: '#27ae60',
    warning: '#f39c12',
    text: '#333333',
  } as const;

  /** Absolute path to the logo asset. */
  private readonly logoPath = path.join(process.cwd(), 'assets', 'adapt-logo.png');

  async generateDecarbonationReport(
    parcelData: any,
    ownerData: any,
    analysis: DecarbonationAnalysis,
  ): Promise<Buffer> {
    this.logger.log('Generating PDF report');

    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          margin: 50,
          size: 'A4',
          bufferPages: true, // required for post-processing header/footer on all pages
        });

        const chunks: Buffer[] = [];

        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        // Content flow (single pass). Header/footer are applied later to every page.
        this.addHeader(doc, true);
        this.addMainTitle(doc);

        this.addSection(doc, 'INFORMATIONS PARCELLE', this.colors.primary);
        this.addKeyValue(doc, 'IDU', parcelData?.idu || 'N/A');
        this.addKeyValue(doc, 'Commune', parcelData?.nom_com || 'N/A');
        this.addKeyValue(doc, 'Section', parcelData?.section || 'N/A');
        this.addKeyValue(
          doc,
          'Surface',
          `${(parcelData?.contenance || 0).toLocaleString('fr-FR')} m²`,
        );
        doc.moveDown(1);

        if (ownerData?.sirenData) {
          this.addSection(doc, 'PROPRIETAIRE', this.colors.primary);
          this.addKeyValue(doc, 'Denomination', ownerData.sirenData.denomination);
          this.addKeyValue(doc, 'SIREN', ownerData.siren);
          this.addKeyValue(
            doc,
            'Activite',
            ownerData.sirenData.libelleActivitePrincipale ||
              ownerData.sirenData.activitePrincipaleUniteLegale ||
              'N/A',
          );
          this.addKeyValue(
            doc,
            'Effectifs',
            ownerData.sirenData.trancheEffectifsUniteLegale || 'N/A',
          );
          doc.moveDown(1);
        }

        this.addSection(doc, 'EMPREINTE CARBONE ACTUELLE', this.colors.warning);
        doc
          .fontSize(11)
          .fillColor(this.colors.text)
          .font('Helvetica')
          .text(analysis.empreinte_carbone_estimee, { align: 'left' });
        doc.moveDown(1.5);

        this.addSection(doc, 'RECOMMANDATIONS PRIORITAIRES', this.colors.success);
        analysis.recommandations_prioritaires.forEach((reco, idx) => {
          doc
            .fontSize(10)
            .fillColor(this.colors.dark)
            .font('Helvetica-Bold')
            .text(`${idx + 1}. `, { continued: true })
            .font('Helvetica')
            .fillColor(this.colors.text)
            .text(reco);
          doc.moveDown(0.4);
        });
        doc.moveDown(1);

        this.addSection(doc, 'IMPACT ECONOMIQUE', this.colors.success);
        this.addHighlight(doc, 'Economies estimees', analysis.economies_estimees, this.colors.success);
        doc.moveDown(0.5);
        this.addHighlight(
          doc,
          'Reduction CO2 estimee',
          analysis.reduction_co2_estimee,
          this.colors.success,
        );
        doc.moveDown(1.5);

        this.addSection(doc, 'AIDES FINANCIERES DISPONIBLES', this.colors.primary);
        analysis.aides_financieres.forEach((aide) => {
          doc.fontSize(10).fillColor(this.colors.text).font('Helvetica').text(`• ${aide}`, {
            indent: 10,
          });
          doc.moveDown(0.3);
        });
        doc.moveDown(1);

        this.addSection(doc, 'TIMELINE DE MISE EN OEUVRE', this.colors.primary);
        doc
          .fontSize(10)
          .fillColor(this.colors.text)
          .font('Helvetica')
          .text(analysis.timeline, { align: 'left', lineGap: 3 });
        doc.moveDown(1.5);

        this.addSection(doc, 'ANALYSE DETAILLEE', this.colors.dark);
        doc
          .fontSize(10)
          .fillColor(this.colors.text)
          .font('Helvetica')
          .text(analysis.analyse_detaillee, { align: 'justify', lineGap: 4 });

        // Post-process: apply header/footer to every buffered page (absolute positioning, no-flow).
        const range = doc.bufferedPageRange();
        for (let i = range.start; i < range.start + range.count; i++) {
          doc.switchToPage(i);
          this.addHeader(doc, false);
          this.addFooter(doc);
        }

        doc.end();
      } catch (error: any) {
        this.logger.error(`PDF generation error: ${error?.message || error}`);
        reject(error);
      }
    });
  }

  /**
   * Draws the ADAPT AI header.
   * When `setCursor` is false (post-processing), we do NOT touch `doc.y` to avoid disturbing layout.
   */
  private addHeader(doc: PDFKit.PDFDocument, setCursor = true) {
    const x = 50;
    const y = 32;

    const logoExists = fs.existsSync(this.logoPath);
    if (logoExists) {
      doc.image(this.logoPath, x, y, { width: 110 });
    } else {
      // Safe fallback if asset is missing (keeps report usable).
      doc.fontSize(22).fillColor(this.colors.primary).font('Helvetica-Bold').text('ADAPT AI', x, 40);
    }

    doc
      .fontSize(9)
      .fillColor(this.colors.gray)
      .font('Helvetica')
      .text("Accelerez la decarbonation de l'immobilier tertiaire", x + 130, y + 20);

    doc
      .moveTo(50, 85)
      .lineTo(545, 85)
      .strokeColor(this.colors.lightGray)
      .lineWidth(2)
      .stroke();

    if (setCursor) doc.y = 100;
  }

  /** Cover title block shown at the top of the first page. */
  private addMainTitle(doc: PDFKit.PDFDocument) {
    doc
      .fontSize(24)
      .fillColor(this.colors.dark)
      .font('Helvetica-Bold')
      .text('Rapport de Decarbonation', { align: 'center' });

    doc
      .fontSize(12)
      .fillColor(this.colors.gray)
      .font('Helvetica')
      .text("Analyse IA pour l'immobilier tertiaire", { align: 'center' });

    doc.moveDown(2);
  }

  /**
   * Starts a new section with a colored marker.
   * If there isn't enough space, we create a new page and re-add the header.
   */
  private addSection(doc: PDFKit.PDFDocument, title: string, color: string) {
    // Keep a safe bottom margin for the footer area.
    if (doc.y > 700) {
      doc.addPage();
      this.addHeader(doc, true);
      doc.moveDown(2);
    }

    const y = doc.y;

    doc.rect(45, y, 4, 18).fillColor(color).fill();

    doc
      .fontSize(13)
      .fillColor(this.colors.dark)
      .font('Helvetica-Bold')
      .text(title, 55, y + 2);

    doc.moveDown(1);
  }

  /** Renders a single key-value row (e.g., "IDU: 027..."). */
  private addKeyValue(doc: PDFKit.PDFDocument, key: string, value: string) {
    doc
      .fontSize(10)
      .fillColor(this.colors.gray)
      .font('Helvetica-Bold')
      .text(`${key}: `, { continued: true })
      .fillColor(this.colors.text)
      .font('Helvetica')
      .text(value);

    doc.moveDown(0.3);
  }

  /** Renders a highlighted label/value block (used for economic impact KPIs). */
  private addHighlight(doc: PDFKit.PDFDocument, label: string, value: string, color: string) {
    const y = doc.y;

    doc.rect(45, y - 3, 505, 22).fillColor(color).fillOpacity(0.1).fill();
    doc.fillOpacity(1);

    doc
      .fontSize(10)
      .fillColor(color)
      .font('Helvetica-Bold')
      .text(`${label}: `, 55, y)
      .fillColor(this.colors.text)
      .font('Helvetica')
      .text(value, 55, y + 12);

    doc.moveDown(1.5);
  }

  /**
   * Draws the footer using absolute positioning to avoid PDFKit flow/pagination side effects.
   */
  private addFooter(doc: PDFKit.PDFDocument) {
    doc.save();

    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;

    const left = 50;
    const right = 50;
    const width = pageWidth - left - right;

    const yLine = pageHeight - 60;
    const yText = pageHeight - 50;

    doc
      .moveTo(left, yLine)
      .lineTo(left + width, yLine)
      .strokeColor(this.colors.lightGray)
      .lineWidth(1)
      .stroke();

    doc.font('Helvetica').fillColor(this.colors.gray);

    doc.fontSize(8).text('ADAPT AI - Paris et Geneve', left, yText, {
      width: 220,
      height: 12,
      lineBreak: false,
    });

    doc.fontSize(8).text(`Genere le ${new Date().toLocaleDateString('fr-FR')}`, left + width - 220, yText, {
      width: 220,
      height: 12,
      align: 'right',
      lineBreak: false,
    });

    doc.fontSize(7).text(
      'Ce rapport est genere automatiquement par intelligence artificielle a titre indicatif.',
      left,
      yText + 14,
      {
        width,
        height: 12,
        align: 'center',
        lineBreak: false,
      },
    );

    doc.restore();
  }
}
