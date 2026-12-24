import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ChampFichier } from 'src/resources/commun/formulaire-multipart';
import {
  Booleen,
  Choix,
  DateJour,
  Entier,
  Texte,
  Partiel,
} from 'src/shared/validation/regles';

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

  @ApiPropertyOptional({ maxLength: 40, example: 'Conférences' })
  @Texte({ max: 40, nullable: true, vide: true })
  categorie?: string | null;

  @ApiPropertyOptional({
    maxLength: 120,
    example: 'Remise des diplômes 2026',
    description: 'Nom commun des médias d’un même événement',
  })
  @Texte({ max: 120, nullable: true, vide: true })
  album?: string | null;

  @ApiPropertyOptional({
    example: '2026-12-02',
    description: 'Date de la prise de vue',
  })
  @DateJour({ nullable: true })
  date_prise?: string | null;

  @ApiPropertyOptional({ description: 'Durée d’une vidéo, en secondes' })
  @Entier({ nullable: true, min: 0 })
  duree?: number | null;

  @ApiPropertyOptional({ description: 'Mis en avant sur le site' })
  @Booleen()
  a_la_une?: boolean;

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
