import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { SirenService } from './siren.service';
import { MajicOwnerResult } from './types/majic-owner.type';

@Injectable()
export class MajicService {
  private readonly logger = new Logger(MajicService.name);

  /**
   * Cache mémoire (in-process) pour éviter de solliciter inutilement Opendatasoft et l'API SIREN.
   * - Key: IDU
   * - TTL: 24h
   *
   * Note: ce cache est local au process Node (perdu au redémarrage, non partagé entre instances).
   */
  private cache = new Map<string, { value: MajicOwnerResult; expiresAt: number }>();
  private readonly ttlMs = 24 * 60 * 60 * 1000; // 24h

  constructor(private readonly sirenService: SirenService) {}

  private getFromCache(idu: string) {
    const entry = this.cache.get(idu);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(idu);
      return null;
    }

    return entry.value;
  }

  private setCache(idu: string, value: MajicOwnerResult) {
    this.cache.set(idu, { value, expiresAt: Date.now() + this.ttlMs });
  }

  /**
   * Récupère le propriétaire d'une parcelle à partir de son IDU via MAJIC (Opendatasoft).
   *
   * Source MAJIC:
   * - Dataset Opendatasoft (variables d'env):
   *   - ODS_DOMAIN (défaut: public.opendatasoft.com)
   *   - ODS_DATASET (défaut: buildingref-france-majic-parcelles-millesime)
   * - La requête filtre par:
   *   - dep_code, com_arm_code, section, num_plan
   *
   * Enrichissement (bonus):
   * - Si un SIREN est présent et enrichWithSiren=true:
   *   - Appel API SIRENE (INSEE) via SirenService
   *   - Fallback éventuel sur une API alternative si INSEE ne retourne rien
   *
   * RGPD / Limitation:
   * - Les propriétaires personnes physiques ne sont pas accessibles publiquement.
   * - Dans ce cas, la réponse contient siren=null et denomination=null.
   */
  async getOwnerByIdu(idu: string, enrichWithSiren = true): Promise<MajicOwnerResult> {
    const cleanIdu = (idu || '').trim();

    if (!cleanIdu) {
      return {
        idu: '',
        siren: null,
        denomination: null,
        source: 'majic_opendatasoft',
      };
    }

    const cached = this.getFromCache(cleanIdu);
    if (cached) {
      this.logger.debug(`Cache hit for IDU: ${cleanIdu}`);
      return cached;
    }

    // Décomposition de l'IDU pour construire les filtres MAJIC
    const dep_code = cleanIdu.substring(0, 2);
    const commune_code = cleanIdu.substring(2, 5);
    const com_arm_code = dep_code + commune_code;
    const section = cleanIdu.substring(8, 10);
    const num_plan = cleanIdu.substring(10);

    const domain = process.env.ODS_DOMAIN || 'public.opendatasoft.com';
    const dataset = process.env.ODS_DATASET || 'buildingref-france-majic-parcelles-millesime';

    const where = `dep_code="${dep_code}" and com_arm_code="${com_arm_code}" and section="${section}" and num_plan="${num_plan}"`;
    const url = `https://${domain}/api/explore/v2.1/catalog/datasets/${dataset}/records?where=${where}&limit=1`;

    this.logger.log(`Fetching MAJIC data for IDU: ${cleanIdu}`);

    try {
      const response = await axios.get(url, {
        headers: { Accept: 'application/json' },
      });

      const rec = response.data?.results?.[0];

      // Aucun enregistrement => très probablement propriétaire personne physique (non exposé)
      if (!rec) {
        this.logger.debug(
          `No corporate owner found for IDU: ${cleanIdu} (likely private individual)`,
        );

        const result: MajicOwnerResult = {
          idu: cleanIdu,
          siren: null,
          denomination: null,
          source: 'majic_opendatasoft_personnes_morales',
        };

        this.setCache(cleanIdu, result);
        return result;
      }

      const siren = rec.siren_proprietaire ?? null;
      const denomination = rec.denomination_proprietaire ?? null;

      const result: MajicOwnerResult = {
        idu: cleanIdu,
        siren: siren ? String(siren) : null,
        denomination: denomination ? String(denomination) : null,
        source: 'majic_opendatasoft_personnes_morales',
      };

      this.logger.log(
        `MAJIC data found - SIREN: ${siren || 'N/A'}, Denomination: ${denomination || 'N/A'}`,
      );

      // Bonus: enrichissement SIREN (INSEE) + fallback si besoin
      if (enrichWithSiren && siren) {
        this.logger.debug(`Enriching with SIREN data for: ${siren}`);

        try {
          let sirenData = await this.sirenService.getCompanyInfo(String(siren));

          if (!sirenData) {
            this.logger.debug('INSEE API returned no data, trying alternative API...');
            sirenData = await this.sirenService.getCompanyInfoAlternative(String(siren));
          }

          result.sirenData = sirenData;

          if (sirenData) {
            this.logger.log(`SIREN enrichment successful from ${sirenData.source}`);
            this.logger.debug(`Raison sociale: ${sirenData.denomination}`);
            this.logger.debug(`Activité: ${sirenData.activitePrincipaleUniteLegale || 'N/A'}`);
          } else {
            this.logger.debug('No SIREN data found from any source');
          }
        } catch (error) {
          this.logger.error(`Failed to enrich with SIREN data: ${error.message}`);
          result.sirenData = null;
        }
      }

      this.setCache(cleanIdu, result);
      return result;
    } catch (error) {
      this.logger.error(`Error fetching data from Opendatasoft: ${error.message}`);
      throw error;
    }
  }
}
