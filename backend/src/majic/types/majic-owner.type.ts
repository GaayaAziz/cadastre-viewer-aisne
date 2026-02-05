import { SirenApiResult } from '../siren.service';

/**
 * Résultat renvoyé par l'endpoint /majic/owner.
 *
 * Contexte:
 * - MAJIC (via Opendatasoft) fournit, lorsque disponible, le propriétaire personne morale d’une parcelle
 *   (SIREN + dénomination).
 * - Optionnellement, on enrichit ce SIREN via l’API SIRENE (INSEE) pour obtenir des informations
 *   d’entreprise plus détaillées (bonus).
 *
 * Champs:
 * - siren / denomination peuvent être null si la parcelle est détenue par une personne physique
 *   (non exposée publiquement pour des raisons de confidentialité).
 */
export type MajicOwnerResult = {
  idu: string;
  siren: string | null;
  denomination: string | null;
  source: string;
  sirenData?: SirenApiResult | null;
};
