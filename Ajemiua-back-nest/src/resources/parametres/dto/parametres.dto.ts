import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  Booleen,
  DateJour,
  Email,
  Entier,
  Heure,
  Texte,
} from 'src/shared/validation/regles';

/** Modification des paramètres : chaque champ est facultatif (PATCH). */
export class ModifierParametresDto {
  // Association
  @ApiPropertyOptional() @Texte({ max: 150 }) nom_complet?: string;
  @ApiPropertyOptional() @Texte({ max: 20 }) sigle?: string;
  @ApiPropertyOptional() @Email({ nullable: true }) email_contact?:
    string | null;
  @ApiPropertyOptional()
  @Texte({ max: 30, nullable: true })
  telephone?: string | null;
  @ApiPropertyOptional()
  @Texte({ max: 255, nullable: true })
  adresse?: string | null;
  @ApiPropertyOptional()
  @Texte({ max: 255, nullable: true })
  facebook?: string | null;
  @ApiPropertyOptional()
  @Texte({ max: 255, nullable: true })
  whatsapp?: string | null;
  @ApiPropertyOptional({ description: 'Signature des cartes de membre' })
  @Texte({ max: 60, nullable: true, vide: true })
  nom_president?: string | null;

  // Adhésions
  @ApiPropertyOptional() @Booleen() adhesions_ouvertes?: boolean;
  @ApiPropertyOptional() @Booleen() validation_demandes?: boolean;
  @ApiPropertyOptional() @Booleen() changement_mot_de_passe?: boolean;
  @ApiPropertyOptional()
  @Texte({ max: 64, nullable: true })
  mot_de_passe_initial?: string | null;

  // Notifications
  @ApiPropertyOptional() @Booleen() notif_evenement?: boolean;
  @ApiPropertyOptional() @Booleen() notif_actualite?: boolean;
  @ApiPropertyOptional() @Booleen() rappel_avant_evenement?: boolean;
  @ApiPropertyOptional() @Booleen() rappel_du_jour?: boolean;
  @ApiPropertyOptional() @Heure() heure_rappel_du_jour?: string;

  // Année universitaire
  @ApiPropertyOptional()
  @Texte({ max: 9, nullable: true })
  annee_universitaire?: string | null;
  @ApiPropertyOptional() @DateJour({ nullable: true }) rentree?: string | null;
  @ApiPropertyOptional() @DateJour({ nullable: true }) fin_annee?:
    string | null;

  // Sécurité
  @ApiPropertyOptional()
  @Entier({ min: 1, max: 90 })
  duree_session_jours?: number;
  @ApiPropertyOptional() @Entier({ min: 3, max: 10 }) tentatives_max?: number;
  @ApiPropertyOptional()
  @Entier({ min: 1, max: 1440 })
  duree_blocage_minutes?: number;
  @ApiPropertyOptional() @Booleen() alerte_connexion?: boolean;
}
