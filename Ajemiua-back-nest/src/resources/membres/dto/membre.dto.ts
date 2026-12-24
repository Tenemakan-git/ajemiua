import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ValidateBy, ValidateIf } from 'class-validator';
import { Booleen, Choix, Email, Texte } from 'src/shared/validation/regles';

const GENRES = ['M', 'F'];

export class CreerMembreDto {
  @ApiPropertyOptional({
    description:
      'Laisser vide : généré (AJM-IUA + année + rang, ex. AJM-IUA-26-0315)',
  })
  @Texte({ max: 15, nullable: true, vide: true })
  matricule?: string | null;

  @ApiProperty()
  @Texte({ requis: true, max: 15 })
  nom: string;

  @ApiProperty()
  @Texte({ requis: true, max: 15 })
  prenom: string;

  @ApiProperty()
  @Texte({ requis: true, max: 15 })
  telephone: string;

  @ApiProperty()
  @Texte({ requis: true, max: 50 })
  filiere: string;

  @ApiPropertyOptional({ example: 'Licence 3' })
  @Texte({ max: 20, nullable: true, vide: true })
  niveau?: string | null;

  @ApiProperty({ enum: GENRES })
  @Choix(GENRES, { requis: true })
  genre: string;

  @ApiPropertyOptional()
  @Email({ nullable: true })
  email?: string | null;

  @ApiPropertyOptional({
    description:
      'Mot de passe provisoire (par défaut : DEFAULT_MEMBER_PASSWORD)',
  })
  @Texte({ brut: true, vide: true })
  default_password?: string;
}

export class ModifierMembreDto {
  @ApiPropertyOptional()
  @Texte({ max: 15, nullable: true })
  matricule?: string | null;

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

  @ApiPropertyOptional({ enum: GENRES })
  @Choix(GENRES, { nullable: true })
  genre?: string | null;

  @ApiPropertyOptional()
  @Texte({ max: 15, nullable: true })
  telephone?: string | null;

  @ApiPropertyOptional()
  @Email({ nullable: true })
  email?: string | null;

  @ApiPropertyOptional({
    description: 'false = compte désactivé (connexion refusée)',
  })
  @Booleen()
  is_member?: boolean;

  @ApiPropertyOptional()
  @Booleen()
  password_changed?: boolean;

  @ApiPropertyOptional({
    type: [Number],
    description: 'Remplace les rôles (exige aussi roles:update)',
  })
  @Transform(({ value }) => {
    if (value === undefined) return undefined;
    const brut = Array.isArray(value)
      ? value
      : typeof value === 'string'
        ? value.split(',')
        : [value];
    return brut.map((v) => String(v).trim()).filter((v) => v !== '');
  })
  @ValidateIf((_o, v) => v !== undefined)
  @ValidateBy({
    name: 'idsRoles',
    validator: {
      validate: (v: unknown) =>
        Array.isArray(v) && v.every((x) => /^\d+$/.test(String(x))),
      defaultMessage: () => 'Identifiants de rôles invalides.',
    },
  })
  roles_ids?: string[];
}

/** PUT : nom et prénom obligatoires (comme l'ancienne API). */
export class RemplacerMembreDto extends ModifierMembreDto {
  @ApiProperty()
  @Texte({ requis: true, max: 15 })
  declare nom: string;

  @ApiProperty()
  @Texte({ requis: true, max: 15 })
  declare prenom: string;
}

export class ImportMembresDto {
  @ApiPropertyOptional()
  @Texte({ brut: true, vide: true })
  default_password?: string;
}

export class ReinitialiserMotDePasseDto {
  @ApiPropertyOptional({
    description:
      'Nouveau mot de passe provisoire (par défaut : DEFAULT_MEMBER_PASSWORD)',
  })
  @Texte({ brut: true, vide: true })
  default_password?: string;
}
