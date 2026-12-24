import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/core/prisma/prisma.service';
import type {
  Actualite,
  ActualitePdf,
  Utilisateur,
} from 'src/generated/prisma/client';
import { AuthenticatedUser, peut } from 'src/auth/types/authenticated-user';
import { PermissionCodes } from 'src/shared/constants/permission-codes';
import {
  ErreursFormulaire,
  Fichiers,
  verifierImage,
  verifierRessourceJointe,
} from 'src/infrastructure/storage/fichiers';
import {
  actualiteExpiree,
  enAttenteDePublication,
  nomAffiche,
} from 'src/resources/commun/etat-contenu';
import { estEfface } from 'src/resources/commun/formulaire-multipart';
import {
  PiecesJointesService,
  TableDocuments,
} from 'src/resources/commun/pieces-jointes.service';
import { AnnoncesService } from 'src/resources/publication/annonces.service';
import { introuvable, requeteInvalide } from 'src/shared/errors';
import { num } from 'src/shared/utils/id';
import { iso, jour, versJour } from 'src/shared/utils/temps';
import { CreerActualiteDto, ModifierActualiteDto } from './dto/actualite.dto';

type ActualiteComplete = Actualite & {
  pdfs: ActualitePdf[];
  utilisateur: Utilisateur | null;
};
const AVEC = { pdfs: { orderBy: { id: 'asc' as const } }, utilisateur: true };

@Injectable()
export class ActualitesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pieces: PiecesJointesService,
    private readonly annonces: AnnoncesService,
  ) {}

  private readonly documents: TableDocuments = {
    lister: (actualiteId) =>
      this.prisma.actualitePdf.findMany({ where: { actualiteId } }),
    supprimerTout: (actualiteId) =>
      this.prisma.actualitePdf.deleteMany({ where: { actualiteId } }),
    ajouter: (actualiteId, fichier) =>
      this.prisma.actualitePdf.create({ data: { actualiteId, fichier } }),
  };

  private versApi(a: ActualiteComplete) {
    const s = this.pieces.stockage;
    return {
      id: num(a.id),
      user_display: nomAffiche(a.utilisateur),
      pdfs: this.pieces.documentsApi(a.pdfs, (p) => ({
        actualite: num(p.actualiteId),
      })),
      fichier_resource_url: a.fichierResource
        ? s.urlDocument(a.fichierResource)
        : '',
      titre: a.titre,
      contenu: a.contenu,
      media: s.url(a.media, 'image'),
      date: jour(a.date),
      type: a.type,
      duree: a.duree,
      statut: a.statut,
      programme_le: iso(a.programmeLe),
      notifiee_le: iso(a.notifieeLe),
      archived: a.archived || actualiteExpiree(a),
      created_at: iso(a.createdAt),
      type_resource: a.typeResource,
      lien_resource: a.lienResource,
      fichier_resource: s.url(a.fichierResource, 'raw'),
      user: num(a.utilisateurId),
    };
  }

  private async trouver(id: number): Promise<ActualiteComplete> {
    const a = await this.prisma.actualite.findUnique({
      where: { id },
      include: AVEC,
    });
    if (!a) throw introuvable();
    return a;
  }

  /** Le public ne voit que les actualités publiées ; le bureau (news:update) voit aussi les brouillons. */
  async lister(user: AuthenticatedUser | null) {
    const bureau = peut(user, PermissionCodes.news.update);
    return (
      await this.prisma.actualite.findMany({
        where: bureau
          ? {}
          : {
              statut: 'publie',
              OR: [{ programmeLe: null }, { programmeLe: { lte: new Date() } }],
            },
        orderBy: { id: 'asc' },
        include: AVEC,
      })
    ).map((a) => this.versApi(a));
  }

  async detail(id: number, user: AuthenticatedUser | null) {
    const a = await this.trouver(id);
    if (!this.enLigne(a) && !peut(user, PermissionCodes.news.update))
      throw introuvable();
    return this.versApi(a);
  }

  async creer(dto: CreerActualiteDto, fichiers: Fichiers, auteurId: number) {
    const id = await this.enregistrer(null, dto, fichiers, auteurId);
    const a = await this.trouver(id);
    await this.suivreAnnonce(null, a, dto.notifier);
    return this.versApi(a);
  }

  async modifier(id: number, dto: ModifierActualiteDto, fichiers: Fichiers) {
    const avant = await this.trouver(id);
    await this.enregistrer(avant, dto, fichiers);
    const a = await this.trouver(id);
    await this.suivreAnnonce(avant, a, dto.notifier);
    return this.versApi(a);
  }

  /** Renvoie la notification aux membres (bouton « Envoyer une notification » du bureau). */
  async notifier(id: number) {
    const a = await this.trouver(id);
    if (!this.enLigne(a) || a.archived || actualiteExpiree(a))
      throw requeteInvalide(
        'Seule une actualité en ligne peut être annoncée aux membres.',
      );
    await this.annonces.envoyerActualite(a);
    return this.versApi(await this.trouver(id));
  }

  private enLigne(a: Actualite) {
    return a.statut === 'publie' && !enAttenteDePublication(a);
  }

  /** À la mise en ligne : annonce tout de suite, ou à l'heure programmée (PlanificateurService). */
  private async suivreAnnonce(
    avant: Actualite | null,
    a: Actualite,
    notifier?: boolean,
  ) {
    const dejaEnLigne = !!avant && this.enLigne(avant);
    if (a.statut !== 'publie' || dejaEnLigne) return;
    if (notifier !== undefined && a.annonceFaite !== !notifier)
      await this.prisma.actualite.update({
        where: { id: a.id },
        data: { annonceFaite: !notifier },
      });
    if (notifier !== false && this.enLigne(a)) await this.annonces.actualite(a);
  }

  private async enregistrer(
    actuelle: Actualite | null,
    dto: ModifierActualiteDto,
    fichiers: Fichiers,
    auteurId?: number,
  ): Promise<number> {
    const erreurs = new ErreursFormulaire();
    const image = fichiers.un('media');
    verifierImage(erreurs, 'media', image, {
      obligatoire: true,
      existant: !!actuelle?.media,
      efface: estEfface(dto.media),
    });
    verifierRessourceJointe(
      erreurs,
      dto.type_resource,
      dto.lien_resource,
      fichiers,
    );
    erreurs.leverSiErreurs();

    const media = await this.pieces.remplacer(
      image,
      false,
      'media_actualite',
      'image',
    );
    const fichierSeul = fichiers.un('fichier_resource');
    let fichierResource: string | null | undefined = fichierSeul
      ? await this.pieces.stockage.enregistrer(
          fichierSeul,
          'resource_actualite',
          'raw',
        )
      : undefined;
    const typeResource =
      dto.type_resource !== undefined
        ? dto.type_resource
        : (actuelle?.typeResource ?? null);
    if (
      typeResource === 'lien' &&
      dto.type_resource !== undefined &&
      (fichierResource ?? actuelle?.fichierResource)
    ) {
      fichierResource = null;
    }
    const duree = dto.duree ?? actuelle?.duree;
    // Une actualité repassée à « jamais » n'est plus archivée (sauf demande explicite)
    const archived =
      dto.archived ??
      (actuelle && duree === 'jamais' && actuelle.archived ? false : undefined);

    const donnees = {
      titre: dto.titre,
      contenu: dto.contenu,
      date: dto.date ? versJour(dto.date) : undefined,
      type: dto.type,
      duree: dto.duree,
      statut: dto.statut,
      programmeLe: dto.programme_le,
      archived,
      typeResource: dto.type_resource,
      lienResource: dto.lien_resource,
      media: media ?? undefined,
      fichierResource,
    };
    const enregistree = actuelle
      ? await this.prisma.actualite.update({
          where: { id: actuelle.id },
          data: donnees,
        })
      : await this.prisma.actualite.create({
          data: {
            ...donnees,
            titre: dto.titre!,
            contenu: dto.contenu!,
            date: versJour(dto.date!),
            type: dto.type!,
            media: media ?? '',
            utilisateurId: auteurId!,
          },
        });

    await this.pieces.nettoyer(actuelle?.media, enregistree.media, 'image');
    await this.pieces.nettoyer(
      actuelle?.fichierResource,
      enregistree.fichierResource,
      'raw',
    );
    await this.pieces.synchroniserRessourceJointe(
      this.documents,
      enregistree.id,
      enregistree.typeResource,
      fichiers,
      'resource_actualite',
    );
    return enregistree.id;
  }

  async supprimer(id: number) {
    const a = await this.trouver(id);
    await this.prisma.$transaction([
      this.prisma.actualitePdf.deleteMany({ where: { actualiteId: id } }),
      this.prisma.actualite.delete({ where: { id } }),
    ]);
    await this.pieces.supprimerFichiers([
      { nom: a.media, genre: 'image' },
      { nom: a.fichierResource, genre: 'raw' },
      ...a.pdfs.map((p) => ({ nom: p.fichier, genre: 'raw' as const })),
    ]);
  }
}
