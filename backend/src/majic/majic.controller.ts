import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { MajicService } from './majic.service';

@Controller('majic')
export class MajicController {
  constructor(private readonly majicService: MajicService) {}

  /**
   * GET /majic/owner?idu=...&enrich=true|1
   *
   * Fonction:
   * - Recherche le propriétaire (personne morale) d'une parcelle via MAJIC (Opendatasoft)
   * - Optionnellement enrichit le SIREN via l'API SIRENE (INSEE) (bonus)
   *
   * Notes:
   * - Si la parcelle est détenue par une personne physique, MAJIC ne renverra pas de SIREN
   *   (données non exposées publiquement pour des raisons de confidentialité).
   */
  @Get('owner')
  async owner(@Query('idu') idu: string, @Query('enrich') enrich?: string) {
    if (!idu) throw new BadRequestException('IDU is required');

    // Normalisation du query param `enrich` en boolean
    const shouldEnrich = enrich === 'true' || enrich === '1';

    return this.majicService.getOwnerByIdu(idu, shouldEnrich);
  }
}
