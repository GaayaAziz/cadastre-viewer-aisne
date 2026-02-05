import { Injectable, Inject } from '@nestjs/common';
import { Pool } from 'pg';
import { DATABASE_POOL } from '../database/database.module';
import { ParcelleStats } from './types/parcelle-stats.type';
import { GeoJsonFeatureCollection } from './types/geojson.type';

@Injectable()
export class ParcellesRepository {
  constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

  /**
   * Retourne les parcelles dans une bbox sous forme de FeatureCollection GeoJSON.
   *
   * Implémentation:
   * - Filtrage spatial PostGIS:
   *   - `geom && ST_MakeEnvelope(...)` (pré-filtre via index GiST / bounding box)
   *   - `ST_Intersects(...)` (filtre exact)
   * - Conversion PostGIS -> GeoJSON:
   *   - `ST_AsGeoJSON(geom)` pour la géométrie
   * - Construction d'un GeoJSON standard côté SQL avec jsonb_build_object/jsonb_agg
   *
   * Note:
   * - `properties` contient toutes les colonnes de la table sauf `geom` (to_jsonb(t) - 'geom')
   * - Le `limit` protège l'API contre des réponses trop volumineuses.
   */
  async findParcellesInBoundingBox(
    minLon: number,
    minLat: number,
    maxLon: number,
    maxLat: number,
    limit: number,
  ): Promise<GeoJsonFeatureCollection | null> {
    const sql = `
      SELECT jsonb_build_object(
        'type', 'FeatureCollection',
        'features', COALESCE(jsonb_agg(feature), '[]'::jsonb)
      ) AS fc
      FROM (
        SELECT jsonb_build_object(
          'type', 'Feature',
          'id', id,
          'geometry', ST_AsGeoJSON(geom)::jsonb,
          'properties', to_jsonb(t) - 'geom'
        ) AS feature
        FROM (
          SELECT *
          FROM cadastre.parcelles_02
          WHERE geom && ST_MakeEnvelope($1, $2, $3, $4, 4326)
            AND ST_Intersects(geom, ST_MakeEnvelope($1, $2, $3, $4, 4326))
          LIMIT $5
        ) t
      ) f;
    `;

    const { rows } = await this.pool.query(sql, [
      minLon,
      minLat,
      maxLon,
      maxLat,
      limit,
    ]);

    return rows[0]?.fc || null;
  }

  /**
   * Calcule des statistiques agrégées sur les parcelles dans une bbox.
   *
   * Implémentation:
   * - `parcelles_zone`: sous-ensemble des parcelles intersectant la bbox (zone visible)
   * - `par_commune`: agrégation par commune (COUNT + SUM surface), triée par nb de parcelles
   *
   * Sortie:
   * - Un objet JSON unique contenant les métriques principales + une liste par commune.
   *   Le frontend consomme directement cet objet.
   */
  async getStatsInBoundingBox(
    minLon: number,
    minLat: number,
    maxLon: number,
    maxLat: number,
  ): Promise<ParcelleStats | null> {
    const sql = `
      WITH parcelles_zone AS (
        SELECT
          p.nom_com,
          p.contenance
        FROM cadastre.parcelles_02 p
        WHERE p.geom && ST_MakeEnvelope($1, $2, $3, $4, 4326)
          AND ST_Intersects(p.geom, ST_MakeEnvelope($1, $2, $3, $4, 4326))
      ),
      par_commune AS (
        SELECT
          nom_com,
          COUNT(*) as nb_parcelles,
          SUM(contenance) as surface_m2
        FROM parcelles_zone
        GROUP BY nom_com
        ORDER BY nb_parcelles DESC
      )
      SELECT
        json_build_object(
          'total_parcelles', (SELECT COUNT(*) FROM parcelles_zone),
          'total_surface_m2', (SELECT COALESCE(SUM(contenance), 0) FROM parcelles_zone),
          'par_commune', (SELECT COALESCE(json_agg(pc.*), '[]'::json) FROM par_commune pc)
        ) as stats;
    `;

    const { rows } = await this.pool.query(sql, [
      minLon,
      minLat,
      maxLon,
      maxLat,
    ]);

    return rows[0]?.stats || null;
  }
}
