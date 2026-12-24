import { Injectable } from '@nestjs/common';
import { AppConfig } from 'src/config/app-config.service';
import { PrismaService } from 'src/core/prisma/prisma.service';
import type { Parametres } from 'src/generated/prisma/client';
import { ErreurChamps } from 'src/shared/errors';
import { ModifierParametresDto } from './dto/parametres.dto';

const jour = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);

/**
 * Réglages de l'association (une seule ligne en base), lus par les autres modules :
 * mot de passe initial, préfixe du matricule, notifications automatiques, durée des sessions…
 * Gardés en mémoire quelques secondes pour ne pas relire la base à chaque requête.
 */
@Injectable()
export class ParametresService {
  private cache: { valeur: Parametres; expire: number } | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
  ) {}

  async lire(): Promise<Parametres> {
    if (this.cache && this.cache.expire > Date.now()) return this.cache.valeur;
    const valeur = await this.prisma.parametres.upsert({
      where: { id: 1 },
      create: { id: 1 },
      update: {},
    });
    this.cache = { valeur, expire: Date.now() + 5_000 };
    return valeur;
  }

  /** Mot de passe donné aux nouveaux comptes et après une réinitialisation. */
  async motDePasseInitial(): Promise<string> {
    return (
      (await this.lire()).motDePasseInitial ||
      this.config.comptes.motDePasseParDefaut
    );
  }

  /** Les nouveaux comptes doivent-ils changer leur mot de passe à la première connexion ? */
  async changementObligatoire(): Promise<boolean> {
    return (await this.lire()).changementMotDePasse;
  }

  versApi(p: Parametres) {
    return {
      nom_complet: p.nomComplet,
      sigle: p.sigle,
      email_contact: p.emailContact,
      telephone: p.telephone,
      adresse: p.adresse,
      facebook: p.facebook,
      whatsapp: p.whatsapp,
      nom_president: p.nomPresident,
      adhesions_ouvertes: p.adhesionsOuvertes,
      validation_demandes: p.validationDemandes,
      changement_mot_de_passe: p.changementMotDePasse,
      mot_de_passe_initial:
        p.motDePasseInitial || this.config.comptes.motDePasseParDefaut,
      notif_evenement: p.notifEvenement,
      notif_actualite: p.notifActualite,
      rappel_avant_evenement: p.rappelAvantEvenement,
      rappel_du_jour: p.rappelDuJour,
      heure_rappel_du_jour: p.heureRappelDuJour,
      annee_universitaire: p.anneeUniversitaire,
      rentree: jour(p.rentree),
      fin_annee: jour(p.finAnnee),
      duree_session_jours: p.dureeSessionJours,
      tentatives_max: p.tentativesMax,
      duree_blocage_minutes: p.dureeBlocageMinutes,
      alerte_connexion: p.alerteConnexion,
      updated_at: p.updatedAt,
    };
  }

  /** Ce que le site public peut lire : coordonnées, ouverture des adhésions, mentions de la carte de membre. */
  async publics() {
    const p = await this.lire();
    return {
      nom_complet: p.nomComplet,
      sigle: p.sigle,
      email_contact: p.emailContact,
      telephone: p.telephone,
      adresse: p.adresse,
      facebook: p.facebook,
      whatsapp: p.whatsapp,
      adhesions_ouvertes: p.adhesionsOuvertes,
      nom_president: p.nomPresident,
      annee_universitaire: p.anneeUniversitaire,
    };
  }

  async detail() {
    return this.versApi(await this.lire());
  }

  async modifier(dto: ModifierParametresDto) {
    if (dto.mot_de_passe_initial) {
      // Mot de passe provisoire, changé à la première connexion : seule la longueur compte
      // (« Etudiant123 », refusé comme mot de passe personnel, reste permis ici).
      if (dto.mot_de_passe_initial.length < 8)
        throw new ErreurChamps({
          mot_de_passe_initial:
            'Le mot de passe initial doit contenir au moins 8 caractères.',
        });
    }
    if (dto.rentree && dto.fin_annee && dto.fin_annee <= dto.rentree)
      throw new ErreurChamps({
        fin_annee: "La fin d'année doit venir après la rentrée.",
      });
    const date = (v: string | null | undefined) =>
      v === undefined ? undefined : v ? new Date(`${v}T00:00:00Z`) : null;
    const valeur = await this.prisma.parametres.upsert({
      where: { id: 1 },
      create: { id: 1 },
      update: {
        nomComplet: dto.nom_complet,
        sigle: dto.sigle,
        emailContact:
          dto.email_contact === undefined
            ? undefined
            : dto.email_contact?.toLowerCase() || null,
        telephone: dto.telephone,
        adresse: dto.adresse,
        facebook: dto.facebook,
        whatsapp: dto.whatsapp,
        nomPresident: dto.nom_president === '' ? null : dto.nom_president,
        adhesionsOuvertes: dto.adhesions_ouvertes,
        validationDemandes: dto.validation_demandes,
        changementMotDePasse: dto.changement_mot_de_passe,
        motDePasseInitial: dto.mot_de_passe_initial,
        notifEvenement: dto.notif_evenement,
        notifActualite: dto.notif_actualite,
        rappelAvantEvenement: dto.rappel_avant_evenement,
        rappelDuJour: dto.rappel_du_jour,
        heureRappelDuJour: dto.heure_rappel_du_jour,
        anneeUniversitaire: dto.annee_universitaire,
        rentree: date(dto.rentree),
        finAnnee: date(dto.fin_annee),
        dureeSessionJours: dto.duree_session_jours,
        tentativesMax: dto.tentatives_max,
        dureeBlocageMinutes: dto.duree_blocage_minutes,
        alerteConnexion: dto.alerte_connexion,
      },
    });
    this.cache = null;
    return this.versApi(valeur);
  }

  /** Ferme toutes les sessions : plus aucun jeton de rafraîchissement n'est accepté. */
  async deconnecterTout() {
    const { count } = await this.prisma.jetonRafraichissement.updateMany({
      where: { revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return {
      message: `${count} session(s) fermée(s) : chacun devra se reconnecter.`,
      sessions: count,
    };
  }
}
