import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Choix, Texte, Email } from 'src/shared/validation/regles';

export class ConnexionDto {
  @ApiProperty({ example: 'ADMIN001' })
  @Texte({ requis: true })
  matricule: string;

  @ApiProperty()
  @Texte({ requis: true, brut: true })
  password: string;
}

export class RafraichirDto {
  @ApiProperty()
  @Texte({ requis: true })
  refresh: string;
}

export class DeconnexionDto {
  @ApiPropertyOptional()
  @Texte({ brut: true, vide: true })
  refresh?: string;
}

export class ChangerMotDePasseDto {
  @ApiProperty()
  @Texte({ brut: true, vide: true })
  old_password?: string;

  @ApiProperty()
  @Texte({ brut: true, vide: true })
  new_password?: string;
}

/** Ce que l'utilisateur peut modifier lui-même (matricule, statut et rôles sont réservés au bureau). */
export class ModifierProfilDto {
  @ApiPropertyOptional()
  @Texte({ max: 15 })
  nom?: string;

  @ApiPropertyOptional()
  @Texte({ max: 15 })
  prenom?: string;

  @ApiPropertyOptional()
  @Texte({ max: 50, nullable: true, vide: true })
  filiere?: string | null;

  @ApiPropertyOptional({ example: 'Licence 3' })
  @Texte({ max: 20, nullable: true, vide: true })
  niveau?: string | null;

  @ApiPropertyOptional({ enum: ['M', 'F'] })
  @Choix(['M', 'F'], { nullable: true })
  genre?: string | null;

  @ApiPropertyOptional()
  @Texte({ max: 15, nullable: true })
  telephone?: string | null;

  @ApiPropertyOptional()
  @Email({ nullable: true })
  email?: string | null;
}
