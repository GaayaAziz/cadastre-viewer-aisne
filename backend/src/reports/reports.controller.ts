import { Controller, Post, Body, Res, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';
import { ReportsService } from './reports.service';

/**
 * Controller pour la génération de rapports de décarbonation.
 */
@Controller('reports')
export class ReportsController {
  private readonly logger = new Logger(ReportsController.name);

  constructor(private readonly reportsService: ReportsService) {}

  @Post('generate')
  async generateReport(
    @Body() body: any,  // Changed from DTO to any to avoid validation issues
    @Res() res: Response,
  ) {
    this.logger.log('=== REPORT GENERATION REQUEST ===');
    this.logger.debug(`Request body type: ${typeof body}`);
    this.logger.debug(`Request body is array: ${Array.isArray(body)}`);
    this.logger.debug(`Request body keys: ${body ? Object.keys(body).join(', ') : 'NO KEYS'}`);
    this.logger.debug(`Full body: ${JSON.stringify(body, null, 2)}`);

    try {
      // Extract data from body
      const parcelData = body?.parcelData || body?.parcel_data;
      const ownerData = body?.ownerData || body?.owner_data;

      this.logger.debug(`parcelData exists: ${!!parcelData}`);
      this.logger.debug(`ownerData exists: ${!!ownerData}`);

      if (!parcelData) {
        this.logger.error('parcelData is missing from request body');
        return res.status(HttpStatus.BAD_REQUEST).json({
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'parcelData is required',
          receivedKeys: body ? Object.keys(body) : [],
        });
      }

      if (!ownerData) {
        this.logger.error('ownerData is missing from request body');
        return res.status(HttpStatus.BAD_REQUEST).json({
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'ownerData is required',
          receivedKeys: body ? Object.keys(body) : [],
        });
      }

      this.logger.log(`Generating report for parcel: ${parcelData.idu}`);

      const pdfBuffer = await this.reportsService.generateReport(
        parcelData,
        ownerData,
      );

      const filename = `rapport-decarbonation-${parcelData.idu || 'parcelle'}-${Date.now()}.pdf`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', pdfBuffer.length);

      res.status(HttpStatus.OK).send(pdfBuffer);

      this.logger.log(`Report generated successfully: ${filename}`);
    } catch (error) {
      this.logger.error(`Failed to generate report: ${error.message}`);
      this.logger.error(`Stack trace: ${error.stack}`);
      
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Failed to generate report',
        error: error.message,
      });
    }
  }
}