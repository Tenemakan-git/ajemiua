import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ChampFichier } from 'src/resources/commun/formulaire-multipart';
import {
  Booleen,
  Choix,
  DateHeure,
  Entier,
  Texte,
  Url,
  Partiel,
} from 'src/shared/validation/regles';

export const TYPES_RESSOURCE = ['article', 'pdf', 'video', 'audio'] as const;
export const CATEGORIES = [
  'tajwid',
  'fiqh',
  'aqida',
  'hadith',
  'coran',
  'general',
] as const;
export const STATUTS_RESSOURCE = ['brouillon', 'publie', 'archive'] as const;

export class CreerRessourceDto {
  @ApiProperty({ maxLength: 150 })
  @Texte({ requis: true, max: 150 })
  titre: string;

  @ApiPropertyOptional()
  @Texte({ vide: true })
  description?: string;

  @ApiPropertyOptional()
  @Texte({ vide: true })
  contenu?: string;

  @ApiProperty({ enum: TYPES_RESSOURCE })
  @Choix(TYPES_RESSOURCE, { requis: true })
  type: string;

  @ApiPropertyOptional({ enum: CATEGORIES })
  @Choix(CATEGORIES)
  categorie?: string;

  @ApiPropertyOptional({
    description: 'Lien externe (sinon au moins un fichier)',
  })
  @Url({ nullable: true })
  url?: string | null;

  @ApiPropertyOptional()
  @Texte({ max: 120, nullable: true })
  auteur_nom?: string | null;

  @ApiPropertyOptional()
  @DateHeure({ nullable: true })
  date_publication?: Date | null;

  @ApiPropertyOptional()
  @Entier({ nullable: true })
  duree_secondes?: number | null;

  @ApiPropertyOptional({
    enum: STATUTS_RESSOURCE,
    description: 'Le public ne voit que « publie »',
  })
  @Choix(STATUTS_RESSOURCE)
  statut?: string;

  @ApiPropertyOptional()
  @Booleen()
  is_featured?: boolean;

  @ApiPropertyOptional({ type: 'string', format: 'binary' })
  @ChampFichier()
  image_couverture?: unknown;
}

export class ModifierRessourceDto extends Partiel(CreerRessourceDto) {}
