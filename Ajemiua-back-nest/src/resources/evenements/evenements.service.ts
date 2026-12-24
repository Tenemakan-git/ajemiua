import { Injectable } from '@nestjs/common';
import { AuthenticatedUser, peut } from 'src/auth/types/authenticated-user';
import { PrismaService } from 'src/core/prisma/prisma.service';
import type { Evenement, EvenementPdf } from 'src/generated/prisma/client';
import {
  ErreursFormulaire,
  Fichiers,
  verifierImage,
  verifierRessourceJointe,
} from 'src/infrastructure/storage/fichiers';
import {
  enAttenteDePublication,
  evenementTermine,
  evenementVisible,
  statutEffectif,
} from 'src/resources/commun/etat-contenu';
import { estEfface } from 'src/resources/commun/formulaire-multipart';
import {
  PiecesJointesService,
  TableDocuments,
} from 'src/resources/commun/pieces-jointes.service';
import { PermissionCodes } from 'src/shared/constants/permission-codes';
import { AnnoncesService } from 'src/resources/publication/annonces.service';
import { introuvable } from 'src/shared/errors';
import { num, numOuNull } from 'src/shared/utils/id';
import {
  decimal,
  fuseauValide,
  iso,
  jour,
  versJour,
} from 'src/shared/utils/temps';
import { CreerEvenementDto, ModifierEvenementDto } from './dto/evenement.dto';

type EvenementComplet = Evenement & {
  pdfs: EvenementPdf[];
  _count: { inscriptions: number };
};
const AVEC = {
  pdfs: { orderBy: { id: 'asc' as const } },
  _count: { select: { inscriptions: true } },
};

@Injectable()
export class EvenementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pieces: PiecesJointesService,
    private readonly annonces: AnnoncesService,
  ) {}

  private readonly documents: TableDocuments = {
    lister: (evenementId) =>
      this.prisma.evenementPdf.findMany({ where: { evenementId } }),
    supprimerTout: (evenementId) =>
      this.prisma.evenementPdf.deleteMany({ where: { evenementId } }),
    ajouter: (evenementId, fichier) =>
      this.prisma.evenementPdf.create({ data: { evenementId, fichier } }),
  };

  private versApi(e: EvenementComplet) {
    const s = this.pieces.stockage;
    return {
      id: num(e.id),
      inscriptions_count: e._count.inscriptions,
      pdfs: this.pieces.documentsApi(e.pdfs, (p) => ({
        evenement: num(p.evenementId),
      })),
      fichier_resource_url: e.fichierResource
        ? s.urlDocument(e.fichierResource)
        : '',
      titre: e.titre,
      description: e.description,
      date: jour(e.date),
      date_debut: iso(e.dateDebut),
      date_fin: iso(e.dateFin),
      timezone: e.timezone,
      media: s.url(e.media, 'image'),
      type: e.type,
      type_resource: e.typeResource,
      lien_resource: e.lienResource,
      fichier_resource: s.url(e.fichierResource, 'raw'),
      statut: statutEffectif(e),
      visibilite: e.visibilite,
      places: e.places,
      places_restantes:
        e.places === null
          ? null
          : Math.max(0, e.places - e._count.inscriptions),
      inscriptions_ouvertes: e.inscriptionsOuvertes,
      mode_inscription: e.modeInscription,
      ouverture_inscriptions: iso(e.ouvertureInscriptions),
      intervenant: e.intervenant,
      programme_le: iso(e.programmeLe),
      published_at: iso(e.publishedAt),
      lieu_nom: e.lieuNom,
      lieu_adresse: e.lieuAdresse,
      lieu_lat: decimal(e.lieuLat),
      lieu_lng: decimal(e.lieuLng),
      created_at: iso(e.createdAt),
      updated_at: iso(e.updatedAt),
      user: numOuNull(e.utilisateurId),
    };
  }

  private async trouver(id: number): Promise<EvenementComplet> {
    const e = await this.prisma.evenement.findUnique({
      where: { id },
      include: AVEC,
    });
    if (!e) throw introuvable();
    return e;
  }

  /** Le bureau (events:read) voit tout ; le public seulement les événements actifs, publics et à venir. */
  async lister(user: AuthenticatedUser | null) {
    let liste = await this.prisma.evenement.findMany({
      orderBy: { id: 'asc' },
      include: AVEC,
    });
    if (!peut(user, PermissionCodes.events.read))
      liste = liste.filter(evenementVisible);
    return liste.map((e) => this.versApi(e));
  }

  async detail(id: number, user: AuthenticatedUser | null) {
    const e = await this.trouver(id);
    if (!peut(user, PermissionCodes.events.read) && !evenementVisible(e))
      throw introuvable();
    return this.versApi(e);
  }

  async creer(dto: CreerEvenementDto, fichiers: Fichiers, auteurId: number) {
    const id = await this.enregistrer(null, dto, fichiers, auteurId);
    const e = await this.trouver(id);
    await this.suivreAnnonce(null, e, dto.notifier);
    return this.versApi(e);
  }

  async modifier(id: number, dto: ModifierEvenementDto, fichiers: Fichiers) {
    const avant = await this.trouver(id);
    await this.enregistrer(avant, dto, fichiers);
    const e = await this.trouver(id);
    await this.suivreAnnonce(avant, e, dto.notifier);
    return this.versApi(e);
  }

  private enLigne(e: Evenement) {
    return e.statut === 'active' && !enAttenteDePublication(e);
  }

  /** À la mise en ligne : annonce tout de suite, ou à l'heure programmée (PlanificateurService). */
  private async suivreAnnonce(
    avant: Evenement | null,
    e: Evenement,
    notifier?: boolean,
  ) {
    const dejaEnLigne =
      !!avant && avant.statut !== 'brouillon' && !enAttenteDePublication(avant);
    if (e.statut !== 'active' || dejaEnLigne) return;
    if (notifier !== undefined && e.annonceFaite !== !notifier)
      await this.prisma.evenement.update({
        where: { id: e.id },
        data: { annonceFaite: !notifier },
      });
    if (notifier !== false && this.enLigne(e)) await this.annonces.evenement(e);
  }

  private async enregistrer(
    actuel: Evenement | null,
    dto: ModifierEvenementDto,
    fichiers: Fichiers,
    auteurId?: number,
  ): Promise<number> {
    const erreurs = new ErreursFormulaire();
    if (dto.timezone && !fuseauValide(dto.timezone))
      erreurs.ajouter('timezone', 'Fuseau horaire inconnu.');
    const image = fichiers.un('media');
    verifierImage(erreurs, 'media', image);
    verifierRessourceJointe(
      erreurs,
      dto.type_resource,
      dto.lien_resource,
      fichiers,
    );
    erreurs.leverSiErreurs();

    const media = await this.pieces.remplacer(
      image,
      estEfface(dto.media),
      'media_evenement',
      'image',
    );
    const fichierSeul = fichiers.un('fichier_resource');
    let fichierResource: string | null | undefined = fichierSeul
      ? await this.pieces.stockage.enregistrer(
          fichierSeul,
          'resource_evenement',
          'raw',
        )
      : undefined;
    const typeResource =
      dto.type_resource !== undefined
        ? dto.type_resource
        : (actuel?.typeResource ?? null);
    if (
      typeResource === 'lien' &&
      dto.type_resource !== undefined &&
      (fichierResource ?? actuel?.fichierResource)
    ) {
      fichierResource = null;
    }

    const donnees = {
      titre: dto.titre,
      description: dto.description,
      date: dto.date ? versJour(dto.date) : undefined,
      dateDebut: dto.date_debut,
      dateFin: dto.date_fin,
      timezone: dto.timezone,
      type: dto.type,
      typeResource: dto.type_resource,
      lienResource: dto.lien_resource,
      statut: dto.statut,
      visibilite: dto.visibilite,
      places: dto.places,
      inscriptionsOuvertes: dto.inscriptions_ouvertes,
      modeInscription: dto.mode_inscription,
      ouvertureInscriptions: dto.ouverture_inscriptions,
      intervenant: dto.intervenant === '' ? null : dto.intervenant,
      publishedAt: dto.published_at,
      programmeLe: dto.programme_le,
      // Nouvelle heure de début : le rappel « 1 h avant » est à renvoyer
      rappelEnvoye:
        actuel &&
        dto.date_debut !== undefined &&
        dto.date_debut?.getTime() !== actuel.dateDebut?.getTime()
          ? false
          : undefined,
      lieuNom: dto.lieu_nom,
      lieuAdresse: dto.lieu_adresse,
      lieuLat: dto.lieu_lat,
      lieuLng: dto.lieu_lng,
      media,
      fichierResource,
    };

    // Date de publication posée au premier passage en « active »
    const statutFinal = donnees.statut ?? actuel?.statut ?? 'active';
    if (
      statutFinal === 'active' &&
      donnees.publishedAt === undefined &&
      !actuel?.publishedAt
    )
      donnees.publishedAt =
        dto.programme_le ?? actuel?.programmeLe ?? new Date();

    // Un événement remis dans le futur redevient actif s'il avait été archivé automatiquement
    if (
      actuel &&
      dto.statut === undefined &&
      actuel.statut === 'archive' &&
      (dto.date || dto.date_debut !== undefined || dto.date_fin !== undefined)
    ) {
      const dates = {
        date: donnees.date ?? actuel.date,
        dateDebut:
          donnees.dateDebut !== undefined
            ? donnees.dateDebut
            : actuel.dateDebut,
        dateFin:
          donnees.dateFin !== undefined ? donnees.dateFin : actuel.dateFin,
      };
      if (!evenementTermine(dates)) donnees.statut = 'active';
    }

    const enregistre = actuel
      ? await this.prisma.evenement.update({
          where: { id: actuel.id },
          data: donnees,
        })
      : await this.prisma.evenement.create({
          data: {
            ...donnees,
            titre: dto.titre!,
            description: dto.description!,
            date: versJour(dto.date!),
            type: dto.type!,
            utilisateurId: auteurId,
          },
        });

    await this.pieces.nettoyer(actuel?.media, enregistre.media, 'image');
    await this.pieces.nettoyer(
      actuel?.fichierResource,
      enregistre.fichierResource,
      'raw',
    );
    await this.pieces.synchroniserRessourceJointe(
      this.documents,
      enregistre.id,
      enregistre.typeResource,
      fichiers,
      'resource_evenement',
    );
    return enregistre.id;
  }

  async supprimer(id: number) {
    const e = await this.trouver(id);
    await this.prisma.$transaction([
      this.prisma.evenementPdf.deleteMany({ where: { evenementId: id } }),
      this.prisma.inscriptionEvenement.deleteMany({
        where: { evenementId: id },
      }),
      this.prisma.evenement.delete({ where: { id } }),
    ]);
    await this.pieces.supprimerFichiers([
      { nom: e.media, genre: 'image' },
      { nom: e.fichierResource, genre: 'raw' },
      ...e.pdfs.map((p) => ({ nom: p.fichier, genre: 'raw' as const })),
    ]);
  }
}
