/**
 * Type représentant les statistiques agrégées des parcelles
 * sur une zone géographique donnée (bbox).
 *
 * Contexte:
 * - Utilisé par l’endpoint /parcelles/stats
 * - Les statistiques sont calculées côté PostgreSQL/PostGIS
 *   à partir des parcelles visibles dans la bounding box.
 *
 * Objectif:
 * - Fournir des indicateurs synthétiques pour le panneau de statistiques frontend
 *   (surface, nombre de parcelles, répartition géographique et propriétaires).
 */
export type ParcelleStats = {
  // Nombre total de parcelles dans la zone
  total_parcelles: number;

  // Surface totale cumulée (en m²)
  total_surface_m2: number;

  /**
   * Répartition personnes morales (PM) vs personnes physiques (PP).
   *
   * Note:
   * - Les personnes morales sont identifiées via la présence d’un SIREN (MAJIC).
   * - Les personnes physiques ne sont pas détaillées (contraintes RGPD).
   */
  nb_personnes_morales: number;
  nb_personnes_physiques: number;
  pct_personnes_morales: number;

  // Surfaces cumulées par type de propriétaire
  surface_pm_m2: number;
  surface_pp_m2: number;

  /**
   * Classement des principaux propriétaires (personnes morales).
   *
   * Usage:
   * - Affichage potentiel d’un top propriétaires par surface ou nombre de parcelles.
   */
  top_proprietaires: Array<{
    siren: string;
    denomination: string;
    nb_parcelles: number;
    surface_totale_m2: number;
  }>;

  /**
   * Répartition spatiale par commune.
   *
   * Usage:
   * - Affichage dans le panneau de statistiques frontend
   * - Classement par nombre de parcelles ou surface.
   */
  par_commune: Array<{
    nom_commune: string;
    nb_parcelles: number;
    surface_m2: number;
  }>;
};
