import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ChampFichier } from 'src/resources/commun/formulaire-multipart';
import {
  Booleen,
  DateHeure,
  DateJour,
  Decimal,
  Email,
  Entier,
  Reference,
  Texte,
  Url,
  Partiel,
  Choix,
} from 'src/shared/validation/regles';

export class CreerEvenementDto {
  @ApiProperty({ maxLength: 30 })
  @Texte({ requis: true, max: 30 })
  titre: string;

  @ApiProperty()
  @Texte({ requis: true })
  description: string;

  @ApiProperty({ example: '2026-12-20' })
  @DateJour({ requis: true })
  date: string;

  @ApiPropertyOptional({
    description:
      'Sans fuseau : heure lue dans `timezone` (par défaut Africa/Abidjan)',
  })
  @DateHeure({ nullable: true, champFuseau: 'timezone' })
  date_debut?: Date | null;

  @ApiPropertyOptional()
  @DateHeure({ nullable: true, champFuseau: 'timezone' })
  date_fin?: Date | null;

  @ApiPropertyOptional({ example: 'Africa/Abidjan' })
  @Texte({ max: 50, nullable: true })
  timezone?: string | null;

  @ApiProperty()
  @Texte({ requis: true, max: 20 })
  type: string;

  @ApiPropertyOptional({ enum: ['lien', 'pdf'] })
  @Texte({ max: 10, nullable: true })
  type_resource?: string | null;

  @ApiPropertyOptional()
  @Url({ nullable: true })
  lien_resource?: string | null;

  @ApiPropertyOptional({
    enum: ['brouillon', 'active', 'annule', 'archive'],
    description: 'brouillon = visible seulement par le bureau',
  })
  @Choix(['brouillon', 'active', 'annule', 'archive'])
  statut?: string;

  @ApiPropertyOptional({ description: 'Nombre de places (vide = sans limite)' })
  @Entier({ nullable: true, min: 1 })
  places?: number | null;

  @ApiPropertyOptional({ description: 'Inscriptions ouvertes (défaut : oui)' })
  @Booleen()
  inscriptions_ouvertes?: boolean;

  @ApiPropertyOptional({
    enum: ['inscription', 'libre'],
    description: 'libre = entrée libre, sans inscription ni billet',
  })
  @Choix(['inscription', 'libre'])
  mode_inscription?: string;

  @ApiPropertyOptional({
    description:
      'Ouverture des inscriptions (vide = dès la publication) ; avant : « Bientôt »',
  })
  @DateHeure({ nullable: true, champFuseau: 'timezone' })
  ouverture_inscriptions?: Date | null;

  @ApiPropertyOptional({ example: 'Adama Sanogo' })
  @Texte({ max: 100, nullable: true, vide: true })
  intervenant?: string | null;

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

  @ApiPropertyOptional({ enum: ['public', 'membres'] })
  @Texte({ max: 20 })
  visibilite?: string;

  @ApiPropertyOptional()
  @DateHeure({ nullable: true, champFuseau: 'timezone' })
  published_at?: Date | null;

  @ApiPropertyOptional()
  @Texte({ max: 100, nullable: true })
  lieu_nom?: string | null;

  @ApiPropertyOptional()
  @Texte({ max: 255, nullable: true })
  lieu_adresse?: string | null;

  @ApiPropertyOptional()
  @Decimal({ nullable: true })
  lieu_lat?: number | null;

  @ApiPropertyOptional()
  @Decimal({ nullable: true })
  lieu_lng?: number | null;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Affiche (facultative ; vide = retirer)',
  })
  @ChampFichier()
  media?: unknown;
}

export class ModifierEvenementDto extends Partiel(CreerEvenementDto) {}

// ------------------------------------------------------------- inscriptions

/** Membre connecté : `{evenement}` seul. Visiteur : `{evenement, nom_complet, email, telephone?}`. */
export class CreerInscriptionDto {
  @ApiProperty()
  @Reference({ requis: true })
  evenement: number;

  @ApiPropertyOptional()
  @Texte({ max: 120, nullable: true })
  nom_complet?: string | null;

  @ApiPropertyOptional()
  @Email({ nullable: true })
  email?: string | null;

  @ApiPropertyOptional()
  @Texte({ max: 30, nullable: true })
  telephone?: string | null;
}

export class ModifierInscriptionDto extends Partiel(CreerInscriptionDto) {}

/** Pointage à l'entrée : code lu dans le QR du billet (ou saisi à la main). */
export class PointerDto {
  @ApiProperty({ example: 'K7M2QX4PRT' })
  @Texte({ requis: true, max: 40 })
  code: string;

  @ApiPropertyOptional({ description: "Refuse le billet d'un autre événement" })
  @Reference({ nullable: true })
  evenement?: number | null;
}

export class PresenceDto {
  @ApiProperty({
    enum: ['present', 'absent'],
    nullable: true,
    description: 'null = pas encore pointé',
  })
  @Choix(['present', 'absent'], { requis: true, nullable: true })
  presence: string | null;
}
