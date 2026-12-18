import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ChampFichier } from 'src/resources/commun/formulaire-multipart';
import { Booleen, Choix, Texte, Partiel } from 'src/shared/validation/regles';

export const TYPES_MEDIA = ['photo', 'video'] as const;

export class CreerMediaDto {
  @ApiProperty({ maxLength: 120 })
  @Texte({ requis: true, max: 120 })
  titre: string;

  @ApiPropertyOptional()
  @Texte({ vide: true })
  description?: string;

  @ApiProperty({ enum: TYPES_MEDIA })
  @Choix(TYPES_MEDIA, { requis: true })
  type: string;

  @ApiPropertyOptional({ description: 'false = masqué au public' })
  @Booleen()
  is_active?: boolean;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Obligatoire si type = photo',
  })
  @ChampFichier()
  image?: unknown;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Obligatoire si type = video',
  })
  @ChampFichier()
  video?: unknown;
}

export class ModifierMediaDto extends Partiel(CreerMediaDto) {}
