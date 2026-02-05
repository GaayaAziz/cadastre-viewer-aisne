import { Controller, Get, Query } from '@nestjs/common';
import { ParcellesService } from './parcelles.service';
import { BboxQueryDto, ParcellesQueryDto } from './dto/parcelles-query.dto';

@Controller('parcelles')
export class ParcellesController {
  constructor(private readonly parcellesService: ParcellesService) {}

  /**
   * GET /parcelles?bbox=minLon,minLat,maxLon,maxLat&limit=...
   *
   * Retourne les parcelles (GeoJSON FeatureCollection) dans la bbox courante
   * afin d'être affichées directement sur la carte (Leaflet).
   *
   * - bbox: obligatoire, validée/parsé via ParcellesQueryDto (getter bboxArray)
   * - limit: optionnel (plafonné côté service)
   */
  @Get()
  async getParcelles(@Query() query: ParcellesQueryDto) {
    return this.parcellesService.getParcellesGeoJson(query.bboxArray, query.limit);
  }

  /**
   * GET /parcelles/stats?bbox=minLon,minLat,maxLon,maxLat
   *
   * Retourne des statistiques agrégées sur les parcelles présentes dans la bbox.
   * Utilisé par le panneau de stats côté frontend.
   */
  @Get('stats')
  async getStats(@Query() query: BboxQueryDto) {
    return this.parcellesService.getStats(query.bboxArray);
  }
}
