/**
 * Types partagés côté Frontend
 * ---------------------------
 * Ces interfaces décrivent la structure des données renvoyées par le backend NestJS.
 *
 * Contexte:
 * - L'endpoint /majic/owner retourne des informations de propriétaire à partir d'un IDU cadastral.
 * - Si le propriétaire est une personne morale, le backend renvoie un SIREN.
 * - Optionnellement, les informations peuvent être enrichies via l'API SIRENE (INSEE) ou une API alternative,
 *   et exposées dans `sirenData`.
 */

/** Adresse (siège) normalisée provenant de l’enrichissement API SIREN. */
export interface SirenAdresse {
  numeroVoie?: string;
  indiceRepetitionVoie?: string;
  typeVoie?: string;
  libelleVoie?: string;
  complementAdresse?: string;
  codePostal?: string;
  libelleCommune?: string;
  distributionSpeciale?: string;
}

/** Informations sur l’établissement siège (SIRET) obtenues via l'API SIRENE. */
export interface SiegeInfo {
  siret: string;
  enseigne?: string;
  dateCreationEtablissement?: string;
  trancheEffectifsEtablissement?: string;
  activitePrincipaleEtablissement?: string;
}

/**
 * Données entreprise enrichies pour un SIREN.
 * Source:
 * - Principalement API SIRENE INSEE (api.insee.fr), fallback possible sur recherche-entreprises.api.gouv.fr.
 * Le champ `source` permet d’identifier l’origine réelle des données.
 */
export interface SirenData {
  siren: string;
  denomination: string;
  sigle?: string;
  categorieJuridiqueUniteLegale?: string;
  libelleNatureJuridique?: string;
  activitePrincipaleUniteLegale?: string;
  libelleActivitePrincipale?: string;
  etatAdministratifUniteLegale?: string;
  dateCreationUniteLegale?: string;
  trancheEffectifsUniteLegale?: string;
  categorieEntreprise?: string;
  economieSocialeSolidaireUniteLegale?: string;
  caractereEmployeurUniteLegale?: string;
  adresse?: SirenAdresse;
  siegeInfo?: SiegeInfo;
  source: string;
}

/**
 * Réponse de l’endpoint backend:
 * GET /majic/owner?idu=...&enrich=true
 *
 * - `idu`: identifiant parcellaire (IDU) provenant des données cadastrales.
 * - `siren`/`denomination`: info propriétaire si personne morale (MAJIC).
 * - `sirenData`: enrichissement optionnel (bonus) via API SIREN.
 */
export interface OwnerInfo {
  idu: string;
  siren: string | null;
  denomination: string | null;
  source: string;
  sirenData?: SirenData | null;
}
