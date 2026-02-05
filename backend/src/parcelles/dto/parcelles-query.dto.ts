import { IsNotEmpty, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';
import { BadRequestException } from '@nestjs/common';

/**
 * DTO pour valider et parser un paramètre bbox fourni en query string.
 *
 * Format attendu:
 * - bbox=minLon,minLat,maxLon,maxLat
 *
 * Usage:
 * - Utilisé par les endpoints /parcelles et /parcelles/stats pour filtrer
 *   les parcelles visibles dans une "bounding box" (bbox) côté PostGIS.
 */
export class BboxQueryDto {
  @IsNotEmpty({ message: 'bbox is required: minLon,minLat,maxLon,maxLat' })
  bbox: string;

  /**
   * Validation avancée du format bbox:
   * - 4 valeurs numériques
   * - valeurs finies
   *
   * Le décorateur @Transform s’exécute lors de la transformation/validation Nest
   * (avec ValidationPipe + transform=true) avant d’atteindre le controller.
   */
  @Transform(({ value }) => {
    if (!value) {
      throw new BadRequestException('bbox is required: minLon,minLat,maxLon,maxLat');
    }

    const nums = value.split(',').map(Number);

    if (nums.length !== 4) {
      throw new BadRequestException('bbox must be 4 numbers: minLon,minLat,maxLon,maxLat');
    }

    if (nums.some((n) => isNaN(n) || !isFinite(n))) {
      throw new BadRequestException('bbox must contain valid numbers');
    }

    return nums;
  })
  get bboxArray(): number[] {
    // Getter utilisé par le controller/service pour obtenir directement un tableau [minLon, minLat, maxLon, maxLat]
    return this.bbox.split(',').map(Number);
  }
}

/**
 * DTO pour /parcelles:
 * - hérite de BboxQueryDto
 * - ajoute un paramètre optionnel `limit`
 *
 * Le backend applique ensuite un "safe limit" (plafond) côté service pour éviter
 * les réponses trop volumineuses.
 */
export class ParcellesQueryDto extends BboxQueryDto {
  @IsOptional()
  @Transform(({ value }) => {
    if (!value) return undefined;
    const num = parseInt(value, 10);
    if (isNaN(num)) {
      throw new BadRequestException('limit must be a number');
    }
    return num;
  })
  limit?: number;
}
