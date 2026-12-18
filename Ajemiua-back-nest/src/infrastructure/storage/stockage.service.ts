import { Injectable, Logger } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import { randomBytes } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import { dirname, join, resolve } from 'path';
import { AppConfig } from 'src/config/app-config.service';
import type { FichierEnvoye } from './fichiers';

/** Nature du fichier : image, document (PDF, Word, PowerPoint) ou vidéo. */
export type GenreFichier = 'image' | 'raw' | 'video';

/**
 * Stockage des fichiers envoyés.
 * - Images et vidéos : Cloudinary si CLOUDINARY_* sont définies ("media/<dossier>/<nom>_<suffixe>").
 * - Documents (PDF, Word, PowerPoint) : toujours sur disque, dans UPLOAD_DIR servi sur /media/
 *   (en prod : volume persistant monté sur /app/uploads).
 * - Sans Cloudinary (développement), tout va sur disque.
 */
@Injectable()
export class StockageService {
  private readonly logger = new Logger('Stockage');
  /** Pilote des images et vidéos (les documents sont toujours en local). */
  readonly pilote: 'cloudinary' | 'local';
  readonly dossierLocal: string;

  constructor(private readonly config: AppConfig) {
    const c = config.stockage.cloudinary;
    this.dossierLocal = resolve(config.stockage.dossier);
    this.pilote =
      c.cloudName && c.apiKey && c.apiSecret ? 'cloudinary' : 'local';
    if (this.pilote === 'cloudinary') {
      cloudinary.config({
        cloud_name: c.cloudName,
        api_key: c.apiKey,
        api_secret: c.apiSecret,
        secure: true,
        analytics: false,
      });
    } else {
      this.logger.warn(
        `Cloudinary non configuré : fichiers enregistrés dans "${config.stockage.dossier}/".`,
      );
    }
  }

  /** Où va un fichier de ce genre. */
  private piloteDe(genre: GenreFichier): 'cloudinary' | 'local' {
    return genre === 'raw' ? 'local' : this.pilote;
  }

  private nomPropre(original: string): { base: string; ext: string } {
    const nom = (original || 'fichier').split(/[\\/]/).pop()!;
    const point = nom.lastIndexOf('.');
    const ext =
      point > 0
        ? nom
            .slice(point)
            .toLowerCase()
            .replace(/[^.a-z0-9]/g, '')
        : '';
    const base =
      (point > 0 ? nom.slice(0, point) : nom)
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^A-Za-z0-9_-]+/g, '_')
        .slice(0, 40) || 'fichier';
    return { base, ext };
  }

  /** Enregistre le fichier et renvoie le nom à mettre en base (≤ 100 caractères). */
  async enregistrer(
    fichier: FichierEnvoye,
    dossier: string,
    genre: GenreFichier,
  ): Promise<string> {
    const { base, ext } = this.nomPropre(fichier.originalname);
    const sousDossier = dossier.replace(/\/$/, '');
    if (this.piloteDe(genre) === 'local') {
      const nom = `${sousDossier}/${base}_${randomBytes(4).toString('hex')}${ext}`;
      const chemin = join(this.dossierLocal, nom);
      await mkdir(dirname(chemin), { recursive: true });
      await writeFile(chemin, fichier.buffer);
      return nom;
    }
    const resultat = await new Promise<{ public_id: string }>((ok, ko) => {
      const flux = cloudinary.uploader.upload_stream(
        {
          folder: `media/${sousDossier}`,
          public_id: `${base}_${randomBytes(3).toString('hex')}`,
          resource_type: genre,
          tags: ['media'],
        },
        (err, res) =>
          err || !res
            ? ko(
                err instanceof Error
                  ? err
                  : new Error('Envoi Cloudinary échoué'),
              )
            : ok(res),
      );
      flux.end(fichier.buffer);
    });
    return resultat.public_id;
  }

  /** URL publique d'un fichier enregistré. */
  url(nom: string | null | undefined, genre: GenreFichier): string | null {
    if (!nom) return null;
    if (/^https?:\/\//.test(nom)) return nom;
    if (this.piloteDe(genre) === 'local')
      return `${this.config.publicUrl}/media/${nom}`;
    return cloudinary.url(nom, {
      resource_type: genre,
      type: 'upload',
      secure: true,
    });
  }

  /** URL de téléchargement des documents (PDF, Word, PowerPoint), stockés en local. */
  urlDocument(nom: string | null | undefined): string {
    return this.url(nom, 'raw') ?? '';
  }

  /** Suppression silencieuse (une erreur est seulement journalisée). */
  async supprimer(
    nom: string | null | undefined,
    genre: GenreFichier,
  ): Promise<void> {
    if (!nom || /^https?:\/\//.test(nom)) return;
    try {
      if (this.piloteDe(genre) === 'local')
        await unlink(join(this.dossierLocal, nom));
      else
        await cloudinary.uploader.destroy(nom, {
          resource_type: genre,
          invalidate: true,
        });
    } catch (e) {
      this.logger.warn(
        `Suppression impossible de ${nom} : ${(e as Error).message}`,
      );
    }
  }
}
