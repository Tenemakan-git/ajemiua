import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Booleen, Choix, Email, Texte } from 'src/shared/validation/regles';

export const NIVEAUX = [
  'Licence 1',
  'Licence 2',
  'Licence 3',
  'Master 1',
  'Master 2',
];

/** Formulaire public « Devenir membre ». */
export class CreerDemandeDto {
  @ApiProperty({ maxLength: 15 })
  @Texte({ requis: true, max: 15 })
  nom: string;

  @ApiProperty({ maxLength: 15 })
  @Texte({ requis: true, max: 15 })
  prenom: string;

  @ApiProperty()
  @Texte({ requis: true, max: 25 })
  telephone: string;

  @ApiPropertyOptional()
  @Email({ nullable: true })
  email?: string | null;

  @ApiProperty()
  @Texte({ requis: true, max: 50 })
  filiere: string;

  @ApiPropertyOptional({ enum: NIVEAUX })
  @Choix(NIVEAUX, { nullable: true })
  niveau?: string | null;

  @ApiProperty({ enum: ['M', 'F'] })
  @Choix(['M', 'F'], { requis: true })
  genre: string;

  @ApiProperty({ description: 'Accord pour garder ces informations' })
  @Booleen({ requis: true })
  consentement: boolean;
}

export class RefuserDemandeDto {
  @ApiPropertyOptional({ description: 'Motif, visible seulement du bureau' })
  @Texte({ max: 255, nullable: true })
  motif?: string | null;
}
