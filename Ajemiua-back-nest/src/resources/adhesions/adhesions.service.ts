import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/core/prisma/prisma.service';
import type { DemandeAdhesion, Utilisateur } from 'src/generated/prisma/client';
import { nomAffiche } from 'src/resources/commun/etat-contenu';
import { MembresService } from 'src/resources/membres/membres.service';
import { ParametresService } from 'src/resources/parametres/parametres.service';
import { ErreurChamps, introuvable, requeteInvalide } from 'src/shared/errors';
import { iso } from 'src/shared/utils/temps';
import { CreerDemandeDto } from './dto/adhesion.dto';

type DemandeComplete = DemandeAdhesion & {
  utilisateur: Utilisateur | null;
  traitePar: Utilisateur | null;
};
const AVEC = { utilisateur: true, traitePar: true };
const STATUTS = ['en_attente', 'validee', 'refusee'];

/** Demandes d'adhésion : envoyées par le site public, validées ou refusées par le bureau. */
@Injectable()
export class AdhesionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly membres: MembresService,
    private readonly parametres: ParametresService,
  ) {}

  private versApi(d: DemandeComplete) {
    return {
      id: d.id,
      nom: d.nom,
      prenom: d.prenom,
      telephone: d.telephone,
      email: d.email,
      filiere: d.filiere,
      niveau: d.niveau,
      genre: d.genre,
      statut: d.statut,
      motif_refus: d.motifRefus,
      membre: d.utilisateurId,
      matricule: d.utilisateur?.matricule ?? null,
      traite_par: d.traitePar ? nomAffiche(d.traitePar) : null,
      traite_le: iso(d.traiteLe),
      created_at: iso(d.createdAt),
    };
  }

  private async trouver(id: number): Promise<DemandeComplete> {
    const d = await this.prisma.demandeAdhesion.findUnique({
      where: { id },
      include: AVEC,
    });
    if (!d) throw introuvable();
    return d;
  }

  async lister(statut?: string) {
    const liste = await this.prisma.demandeAdhesion.findMany({
      where: statut && STATUTS.includes(statut) ? { statut } : {},
      orderBy: { createdAt: 'desc' },
      include: AVEC,
    });
    return liste.map((d) => this.versApi(d));
  }

  /** Envoi public. Si la validation est désactivée dans les paramètres, le compte est créé aussitôt. */
  async envoyer(dto: CreerDemandeDto) {
    const reglages = await this.parametres.lire();
    if (!reglages.adhesionsOuvertes)
      throw requeteInvalide(
        "Les demandes d'adhésion en ligne sont fermées pour le moment.",
      );
    if (!dto.consentement)
      throw new ErreurChamps({
        consentement: 'Ton accord est nécessaire pour envoyer la demande.',
      });
    const telephone = dto.telephone.replace(/[\s.\-()]/g, '');
    if (!/^\+?\d{8,14}$/.test(telephone))
      throw new ErreurChamps({
        telephone: 'Saisis un numéro de téléphone valide.',
      });
    const email = dto.email?.toLowerCase() || null;

    if (
      await this.prisma.demandeAdhesion.findFirst({
        where: { telephone, statut: 'en_attente' },
      })
    )
      throw requeteInvalide(
        'Une demande est déjà en attente pour ce numéro. Le bureau va te répondre.',
      );
    if (
      await this.prisma.utilisateur.findFirst({
        where: { OR: [{ telephone }, ...(email ? [{ email }] : [])] },
      })
    )
      throw requeteInvalide(
        'Un compte existe déjà avec ce numéro ou cet e-mail. Connecte-toi, ou contacte le bureau.',
      );

    const demande = await this.prisma.demandeAdhesion.create({
      data: {
        nom: dto.nom,
        prenom: dto.prenom,
        telephone,
        email,
        filiere: dto.filiere,
        niveau: dto.niveau ?? null,
        genre: dto.genre,
      },
    });
    if (reglages.validationDemandes)
      return {
        statut: 'en_attente',
        message: 'Demande envoyée. Le bureau la vérifie et te répond.',
      };
    const { credentials } = await this.accepter(demande.id, null);
    return {
      statut: 'validee',
      message: 'Ton compte est créé.',
      credentials,
    };
  }

  valider(id: number, acteurId: number) {
    return this.accepter(id, acteurId);
  }

  /** Réserve la demande puis crée le compte ; la demande redevient « en attente » si la création échoue. */
  private async accepter(id: number, acteurId: number | null) {
    const d = await this.trouver(id);
    await this.cloturer(id, 'validee', acteurId);
    let compte: Awaited<ReturnType<MembresService['creer']>>;
    try {
      compte = await this.membres.creer({
        nom: d.nom,
        prenom: d.prenom,
        telephone: d.telephone,
        email: d.email,
        filiere: d.filiere,
        niveau: d.niveau,
        genre: d.genre,
      });
    } catch (e) {
      await this.prisma.demandeAdhesion.update({
        where: { id },
        data: { statut: 'en_attente', traiteParId: null, traiteLe: null },
      });
      throw e;
    }
    await this.prisma.demandeAdhesion.update({
      where: { id },
      data: { utilisateurId: Number(compte.user.id) },
    });
    return {
      demande: this.versApi(await this.trouver(id)),
      credentials: compte.credentials,
    };
  }

  async refuser(id: number, motif: string | null, acteurId: number) {
    await this.trouver(id);
    await this.cloturer(id, 'refusee', acteurId, motif);
    return this.versApi(await this.trouver(id));
  }

  /** Une seule personne peut traiter une demande (deux clics simultanés : le second est refusé). */
  private async cloturer(
    id: number,
    statut: string,
    traiteParId: number | null,
    motifRefus: string | null = null,
  ) {
    const { count } = await this.prisma.demandeAdhesion.updateMany({
      where: { id, statut: 'en_attente' },
      data: { statut, motifRefus, traiteParId, traiteLe: new Date() },
    });
    if (!count) throw requeteInvalide('Cette demande a déjà été traitée.');
  }
}
