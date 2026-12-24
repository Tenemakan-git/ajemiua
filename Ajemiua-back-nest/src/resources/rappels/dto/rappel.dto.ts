import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DateJour, Heure, Partiel, Texte } from 'src/shared/validation/regles';

export class CreerRappelDto {
  @ApiPropertyOptional({ maxLength: 80, example: 'Sourate Al-Kahf' })
  @Texte({ max: 80, nullable: true, vide: true })
  titre?: string | null;

  @ApiPropertyOptional({
    example: '2026-12-18',
    description:
      'Jour d’affichage (vide = à tour de rôle les jours sans rappel daté)',
  })
  @DateJour({ nullable: true })
  date_prevue?: string | null;

  @ApiPropertyOptional({
    example: '07:00',
    description:
      'Heure de la notification ce jour-là (vide = heure des paramètres)',
  })
  @Heure({ nullable: true })
  heure_notification?: string | null;

  @ApiProperty({ description: 'Texte arabe (peut être null)' })
  @Texte({ requis: true, nullable: true })
  contenu_arabe: string | null;

  @ApiPropertyOptional()
  @Texte({ nullable: true, vide: true })
  traduction?: string | null;

  @ApiProperty({ example: 'hadith' })
  @Texte({ requis: true, max: 30 })
  type: string;

  @ApiPropertyOptional()
  @Texte({ max: 50, nullable: true })
  rapporter_par?: string | null;

  @ApiPropertyOptional()
  @Texte({ max: 100, nullable: true })
  source?: string | null;
}

export class ModifierRappelDto extends Partiel(CreerRappelDto) {}
