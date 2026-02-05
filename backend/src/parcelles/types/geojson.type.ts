/**
 * Type minimal de FeatureCollection GeoJSON renvoyé au frontend.
 *
 * Contexte:
 * - L’endpoint backend /parcelles retourne des géométries PostGIS converties en GeoJSON
 *   (via ST_AsGeoJSON) afin d’être affichées directement par Leaflet (react-leaflet).
 *
 * Note:
 * - `features` est typé en `any[]` car les propriétés varient selon le schéma importé (PCI),
 *   et le backend renvoie `properties` dynamiquement (to_jsonb(t) - 'geom').
 */
export interface GeoJsonFeatureCollection {
  type: 'FeatureCollection';
  features: any[];
}
