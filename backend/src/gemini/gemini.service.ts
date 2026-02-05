import { Injectable, Logger } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';

export interface DecarbonationAnalysis {
  empreinte_carbone_estimee: string;
  recommandations_prioritaires: string[];
  economies_estimees: string;
  reduction_co2_estimee: string;
  aides_financieres: string[];
  timeline: string;
  analyse_detaillee: string;
}

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);

  /**
   * Gemini client (Google GenAI SDK). The API key is read from the environment.
   * Note: if GEMINI_API_KEY is missing, we skip Gemini and fall back to defaults.
   */
  private readonly ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  });

  /** Model can be overridden via GEMINI_MODEL. */
  private readonly model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  /**
   * Generates a decarbonation analysis for a parcel and its owner.
   * - Primary path: Gemini structured JSON output
   * - Fallback path: deterministic default analysis (always returns a valid object)
   */
  async generateDecarbonationAnalysis(
    parcelData: any,
    ownerData: any,
  ): Promise<DecarbonationAnalysis> {
    this.logger.log('Generating decarbonation analysis');

    if (!parcelData) {
      this.logger.warn('Fallback: MISSING_PARCEL_DATA');
      return this.generateDefaultAnalysis({}, ownerData);
    }

    if (!process.env.GEMINI_API_KEY) {
      this.logger.warn('Fallback: NO_GEMINI_API_KEY');
      return this.generateDefaultAnalysis(parcelData, ownerData);
    }

    const prompt = this.buildPrompt(parcelData, ownerData);

    // Output contract for structured responses (JSON-only).
    const responseSchema = {
      type: 'object',
      required: [
        'empreinte_carbone_estimee',
        'recommandations_prioritaires',
        'economies_estimees',
        'reduction_co2_estimee',
        'aides_financieres',
        'timeline',
        'analyse_detaillee',
      ],
      properties: {
        empreinte_carbone_estimee: { type: 'string' },
        recommandations_prioritaires: {
          type: 'array',
          items: { type: 'string' },
          minItems: 4,
          maxItems: 8,
        },
        economies_estimees: { type: 'string' },
        reduction_co2_estimee: { type: 'string' },
        aides_financieres: {
          type: 'array',
          items: { type: 'string' },
          minItems: 2,
          maxItems: 8,
        },
        timeline: { type: 'string' },
        analyse_detaillee: { type: 'string' },
      },
    } as const;

    try {
      const response = await this.ai.models.generateContent({
        model: this.model,
        contents: prompt,
        config: {
          // Enforce JSON mode and schema to keep output machine-parseable.
          responseMimeType: 'application/json',
          responseJsonSchema: responseSchema,

          // Lower temperature for consistency.
          temperature: 0.3,

          // Large budget: avoids truncated JSON (finishReason: MAX_TOKENS).
          maxOutputTokens: 8192,
        },
      });

      // The SDK exposes a convenience `text`, but it's not always populated consistently.
      // Extracting from candidates is more robust.
      const anyRes: any = response;

      // Minimal diagnostics (useful when investigating truncation/safety blocks).
      const finishReason = anyRes?.candidates?.[0]?.finishReason;
      if (finishReason) this.logger.debug(`Gemini finishReason: ${finishReason}`);

      const raw =
        anyRes?.text ??
        anyRes?.candidates?.[0]?.content?.parts
          ?.map((p: any) => p?.text)
          ?.filter(Boolean)
          ?.join('') ??
        '';

      if (!raw) {
        this.logger.warn('Fallback: EMPTY_RESPONSE_TEXT');
        return this.generateDefaultAnalysis(parcelData, ownerData);
      }

      const parsed = this.safeParseAnalysis(raw);
      if (!parsed) {
        this.logger.warn('Fallback: JSON_PARSE_FAILED');
        return this.generateDefaultAnalysis(parcelData, ownerData);
      }

      if (!this.isValidAnalysis(parsed)) {
        this.logger.warn('Fallback: INVALID_SCHEMA_SHAPE');
        return this.generateDefaultAnalysis(parcelData, ownerData);
      }

      this.logger.log('Gemini analysis generated successfully');
      return parsed;
    } catch (e: any) {
      this.logger.error(`Gemini SDK error: ${e?.message || e}`);
      return this.generateDefaultAnalysis(parcelData, ownerData);
    }
  }

  /**
   * Builds a concise prompt with the main parcel + owner signals.
   * Keep it short to reduce token usage and the risk of truncation.
   */
  private buildPrompt(parcelData: any, ownerData: any): string {
    const surface = parcelData?.contenance ?? 'inconnue';
    const commune = parcelData?.nom_com ?? 'inconnue';

    const activite =
      ownerData?.sirenData?.libelleActivitePrincipale ||
      ownerData?.sirenData?.activitePrincipaleUniteLegale ||
      'non specifiee';

    const effectifs = ownerData?.sirenData?.trancheEffectifsUniteLegale || 'non connus';

    const denomination =
      ownerData?.sirenData?.denomination || ownerData?.denomination || 'Non specifie';

    return `
Tu es un expert en decarbonation de l'immobilier tertiaire (France).
Tu dois produire une analyse CHIFFREE, realiste, exploitable.

Contexte:
- Surface: ${surface} m²
- Commune: ${commune} (Aisne 02)
- Proprietaire: ${denomination}
- Activite: ${activite}
- Effectifs: ${effectifs}

Contraintes IMPORTANTES:
- Reponds STRICTEMENT en JSON conforme au schema fourni par l'API (aucun texte en plus).
- Donne des ordres de grandeur credibles (tCO2e/an, €/an, %).
- Les recommandations doivent inclure: enveloppe thermique, CVC, pilotage/GTB, ENR (PV ou chaleur), et quick wins.
- Timeline: 12-24 mois, en phases.
- Analyse_detaillee: reste concise et operationnelle.

Remplis tous les champs.
`.trim();
  }

  /**
   * Parses Gemini JSON safely.
   * Note: if Gemini returns truncated output, JSON.parse will throw.
   */
  private safeParseAnalysis(raw: string): DecarbonationAnalysis | null {
    try {
      return JSON.parse(raw) as DecarbonationAnalysis;
    } catch {
      // Keep raw short in logs (avoid leaking large content).
      this.logger.warn(`Gemini returned non-JSON. Raw: ${raw.slice(0, 300)}...`);
      return null;
    }
  }

  /**
   * Minimal shape validation to prevent downstream PDF generation errors.
   */
  private isValidAnalysis(obj: any): obj is DecarbonationAnalysis {
    return (
      !!obj &&
      typeof obj.empreinte_carbone_estimee === 'string' &&
      Array.isArray(obj.recommandations_prioritaires) &&
      typeof obj.economies_estimees === 'string' &&
      typeof obj.reduction_co2_estimee === 'string' &&
      Array.isArray(obj.aides_financieres) &&
      typeof obj.timeline === 'string' &&
      typeof obj.analyse_detaillee === 'string'
    );
  }

  /**
   * Deterministic fallback used when:
   * - GEMINI_API_KEY is missing
   * - Gemini response is empty / invalid / truncated
   * - Gemini SDK throws
   */
  private generateDefaultAnalysis(parcelData: any, ownerData: any): DecarbonationAnalysis {
    const surface = parcelData?.contenance || 0;
    const empreinteEstimee = Math.round(surface * 0.05 * 10) / 10;

    return {
      empreinte_carbone_estimee: `Environ ${empreinteEstimee} tonnes CO2e/an pour une surface de ${surface.toLocaleString(
        'fr-FR',
      )} m²`,
      recommandations_prioritaires: [
        'Realiser un audit energetique complet (DPE tertiaire)',
        'Isolation thermique des parois et de la toiture',
        'Installation de systemes de chauffage performants (pompe a chaleur)',
        "Mise en place d'un systeme de gestion technique du batiment (GTB)",
        'Installation de panneaux photovoltaiques en autoconsommation',
      ],
      economies_estimees: 'Economies potentielles de 30-40% sur la facture energetique annuelle',
      reduction_co2_estimee: 'Reduction estimee de 40-50% des emissions',
      aides_financieres: ["CEE (Certificats d'Economies d'Energie)", 'Eco-pret a taux zero', 'Fonds chaleur ADEME'],
      timeline:
        'Phase 1 (mois 1-3) audit / Phase 2 (mois 4-6) financement / Phase 3 (mois 7-18) travaux / Phase 4 (mois 19-24) suivi',
      analyse_detaillee: 'Analyse par defaut (fallback).',
    };
  }
}
