import { Injectable } from '@nestjs/common';
import { AuthenticatedUser, peut } from 'src/auth/types/authenticated-user';
import { PrismaService } from 'src/core/prisma/prisma.service';
import type {
  RessourceIslamique,
  RessourceIslamiqueFichier,
} from 'src/generated/prisma/client';
import { PushService } from 'src/infrastructure/push/push.service';
import {
  ErreursFormulaire,
  extension,
  Fichiers,
  TAILLE_MAX_FICHIER,
  verifierImage,
} from 'src/infrastructure/storage/fichiers';
import { estEfface } from 'src/resources/commun/formulaire-multipart';
import {
  PiecesJointesService,
  TableDocuments,
} from 'src/resources/commun/pieces-jointes.service';
import { PermissionCodes } from 'src/shared/constants/permission-codes';
import { introuvable } from 'src/shared/errors';
import { num, numOuNull } from 'src/shared/utils/id';
import { iso } from 'src/shared/utils/temps';
import { CreerRessourceDto, ModifierRessourceDto } from './dto/ressource.dto';

const EXT_PAR_TYPE: Record<string, string[]> = {
  pdf: ['.pdf', '.docx', '.pptx'],
  audio: ['.mp3'],
  video: ['.mp4'],
};
const TOUTES_EXT = ['.pdf', '.docx', '.pptx', '.mp3', '.mp4'];
const DOSSIER_FICHIERS = 'media_ressourceIslamique/fichiers';

/** Bibliothèque : articles, PDF, audios, vidéos. Les fichiers sont stockés en « raw ». */
@Injectable()
export class RessourcesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pieces: PiecesJointesService,
    private readonly push: PushService,
  ) {}

  private readonly documents: TableDocuments = {
    lister: (ressourceId) =>
      this.prisma.ressourceIslamiqueFichier.findMany({
        where: { ressourceId },
      }),
    supprimerTout: (ressourceId) =>
      this.prisma.ressourceIslamiqueFichier.deleteMany({
        where: { ressourceId },
      }),
    ajouter: (ressourceId, fichier, envoye) =>
      this.prisma.ressourceIslamiqueFichier.create({
        data: {
          ressourceId,
          fichier,
          label: null,
          mimeType: envoye.mimetype || null,
        },
      }),
  };

  private base(r: RessourceIslamique) {
    return {
      id: num(r.id),
      titre: r.titre,
      description: r.description,
      contenu: r.contenu,
      type: r.type,
      categorie: r.categorie,
      url: r.url,
      image_couverture: this.pieces.stockage.url(r.imageCouverture, 'image'),
      auteur_nom: r.auteurNom,
      date_publication: iso(r.datePublication),
      duree_secondes: r.dureeSecondes,
      statut: r.statut,
      is_featured: r.isFeatured,
      telechargements: r.telechargements,
      created_at: iso(r.createdAt),
      updated_at: iso(r.updatedAt),
      user: numOuNull(r.utilisateurId),
    };
  }

  private complet(
    r: RessourceIslamique & { fichiers: RessourceIslamiqueFichier[] },
  ) {
    const s = this.pieces.stockage;
    return {
      ...this.base(r),
      files: r.fichiers.map((f) => ({
        id: num(f.id),
        fichier_url: s.urlDocument(f.fichier),
        fichier: s.url(f.fichier, 'raw'),
        label: f.label,
        mime_type: f.mimeType,
        resource: num(f.ressourceId),
      })),
      fichier: r.fichiers.length
        ? (s.url(r.fichiers[0].fichier, 'raw') ?? '')
        : '',
    };
  }

  private async trouver(id: number) {
    const r = await this.prisma.ressourceIslamique.findUnique({
      where: { id },
      include: { fichiers: { orderBy: { id: 'asc' } } },
    });
    if (!r) throw introuvable();
    return r;
  }

  /** Le public ne voit que les ressources publiées. */
  async lister(user: AuthenticatedUser | null) {
    const where = peut(user, PermissionCodes.resources.read)
      ? {}
      : { statut: 'publie' };
    const liste = await this.prisma.ressourceIslamique.findMany({
      where,
      orderBy: { id: 'asc' },
      include: { _count: { select: { fichiers: true } } },
    });
    return liste.map((r) => ({
      ...this.base(r),
      files_count: r._count.fichiers,
    }));
  }

  async detail(id: number, user: AuthenticatedUser | null) {
    const r = await this.trouver(id);
    if (r.statut !== 'publie' && !peut(user, PermissionCodes.resources.read))
      throw introuvable();
    return this.complet(r);
  }

  /** Une ouverture ou un téléchargement depuis le site (ressource publiée seulement). */
  async compterTelechargement(id: number) {
    const { count } = await this.prisma.ressourceIslamique.updateMany({
      where: { id, statut: 'publie' },
      data: { telechargements: { increment: 1 } },
    });
    if (!count) throw introuvable();
    const r = await this.prisma.ressourceIslamique.findUnique({
      where: { id },
      select: { telechargements: true },
    });
    return { telechargements: r?.telechargements ?? 0 };
  }

  async creer(dto: CreerRessourceDto, fichiers: Fichiers, auteurId: number) {
    const r = await this.trouver(
      await this.enregistrer(null, dto, fichiers, auteurId),
    );
    if (r.statut === 'publie') {
      this.push.notifierEnArrierePlan(
        'Nouvelle ressource',
        r.titre || 'Une nouvelle ressource est disponible.',
        '/resources',
        {
          type: 'ressource',
          id: String(r.id),
        },
      );
    }
    return this.complet(r);
  }

  async modifier(id: number, dto: ModifierRessourceDto, fichiers: Fichiers) {
    await this.enregistrer(await this.trouver(id), dto, fichiers);
    return this.complet(await this.trouver(id));
  }

  private async enregistrer(
    actuelle:
      (RessourceIslamique & { fichiers: RessourceIslamiqueFichier[] }) | null,
    dto: ModifierRessourceDto,
    fichiers: Fichiers,
    auteurId?: number,
  ): Promise<number> {
    const erreurs = new ErreursFormulaire();
    const couverture = fichiers.un('image_couverture');
    verifierImage(erreurs, 'image_couverture', couverture);

    let envois = fichiers.tous('fichiers');
    if (!envois.length) envois = fichiers.tous('files');
    const seul = fichiers.un('fichier');
    if (seul) envois = [...envois, seul];

    const type = dto.type ?? actuelle?.type ?? '';
    const url = dto.url !== undefined ? dto.url : (actuelle?.url ?? null);
    for (const f of envois) {
      const permises = EXT_PAR_TYPE[type] ?? TOUTES_EXT;
      if (f.size > TAILLE_MAX_FICHIER) {
        erreurs.ajouter('fichiers', 'Fichier trop volumineux (max 10MB).');
        break;
      }
      if (!permises.includes(extension(f.originalname))) {
        erreurs.ajouter(
          'fichiers',
          EXT_PAR_TYPE[type]
            ? `Extension invalide pour type=${type}.`
            : 'Extensions autorisées: .pdf, .docx, .pptx, .mp3, .mp4',
        );
        break;
      }
    }
    if (
      type &&
      erreurs.vide &&
      !url &&
      !envois.length &&
      !actuelle?.fichiers.length
    ) {
      erreurs.ajouter('url', 'Fournir url ou au moins un fichier uploadé.');
    }
    erreurs.leverSiErreurs();

    const image = await this.pieces.remplacer(
      couverture,
      estEfface(dto.image_couverture),
      'media_ressourceIslamique/couvertures',
      'image',
    );
    const donnees = {
      titre: dto.titre,
      description: dto.description,
      contenu: dto.contenu,
      type: dto.type,
      categorie: dto.categorie,
      url: dto.url,
      auteurNom: dto.auteur_nom,
      datePublication: dto.date_publication,
      dureeSecondes: dto.duree_secondes,
      statut: dto.statut,
      isFeatured: dto.is_featured,
      imageCouverture: image,
    };
    const enregistree = actuelle
      ? await this.prisma.ressourceIslamique.update({
          where: { id: actuelle.id },
          data: donnees,
        })
      : await this.prisma.ressourceIslamique.create({
          data: {
            ...donnees,
            titre: dto.titre!,
            type: dto.type!,
            utilisateurId: auteurId,
          },
        });
    await this.pieces.nettoyer(
      actuelle?.imageCouverture,
      enregistree.imageCouverture,
      'image',
    );
    // Les fichiers envoyés remplacent les anciens
    if (envois.length)
      await this.pieces.remplacerDocuments(
        this.documents,
        enregistree.id,
        envois,
        DOSSIER_FICHIERS,
      );
    return enregistree.id;
  }

  async supprimer(id: number) {
    const r = await this.trouver(id);
    await this.prisma.$transaction([
      this.prisma.ressourceIslamiqueFichier.deleteMany({
        where: { ressourceId: id },
      }),
      this.prisma.ressourceIslamique.delete({ where: { id } }),
    ]);
    await this.pieces.supprimerFichiers([
      { nom: r.imageCouverture, genre: 'image' },
      ...r.fichiers.map((f) => ({ nom: f.fichier, genre: 'raw' as const })),
    ]);
  }
}
