import { Injectable } from '@nestjs/common';
import { AuthenticatedUser, peut } from 'src/auth/types/authenticated-user';
import { PrismaService } from 'src/core/prisma/prisma.service';
import type { GalerieMedia } from 'src/generated/prisma/client';
import { PushService } from 'src/infrastructure/push/push.service';
import {
  ErreursFormulaire,
  Fichiers,
  verifierImage,
} from 'src/infrastructure/storage/fichiers';
import { estEfface } from 'src/resources/commun/formulaire-multipart';
import { PiecesJointesService } from 'src/resources/commun/pieces-jointes.service';
import { PermissionCodes } from 'src/shared/constants/permission-codes';
import { introuvable } from 'src/shared/errors';
import { num, numOuNull } from 'src/shared/utils/id';
import { iso, jour, versJour } from 'src/shared/utils/temps';
import { CreerMediaDto, ModifierMediaDto } from './dto/media.dto';

@Injectable()
export class GalerieService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pieces: PiecesJointesService,
    private readonly push: PushService,
  ) {}

  private versApi(g: GalerieMedia) {
    const s = this.pieces.stockage;
    return {
      id: num(g.id),
      titre: g.titre,
      description: g.description,
      type: g.type,
      image: s.url(g.image, 'image'),
      video: s.url(g.video, 'video'),
      is_active: g.isActive,
      categorie: g.categorie,
      album: g.album,
      date_prise: jour(g.datePrise),
      duree: g.duree,
      a_la_une: g.aLaUne,
      created_at: iso(g.createdAt),
      user: numOuNull(g.utilisateurId),
    };
  }

  private async trouver(id: number) {
    const g = await this.prisma.galerieMedia.findUnique({ where: { id } });
    if (!g) throw introuvable();
    return g;
  }

  /** Le public ne voit que les médias actifs ; le bureau (galerie:read) voit aussi les masqués. */
  async lister(user: AuthenticatedUser | null) {
    const where = peut(user, PermissionCodes.galerie.read)
      ? {}
      : { isActive: true };
    const medias = await this.prisma.galerieMedia.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return medias.map((g) => this.versApi(g));
  }

  async detail(id: number, user: AuthenticatedUser | null) {
    const g = await this.trouver(id);
    if (!g.isActive && !peut(user, PermissionCodes.galerie.read))
      throw introuvable();
    return this.versApi(g);
  }

  async creer(dto: CreerMediaDto, fichiers: Fichiers, auteurId: number) {
    // Un média créé est toujours actif (comme dans l'ancienne API)
    const g = await this.enregistrer(
      null,
      { ...dto, is_active: true },
      fichiers,
      auteurId,
    );
    this.push.notifierEnArrierePlan(
      'Nouvelle galerie',
      g.titre || 'Un nouveau média a été ajouté à la galerie.',
      `/galerie#media-${g.id}`,
      {
        type: 'galerie',
        id: String(g.id),
      },
    );
    return this.versApi(g);
  }

  async modifier(id: number, dto: ModifierMediaDto, fichiers: Fichiers) {
    return this.versApi(
      await this.enregistrer(await this.trouver(id), dto, fichiers),
    );
  }

  /** Une photo a une image et pas de vidéo, une vidéo l'inverse. */
  private async enregistrer(
    actuel: GalerieMedia | null,
    dto: ModifierMediaDto,
    fichiers: Fichiers,
    auteurId?: number,
  ) {
    const erreurs = new ErreursFormulaire();
    const image = fichiers.un('image');
    const video = fichiers.un('video');
    verifierImage(erreurs, 'image', image);
    erreurs.leverSiErreurs();

    const type = dto.type ?? actuel?.type;
    const memeType = type === actuel?.type;
    const aUneImage =
      !!image || (!estEfface(dto.image) && !!actuel?.image && memeType);
    const aUneVideo =
      !!video || (!estEfface(dto.video) && !!actuel?.video && memeType);
    if (type === 'photo') {
      if (!aUneImage)
        erreurs.ajouter('image', 'Image requise pour un media de type photo.');
      if (video)
        erreurs.ajouter('video', 'Ne pas fournir de vidéo quand type = photo.');
    } else if (type === 'video') {
      if (!aUneVideo)
        erreurs.ajouter(
          'video',
          'Fichier vidéo requis pour un media de type video.',
        );
      if (image)
        erreurs.ajouter('image', "Ne pas fournir d'image quand type = video.");
    }
    erreurs.leverSiErreurs();

    let nouvelleImage = await this.pieces.remplacer(
      image,
      false,
      'media_galerie/images',
      'image',
    );
    let nouvelleVideo = await this.pieces.remplacer(
      video,
      false,
      'media_galerie/videos',
      'video',
    );
    if (type === 'photo') nouvelleVideo = null;
    if (type === 'video') nouvelleImage = null;

    const donnees = {
      titre: dto.titre,
      description: dto.description,
      type: dto.type,
      isActive: dto.is_active,
      categorie: dto.categorie === '' ? null : dto.categorie,
      album: dto.album === '' ? null : dto.album?.trim(),
      datePrise:
        dto.date_prise === undefined
          ? undefined
          : dto.date_prise
            ? versJour(dto.date_prise)
            : null,
      duree: dto.duree,
      aLaUne: dto.a_la_une,
      image: nouvelleImage,
      video: nouvelleVideo,
    };
    const enregistre = actuel
      ? await this.prisma.galerieMedia.update({
          where: { id: actuel.id },
          data: donnees,
        })
      : await this.prisma.galerieMedia.create({
          data: {
            ...donnees,
            titre: dto.titre!,
            type: dto.type!,
            utilisateurId: auteurId,
          },
        });
    await this.pieces.nettoyer(actuel?.image, enregistre.image, 'image');
    await this.pieces.nettoyer(actuel?.video, enregistre.video, 'video');
    return enregistre;
  }

  async supprimer(id: number) {
    const g = await this.trouver(id);
    await this.prisma.galerieMedia.delete({ where: { id } });
    await this.pieces.supprimerFichiers([
      { nom: g.image, genre: 'image' },
      { nom: g.video, genre: 'video' },
    ]);
  }
}
