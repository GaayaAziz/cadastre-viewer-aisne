import { Injectable, Logger } from '@nestjs/common';
import { ParcellesRepository } from './parcelles.repository';
import { ParcelleStats } from './types/parcelle-stats.type';
import { GeoJsonFeatureCollection } from './types/geojson.type';

@Injectable()
export class ParcellesService {
  private readonly logger = new Logger(ParcellesService.name);

  constructor(private readonly parcellesRepository: ParcellesRepository) {}

  /**
   * Retourne les parcelles (GeoJSON) contenues dans la bounding box courante.
   *
   * Rôle:
   * - Convertit le bbox en paramètres (minLon/minLat/maxLon/maxLat)
   * - Applique un plafond au `limit` pour éviter les réponses trop volumineuses
   * - Délègue la requête spatiale à PostgreSQL/PostGIS via le repository
   *
   * Utilisation côté frontend:
   * - La carte envoie la bbox visible et affiche directement le FeatureCollection dans Leaflet.
   */
  async getParcellesGeoJson(
    bbox: number[],
    limit = 2000,
  ): Promise<GeoJsonFeatureCollection> {
    this.logger.debug(
      `Fetching parcelles for bbox: [${bbox.join(', ')}] with limit: ${limit}`,
    );

    const [minLon, minLat, maxLon, maxLat] = bbox;

    // Limite sécurisée côté serveur pour protéger l'API (perf/latence/mémoire).
    const safeLimit = Math.min(Math.max(limit, 1), 5000);

    try {
      const result = await this.parcellesRepository.findParcellesInBoundingBox(
        minLon,
        minLat,
        maxLon,
        maxLat,
        safeLimit,
      );

      return result ?? { type: 'FeatureCollection', features: [] };
    } catch (error) {
      this.logger.error(
        `Failed to fetch parcelles for bbox [${bbox.join(', ')}]`,
        error,
      );
      throw error;
    }
  }

  /**
   * Statistiques agrégées sur les parcelles présentes dans la bbox courante.
   *
   * Backend:
   * - Agrégations calculées directement en SQL dans PostgreSQL (COUNT/SUM/GROUP BY).
   *
   * Note:
   * - Dans cette version, les stats sont "simplifiées" (par commune, surface, total).
   * - Elles ne nécessitent pas de table propriétaire dédiée: tout est calculé depuis cadastre.parcelles_02.
   */
  async getStats(bbox: number[]): Promise<ParcelleStats> {
    const [minLon, minLat, maxLon, maxLat] = bbox;

    try {
      const stats = await this.parcellesRepository.getStatsInBoundingBox(
        minLon,
        minLat,
        maxLon,
        maxLat,
      );

      this.logger.log('Stats fetched successfully');
      return stats ?? this.getEmptyStats();
    } catch (error) {
      this.logger.error(
        `Failed to fetch stats for bbox [${bbox.join(', ')}]`,
        error,
      );
      throw error;
    }
  }

  // Valeurs par défaut pour éviter des nulls côté frontend.
  private getEmptyStats(): ParcelleStats {
    return {
      total_parcelles: 0,
      total_surface_m2: 0,
      nb_personnes_morales: 0,
      nb_personnes_physiques: 0,
      pct_personnes_morales: 0,
      surface_pm_m2: 0,
      surface_pp_m2: 0,
      top_proprietaires: [],
      par_commune: [],
    };
  }
}
