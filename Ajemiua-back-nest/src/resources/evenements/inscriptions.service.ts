import { Injectable } from '@nestjs/common';
import { randomInt } from 'crypto';
import type { AuthenticatedUser } from 'src/auth/types/authenticated-user';
import { PrismaService } from 'src/core/prisma/prisma.service';
import type {
  InscriptionEvenement,
  Prisma,
  Utilisateur,
} from 'src/generated/prisma/client';
import {
  evenementVisible,
  nomAffiche,
} from 'src/resources/commun/etat-contenu';
import { ErreurChamps, introuvable, requeteInvalide } from 'src/shared/errors';
import { num, numOuNull } from 'src/shared/utils/id';
import { iso } from 'src/shared/utils/temps';
import {
  CreerInscriptionDto,
  ModifierInscriptionDto,
  PointerDto,
} from './dto/evenement.dto';

type InscriptionComplete = InscriptionEvenement & {
  utilisateur: Utilisateur | null;
};
const inexistant = (id: number) =>
  `Clé primaire "${id}" non valide - l'objet n'existe pas.`;

/** Code du billet : 10 caractères sans lettres ni chiffres ambigus (0/O, 1/I/L). */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const codeBillet = () =>
  Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join(
    '',
  );

@Injectable()
export class InscriptionsService {
  constructor(private readonly prisma: PrismaService) {}

  private versApi(i: InscriptionComplete) {
    const u = i.utilisateur;
    return {
      id: num(i.id),
      user_display: u ? nomAffiche(u) : '',
      user_matricule: u?.matricule || '',
      user_telephone: u?.telephone || '',
      evenement: num(i.evenementId),
      user: numOuNull(i.utilisateurId),
      nom_complet: i.nomComplet,
      email: i.email,
      telephone: i.telephone,
      statut: i.statut,
      code: i.code,
      presence: i.presence,
      pointe_le: iso(i.pointeLe),
      created_at: iso(i.createdAt),
      updated_at: iso(i.updatedAt),
    };
  }

  private async liste(
    where: Prisma.InscriptionEvenementWhereInput,
    orderBy: Prisma.InscriptionEvenementOrderByWithRelationInput,
  ) {
    return (
      await this.prisma.inscriptionEvenement.findMany({
        where,
        orderBy,
        include: { utilisateur: true },
      })
    ).map((i) => this.versApi(i));
  }

  private async trouver(id: number) {
    const i = await this.prisma.inscriptionEvenement.findUnique({
      where: { id },
      include: { utilisateur: true },
    });
    if (!i) throw introuvable();
    return i;
  }

  /** Inscrits (tous, ou ceux d'un événement : `?evenement=<id>`). */
  lister(evenement?: string) {
    const where = evenement
      ? {
          evenementId: /^\d{1,9}$/.test(evenement) ? Number(evenement) : -1,
        }
      : {};
    return this.liste(where, { id: 'asc' });
  }

  /** Inscriptions du membre connecté, les plus récentes d'abord. */
  miennes(user: AuthenticatedUser) {
    return this.liste(
      { utilisateurId: user.utilisateur.id },
      { createdAt: 'desc' },
    );
  }

  async detail(id: number) {
    return this.versApi(await this.trouver(id));
  }

  async inscrire(dto: CreerInscriptionDto, user: AuthenticatedUser | null) {
    const evenement = await this.prisma.evenement.findUnique({
      where: { id: Number(dto.evenement) },
    });
    if (!evenement)
      throw new ErreurChamps({ evenement: inexistant(dto.evenement) });
    if (!evenementVisible(evenement) || !evenement.inscriptionsOuvertes)
      throw requeteInvalide(
        'Les inscriptions sont fermées pour cet événement.',
      );
    if (evenement.modeInscription === 'libre')
      throw requeteInvalide(
        "Entrée libre : pas besoin de s'inscrire à cet événement.",
      );
    if (
      evenement.ouvertureInscriptions &&
      evenement.ouvertureInscriptions > new Date()
    )
      throw requeteInvalide(
        `Les inscriptions ouvrent le ${evenement.ouvertureInscriptions.toLocaleString(
          'fr-FR',
          {
            timeZone: evenement.timezone || 'Africa/Abidjan',
            day: 'numeric',
            month: 'long',
            hour: '2-digit',
            minute: '2-digit',
          },
        )}.`,
      );
    if (
      evenement.places !== null &&
      (await this.prisma.inscriptionEvenement.count({
        where: { evenementId: evenement.id },
      })) >= evenement.places
    )
      throw requeteInvalide("Il n'y a plus de place pour cet événement.");

    let donnees: Prisma.InscriptionEvenementUncheckedCreateInput;
    if (user) {
      if (dto.email || dto.nom_complet || dto.telephone) {
        throw new ErreurChamps({
          non_field_errors:
            "Ne pas fournir email/nom/téléphone quand l'utilisateur est connecté.",
        });
      }
      const deja = await this.prisma.inscriptionEvenement.findFirst({
        where: {
          evenementId: evenement.id,
          utilisateurId: user.utilisateur.id,
        },
      });
      if (deja)
        throw requeteInvalide('Vous êtes déjà inscrit à cet événement.');
      donnees = {
        evenementId: evenement.id,
        utilisateurId: user.utilisateur.id,
      };
    } else {
      if (!dto.email || !dto.nom_complet)
        throw new ErreurChamps({ email: 'Requis', nom_complet: 'Requis' });
      const deja = await this.prisma.inscriptionEvenement.findFirst({
        where: {
          evenementId: evenement.id,
          utilisateurId: null,
          email: { equals: dto.email, mode: 'insensitive' },
        },
      });
      if (deja)
        throw requeteInvalide(
          'Cette adresse e-mail est déjà inscrite à cet événement.',
        );
      donnees = {
        evenementId: evenement.id,
        nomComplet: dto.nom_complet,
        email: dto.email,
        telephone: dto.telephone || null,
      };
    }
    const cree = await this.prisma.inscriptionEvenement.create({
      data: { ...donnees, code: codeBillet(), statut: 'confirmee' },
      include: { utilisateur: true },
    });
    return this.versApi(cree);
  }

  async modifier(id: number, dto: ModifierInscriptionDto) {
    await this.trouver(id);
    if (
      dto.evenement !== undefined &&
      !(await this.prisma.evenement.findUnique({
        where: { id: Number(dto.evenement) },
      }))
    ) {
      throw new ErreurChamps({ evenement: inexistant(dto.evenement) });
    }
    const modifiee = await this.prisma.inscriptionEvenement.update({
      where: { id },
      data: {
        evenementId:
          dto.evenement !== undefined ? Number(dto.evenement) : undefined,
        nomComplet: dto.nom_complet,
        email: dto.email,
        telephone: dto.telephone,
      },
      include: { utilisateur: true },
    });
    return this.versApi(modifiee);
  }

  /**
   * Pointage à l'entrée avec le code du billet, ou avec le QR de la carte de membre (son matricule) :
   * il faut alors préciser l'événement, et le membre doit y être inscrit.
   * Un billet déjà pointé est signalé, pas refusé.
   */
  async pointer(dto: PointerDto, acteurId: number) {
    const code = dto.code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    let i = await this.prisma.inscriptionEvenement.findUnique({
      where: { code },
      include: { evenement: { select: { titre: true } } },
    });
    if (!i) {
      const membre = await this.prisma.utilisateur.findUnique({
        where: { matricule: dto.code.trim().toUpperCase() },
        select: { id: true },
      });
      if (membre) {
        if (!dto.evenement)
          throw requeteInvalide(
            "Carte de membre : choisis d'abord l'événement à pointer.",
          );
        i = await this.prisma.inscriptionEvenement.findFirst({
          where: {
            utilisateurId: membre.id,
            evenementId: Number(dto.evenement),
          },
          include: { evenement: { select: { titre: true } } },
        });
        if (!i)
          throw introuvable("Ce membre n'est pas inscrit à cet événement.");
      }
    }
    if (!i) throw introuvable('Billet inconnu.');
    if (dto.evenement && Number(dto.evenement) !== i.evenementId)
      throw requeteInvalide(
        `Ce billet est pour un autre événement : « ${i.evenement.titre} ».`,
      );
    const { count } = await this.prisma.inscriptionEvenement.updateMany({
      where: { id: i.id, OR: [{ presence: null }, { presence: 'absent' }] },
      data: {
        presence: 'present',
        pointeLe: new Date(),
        pointeParId: acteurId,
      },
    });
    return {
      deja_pointe: count === 0,
      inscription: this.versApi(await this.trouver(i.id)),
    };
  }

  /** Correction à la main dans la liste des inscrits. */
  async marquer(id: number, presence: string | null, acteurId: number) {
    await this.trouver(id);
    const i = await this.prisma.inscriptionEvenement.update({
      where: { id },
      data: {
        presence,
        pointeLe: presence ? new Date() : null,
        pointeParId: presence ? acteurId : null,
      },
      include: { utilisateur: true },
    });
    return this.versApi(i);
  }

  async supprimer(id: number) {
    await this.trouver(id);
    await this.prisma.inscriptionEvenement.delete({ where: { id } });
  }
}
