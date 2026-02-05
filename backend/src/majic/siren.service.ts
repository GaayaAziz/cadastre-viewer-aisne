import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

/**
 * Structure normalisée renvoyée par le service d’enrichissement SIREN.
 *
 * Contexte:
 * - Utilisée en "bonus" après récupération d’un SIREN via MAJIC.
 * - L’objectif est d’afficher côté frontend des infos entreprises (statut, activité, forme, adresse...).
 */
export type SirenApiResult = {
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
  adresse?: {
    numeroVoie?: string;
    indiceRepetitionVoie?: string;
    typeVoie?: string;
    libelleVoie?: string;
    complementAdresse?: string;
    codePostal?: string;
    libelleCommune?: string;
    distributionSpeciale?: string;
  };
  siegeInfo?: {
    siret: string;
    enseigne?: string;
    dateCreationEtablissement?: string;
    trancheEffectifsEtablissement?: string;
    activitePrincipaleEtablissement?: string;
  };
  source: string;
};

/**
 * Dictionnaires de mapping pour rendre les codes SIRENE lisibles côté UI.
 * (effet "qualité produit" : on évite d’afficher uniquement des codes bruts).
 */
const TRANCHES_EFFECTIFS: Record<string, string> = {
  NN: 'Non employeur',
  '00': '0 salarié',
  '01': '1 ou 2 salariés',
  '02': '3 à 5 salariés',
  '03': '6 à 9 salariés',
  '11': '10 à 19 salariés',
  '12': '20 à 49 salariés',
  '21': '50 à 99 salariés',
  '22': '100 à 199 salariés',
  '31': '200 à 249 salariés',
  '32': '250 à 499 salariés',
  '41': '500 à 999 salariés',
  '42': '1000 à 1999 salariés',
  '51': '2000 à 4999 salariés',
  '52': '5000 à 9999 salariés',
  '53': '10000 salariés et plus',
};

const CATEGORIES_ENTREPRISE: Record<string, string> = {
  PME: 'Petite ou Moyenne Entreprise',
  ETI: 'Entreprise de Taille Intermédiaire',
  GE: 'Grande Entreprise',
};

const FORMES_JURIDIQUES: Record<string, string> = {
  '1000': 'Entrepreneur individuel',
  '5202': 'Société en nom collectif (SNC)',
  '5499': 'Société à responsabilité limitée (SARL)',
  '5710': 'SAS, société par actions simplifiée',
  '5720': 'Société par actions simplifiée à associé unique',
  '5800': 'Société européenne',
  '7210': 'Commune',
  '7220': 'Département',
  '7229': 'Région',
};

@Injectable()
export class SirenService {
  private readonly logger = new Logger(SirenService.name);

  /**
   * Cache mémoire (in-process) des réponses d'enrichissement SIREN.
   * TTL: 7 jours (réduit les appels INSEE et améliore la latence perçue).
   */
  private readonly cache = new Map<string, { value: SirenApiResult; expiresAt: number }>();
  private readonly ttlMs = 7 * 24 * 60 * 60 * 1000; // 7 jours

  /**
   * Configuration:
   * - INSEE_API_KEY: clé d'accès à l'API SIRENE (INSEE)
   * - REQUEST_TIMEOUT: protection contre les appels réseau trop longs
   */
  private readonly INSEE_API_KEY = process.env.INSEE_API_KEY;
  private readonly REQUEST_TIMEOUT = 5000;

  private getFromCache(siren: string) {
    const entry = this.cache.get(siren);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(siren);
      return null;
    }

    return entry.value;
  }

  private setCache(siren: string, value: SirenApiResult) {
    this.cache.set(siren, { value, expiresAt: Date.now() + this.ttlMs });
  }

  private getLibelleFormeJuridique(code: string): string | undefined {
    return FORMES_JURIDIQUES[code];
  }

  private getLibelleEffectifs(code: string): string | undefined {
    return TRANCHES_EFFECTIFS[code];
  }

  private getLibelleCategorieEntreprise(code: string): string | undefined {
    return CATEGORIES_ENTREPRISE[code];
  }

  /**
   * Enrichit un SIREN via l'API SIRENE de l'INSEE (source principale).
   *
   * API externe:
   * - Endpoint: GET https://api.insee.fr/api-sirene/3.11/siren/{siren}
   * - Auth: Header `X-INSEE-Api-Key-Integration`
   *
   * Bonus:
   * - Si `nicSiegeUniteLegale` est disponible, appel additionnel sur /siret/{siret}
   *   pour récupérer l'adresse de l'établissement siège.
   */
  async getCompanyInfo(siren: string): Promise<SirenApiResult | null> {
    const cleanSiren = (siren || '').trim().replace(/\s/g, '');

    if (!cleanSiren || cleanSiren.length !== 9) {
      this.logger.warn(`Invalid SIREN format: ${siren}`);
      return null;
    }

    const cached = this.getFromCache(cleanSiren);
    if (cached) {
      this.logger.debug(`Cache hit for SIREN: ${cleanSiren}`);
      return cached;
    }

    try {
      const url = `https://api.insee.fr/api-sirene/3.11/siren/${cleanSiren}`;
      this.logger.log(`Fetching from INSEE API: ${cleanSiren}`);

      const response = await axios.get(url, {
        headers: {
          Accept: 'application/json',
          'X-INSEE-Api-Key-Integration': this.INSEE_API_KEY,
        },
        timeout: this.REQUEST_TIMEOUT,
      });

      const uniteLegale = response.data?.uniteLegale;
      if (!uniteLegale) {
        this.logger.debug(`No data found in INSEE response for SIREN: ${cleanSiren}`);
        return null;
      }

      const periode = uniteLegale.periodesUniteLegale?.[0];

      const result: SirenApiResult = {
        siren: cleanSiren,
        denomination: periode?.denominationUniteLegale || 'Dénomination non disponible',
        sigle: uniteLegale.sigleUniteLegale || undefined,
        categorieJuridiqueUniteLegale: periode?.categorieJuridiqueUniteLegale || undefined,
        libelleNatureJuridique: periode?.categorieJuridiqueUniteLegale
          ? this.getLibelleFormeJuridique(periode.categorieJuridiqueUniteLegale)
          : undefined,
        activitePrincipaleUniteLegale: periode?.activitePrincipaleUniteLegale || undefined,
        etatAdministratifUniteLegale: periode?.etatAdministratifUniteLegale || undefined,
        dateCreationUniteLegale: uniteLegale.dateCreationUniteLegale || undefined,
        trancheEffectifsUniteLegale: uniteLegale.trancheEffectifsUniteLegale
          ? this.getLibelleEffectifs(uniteLegale.trancheEffectifsUniteLegale)
          : undefined,
        categorieEntreprise: uniteLegale.categorieEntreprise
          ? this.getLibelleCategorieEntreprise(uniteLegale.categorieEntreprise) ||
            uniteLegale.categorieEntreprise
          : undefined,
        economieSocialeSolidaireUniteLegale: periode?.economieSocialeSolidaireUniteLegale || undefined,
        caractereEmployeurUniteLegale: periode?.caractereEmployeurUniteLegale || undefined,
        source: 'insee_api_siren',
      };

      // Enrichissement adresse: reconstruction du SIRET siège et appel INSEE /siret
      const nicSiege = periode?.nicSiegeUniteLegale;
      if (nicSiege) {
        const siret = cleanSiren + nicSiege;
        this.logger.debug(`Fetching siege address from SIRET API: ${siret}`);

        try {
          const siretUrl = `https://api.insee.fr/api-sirene/3.11/siret/${siret}`;
          const siretResponse = await axios.get(siretUrl, {
            headers: {
              Accept: 'application/json',
              'X-INSEE-Api-Key-Integration': this.INSEE_API_KEY,
            },
            timeout: this.REQUEST_TIMEOUT,
          });

          const etablissement = siretResponse.data?.etablissement;
          const periodeSiret = etablissement?.periodesEtablissement?.[0];
          const adressePeriode = periodeSiret?.adresseEtablissement;

          if (adressePeriode) {
            result.adresse = {
              numeroVoie: adressePeriode.numeroVoieEtablissement || undefined,
              indiceRepetitionVoie: adressePeriode.indiceRepetitionVoieEtablissement || undefined,
              typeVoie: adressePeriode.typeVoieEtablissement || undefined,
              libelleVoie: adressePeriode.libelleVoieEtablissement || undefined,
              complementAdresse: adressePeriode.complementAdresseEtablissement || undefined,
              codePostal: adressePeriode.codePostalEtablissement || undefined,
              libelleCommune: adressePeriode.libelleCommuneEtablissement || undefined,
              distributionSpeciale: adressePeriode.distributionSpecialeEtablissement || undefined,
            };

            result.siegeInfo = {
              siret,
              enseigne: periodeSiret?.enseigne1Etablissement || undefined,
              dateCreationEtablissement: etablissement.dateCreationEtablissement || undefined,
              trancheEffectifsEtablissement: periodeSiret?.trancheEffectifsEtablissement
                ? this.getLibelleEffectifs(periodeSiret.trancheEffectifsEtablissement)
                : undefined,
              activitePrincipaleEtablissement: periodeSiret?.activitePrincipaleEtablissement || undefined,
            };

            this.logger.debug(`Address fetched for ${siret}`);
          }
        } catch (siretError) {
          this.logger.warn(
            `Could not fetch address for SIRET ${siret}: ${siretError.message}`,
          );
        }
      }

      this.logger.log(`INSEE API success for ${cleanSiren}: ${result.denomination}`);
      this.setCache(cleanSiren, result);
      return result;
    } catch (error) {
      // Gestion d'erreurs explicite pour distinguer: not found vs auth vs autres erreurs réseau
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 404) {
          this.logger.debug(`SIREN not found in INSEE: ${cleanSiren}`);
          return null;
        }
        if (error.response?.status === 401 || error.response?.status === 403) {
          this.logger.error('API SIREN authentication failed. Check your API key.');
          return null;
        }
        this.logger.error(`INSEE API error (${error.response?.status}): ${error.message}`);
      } else {
        this.logger.error(`Error fetching SIREN data from INSEE: ${error.message}`);
      }
      return null;
    }
  }

  /**
   * Fallback d'enrichissement via l'API publique "recherche-entreprises".
   *
   * API externe:
   * - Endpoint: GET https://recherche-entreprises.api.gouv.fr/search?q={siren}
   * - Auth: aucune
   *
   * Utilisation:
   * - Appelée seulement si l'API INSEE ne renvoie pas de résultat exploitable.
   */
  async getCompanyInfoAlternative(siren: string): Promise<SirenApiResult | null> {
    const cleanSiren = (siren || '').trim().replace(/\s/g, '');

    if (!cleanSiren || cleanSiren.length !== 9) {
      this.logger.warn(`Invalid SIREN format: ${siren}`);
      return null;
    }

    const cached = this.getFromCache(cleanSiren);
    if (cached) {
      this.logger.debug(`Cache hit for SIREN: ${cleanSiren}`);
      return cached;
    }

    try {
      const url = `https://recherche-entreprises.api.gouv.fr/search?q=${cleanSiren}`;
      this.logger.log(`Fetching from Recherche Entreprises API: ${cleanSiren}`);

      const response = await axios.get(url, {
        headers: { Accept: 'application/json' },
        timeout: this.REQUEST_TIMEOUT,
      });

      const results = response.data?.results;
      if (!results || results.length === 0) {
        this.logger.debug(`No results from Recherche Entreprises for SIREN: ${cleanSiren}`);
        return null;
      }

      const company = results.find((r: any) => r.siren === cleanSiren);
      if (!company) {
        this.logger.debug(`No exact match found for SIREN: ${cleanSiren}`);
        return null;
      }

      const result: SirenApiResult = {
        siren: cleanSiren,
        denomination:
          company.nom_complet || company.nom_raison_sociale || 'Dénomination non disponible',
        sigle: company.sigle || undefined,
        categorieJuridiqueUniteLegale: company.nature_juridique || undefined,
        libelleNatureJuridique: company.libelle_nature_juridique || undefined,
        activitePrincipaleUniteLegale: company.activite_principale || undefined,
        libelleActivitePrincipale: company.libelle_activite_principale || undefined,
        etatAdministratifUniteLegale: company.etat_administratif || undefined,
        dateCreationUniteLegale: company.date_creation || undefined,
        trancheEffectifsUniteLegale: company.tranche_effectif_salarie
          ? this.getLibelleEffectifs(company.tranche_effectif_salarie)
          : undefined,
        economieSocialeSolidaireUniteLegale: company.economie_sociale_solidaire || undefined,
        adresse: company.siege
          ? {
              numeroVoie: company.siege.numero_voie || undefined,
              typeVoie: company.siege.type_voie || undefined,
              libelleVoie: company.siege.libelle_voie || undefined,
              complementAdresse: company.siege.complement_adresse || undefined,
              codePostal: company.siege.code_postal || undefined,
              libelleCommune: company.siege.libelle_commune || undefined,
            }
          : undefined,
        source: 'recherche_entreprises_gouv',
      };

      this.logger.log(
        `Recherche Entreprises API success for ${cleanSiren}: ${result.denomination}`,
      );
      this.setCache(cleanSiren, result);
      return result;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        this.logger.error(
          `Recherche Entreprises API error (${error.response?.status}): ${error.message}`,
        );
      } else {
        this.logger.error(`Error fetching from Recherche Entreprises API: ${error.message}`);
      }
      return null;
    }
  }
}
