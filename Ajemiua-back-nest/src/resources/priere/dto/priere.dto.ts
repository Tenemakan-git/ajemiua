import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Booleen,
  Choix,
  DateJour,
  Decimal,
  Entier,
  Heure,
  ListeJson,
  Partiel,
  Texte,
  Url,
} from 'src/shared/validation/regles';

export class CreerHorairesDto {
  @ApiPropertyOptional({ example: 'Abidjan' })
  @Texte({ max: 120 })
  city?: string;

  @ApiPropertyOptional({ example: "Côte d'Ivoire" })
  @Texte({ max: 120 })
  country?: string;

  @ApiPropertyOptional({ example: 'Africa/Abidjan' })
  @Texte({ max: 64 })
  timezone?: string;

  @ApiProperty({
    example: '2026-12-18',
    description: 'Date à partir de laquelle ces horaires s’appliquent',
  })
  @DateJour({ requis: true })
  effective_date: string;

  @ApiProperty({ example: '05:10' })
  @Heure({ requis: true })
  fajr: string;

  @ApiProperty({ example: '12:30' })
  @Heure({ requis: true })
  dhuhr: string;

  @ApiProperty({ example: '15:50' })
  @Heure({ requis: true })
  asr: string;

  @ApiProperty({ example: '18:25' })
  @Heure({ requis: true })
  maghrib: string;

  @ApiProperty({ example: '19:40' })
  @Heure({ requis: true })
  isha: string;

  @ApiPropertyOptional({ example: '05:25', description: 'Iqama du Fajr' })
  @Heure({ nullable: true })
  fajr_iqama?: string | null;

  @ApiPropertyOptional({ example: '12:45' })
  @Heure({ nullable: true })
  dhuhr_iqama?: string | null;

  @ApiPropertyOptional({ example: '16:00' })
  @Heure({ nullable: true })
  asr_iqama?: string | null;

  @ApiPropertyOptional({ example: '18:30' })
  @Heure({ nullable: true })
  maghrib_iqama?: string | null;

  @ApiPropertyOptional({ example: '19:50' })
  @Heure({ nullable: true })
  isha_iqama?: string | null;

  @ApiPropertyOptional({
    example: '13:15',
    description: "Prière du vendredi (Jumu'a)",
  })
  @Heure({ nullable: true })
  jumua?: string | null;

  @ApiPropertyOptional({
    type: [String],
    example: ['fajr', 'dhuhr', 'asr', 'maghrib'],
    description: "Prières pour lesquelles l'adhan est joué sur le site",
  })
  @ListeJson()
  adhan_prieres?: unknown[];

  @ApiPropertyOptional({
    enum: ['mwl', 'egypte', 'umm_al_qura'],
    description: 'Méthode de calcul des heures proposées (défaut : mwl)',
  })
  @Choix(['mwl', 'egypte', 'umm_al_qura'])
  methode_calcul?: string;

  @ApiPropertyOptional()
  @Booleen()
  is_active?: boolean;
}
export class ModifierHorairesDto extends Partiel(CreerHorairesDto) {}

export class CreerEspaceDto {
  @ApiProperty()
  @Texte({ requis: true, max: 150 })
  name: string;

  @ApiProperty()
  @Texte({ requis: true, max: 150 })
  campus: string;

  @ApiProperty()
  @Texte({ requis: true, max: 255 })
  location: string;

  @ApiPropertyOptional()
  @Texte({ vide: true })
  description?: string;

  @ApiPropertyOptional()
  @Entier({ nullable: true, min: 0 })
  capacity?: number | null;

  @ApiPropertyOptional()
  @Decimal({ nullable: true })
  latitude?: number | null;

  @ApiPropertyOptional()
  @Decimal({ nullable: true })
  longitude?: number | null;

  @ApiPropertyOptional()
  @Url({ max: 500 })
  map_url?: string;

  @ApiPropertyOptional({ type: [String], description: 'Équipements (liste)' })
  @ListeJson()
  facilities?: unknown[];

  @ApiPropertyOptional({
    type: [String],
    description: 'URLs de photos (liste)',
  })
  @ListeJson()
  images?: unknown[];

  @ApiPropertyOptional()
  @Booleen()
  is_active?: boolean;
}
export class ModifierEspaceDto extends Partiel(CreerEspaceDto) {}
