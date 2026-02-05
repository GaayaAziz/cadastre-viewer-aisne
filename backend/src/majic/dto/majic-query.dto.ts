import { IsNotEmpty, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * DTO de validation pour l'endpoint MAJIC:
 * - GET /majic/owner?idu=...&enrich=true|1
 *
 * Champs:
 * - idu: identifiant cadastral (obligatoire) permettant de retrouver la parcelle côté MAJIC.
 * - enrich: optionnel, active l’enrichissement via API SIREN (bonus) lorsque le SIREN est présent.
 */
export class MajicOwnerQueryDto {
  @IsNotEmpty({ message: 'IDU is required' })
  idu: string;

  /**
   * Normalise le paramètre `enrich` (query string) en boolean.
   * Valeurs acceptées:
   * - "true" ou "1" => true
   * - toute autre valeur => false / undefined
   */
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === '1')
  enrich?: boolean;
}
