import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ChampFichier } from 'src/resources/commun/formulaire-multipart';
import {
  Booleen,
  Choix,
  DateHeure,
  DateJour,
  Texte,
  Url,
  Partiel,
} from 'src/shared/validation/regles';

export class CreerActualiteDto {
  @ApiProperty({ maxLength: 30 })
  @Texte({ requis: true, max: 30 })
  titre: string;

  @ApiProperty()
  @Texte({ requis: true })
  contenu: string;

  @ApiProperty({ example: '2026-12-18' })
  @DateJour({ requis: true })
  date: string;

  @ApiProperty()
  @Texte({ requis: true, max: 20 })
  type: string;

  @ApiPropertyOptional({
    enum: ['jamais', '24h', '7 jours', '14 jours', '1 mois'],
    description: 'Durée avant archivage automatique',
  })
  @Choix(['jamais', '24h', '7 jours', '14 jours', '1 mois'])
  duree?: string;

  @ApiPropertyOptional({
    enum: ['brouillon', 'publie'],
    description:
      'Un brouillon n’est visible que par le bureau (défaut : publie)',
  })
  @Choix(['brouillon', 'publie'])
  statut?: string;

  @ApiPropertyOptional({
    description:
      'Prévenir les membres par notification à la publication (défaut : oui)',
  })
  @Booleen()
  notifier?: boolean;

  @ApiPropertyOptional({
    description:
      'Mise en ligne programmée (vide = tout de suite) : invisible du public avant',
  })
  @DateHeure({ nullable: true })
  programme_le?: Date | null;

  @ApiPropertyOptional()
  @Booleen()
  archived?: boolean;

  @ApiPropertyOptional({ enum: ['lien', 'pdf'] })
  @Texte({ max: 10, nullable: true })
  type_resource?: string | null;

  @ApiPropertyOptional()
  @Url({ nullable: true })
  lien_resource?: string | null;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Image (obligatoire à la création)',
  })
  @ChampFichier()
  media?: unknown;
}

export class ModifierActualiteDto extends Partiel(CreerActualiteDto) {}
