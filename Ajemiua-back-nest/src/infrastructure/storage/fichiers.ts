import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import { ErreurChamps } from 'src/shared/errors';

export type FichierEnvoye = Express.Multer.File;

/** Taille maximale d'un fichier (règle métier : 10 Mo). */
export const TAILLE_MAX_FICHIER = 10 * 1024 * 1024;

/** Limite technique de l'envoi multipart (les vidéos de la galerie peuvent être lourdes). */
export const LIMITES_ENVOI: MulterOptions = {
  limits: { fileSize: 100 * 1024 * 1024, files: 20 },
};

const EXT_IMAGES = [
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.bmp',
  '.svg',
  '.avif',
  '.heic',
  '.heif',
  '.tif',
  '.tiff',
  '.ico',
];
export const EXT_DOCUMENTS = ['.pdf', '.docx', '.pptx'];

export function extension(nom: string): string {
  const i = (nom || '').lastIndexOf('.');
  return i >= 0 ? nom.slice(i).toLowerCase() : '';
}

export const estImage = (f: FichierEnvoye) =>
  (f.mimetype || '').startsWith('image/') ||
  EXT_IMAGES.includes(extension(f.originalname));

/** Fichiers d'une requête multipart, par nom de champ. */
export class Fichiers {
  constructor(private readonly liste: FichierEnvoye[] = []) {}

  un(champ: string): FichierEnvoye | undefined {
    return this.liste.find((f) => f.fieldname === champ);
  }

  tous(...champs: string[]): FichierEnvoye[] {
    return this.liste.filter((f) => champs.includes(f.fieldname));
  }
}

/** Erreurs de formulaire accumulées puis renvoyées d'un coup au format DRF. */
export class ErreursFormulaire {
  private readonly erreurs: Record<string, string[]> = {};

  ajouter(champ: string, message: string) {
    (this.erreurs[champ] ??= []).push(message);
  }

  get vide() {
    return Object.keys(this.erreurs).length === 0;
  }

  leverSiErreurs() {
    if (!this.vide) throw new ErreurChamps(this.erreurs);
  }
}

/**
 * Champ image d'un formulaire.
 * `obligatoire` : à la création ; `existant` : une image est déjà enregistrée (modification) ;
 * `efface` : le champ a été envoyé vide pour retirer l'image.
 */
export function verifierImage(
  erreurs: ErreursFormulaire,
  champ: string,
  fichier: FichierEnvoye | undefined,
  o: { obligatoire?: boolean; existant?: boolean; efface?: boolean } = {},
) {
  if (!fichier) {
    if (o.obligatoire && (!o.existant || o.efface))
      erreurs.ajouter(champ, "Aucun fichier n'a été soumis.");
    return;
  }
  if (!estImage(fichier)) {
    erreurs.ajouter(
      champ,
      "Téléversez une image valide. Le fichier envoyé n'est pas une image ou est corrompu.",
    );
  }
}

/**
 * Ressource jointe d'une actualité ou d'un événement :
 * `type_resource = "lien"` + `lien_resource`, ou `"pdf"` + `fichiers_resource[]` / `fichier_resource`.
 */
export function verifierRessourceJointe(
  erreurs: ErreursFormulaire,
  typeResource: string | null | undefined,
  lien: string | null | undefined,
  fichiers: Fichiers,
) {
  if (!typeResource) return;
  const seul = fichiers.un('fichier_resource');
  const plusieurs = fichiers.tous('fichiers_resource');
  if (typeResource === 'lien') {
    if (!lien)
      erreurs.ajouter(
        'lien_resource',
        'Le lien resource est requis quand type_resource = lien.',
      );
    if (seul)
      erreurs.ajouter(
        'fichier_resource',
        'Ne pas fournir de fichier quand type_resource = lien.',
      );
    if (plusieurs.length)
      erreurs.ajouter(
        'fichiers_resource',
        'Ne pas fournir de fichiers quand type_resource = lien.',
      );
    return;
  }
  if (typeResource === 'pdf') {
    if (!seul && !plusieurs.length)
      erreurs.ajouter(
        'fichiers_resource',
        'Au moins un fichier PDF est requis quand type_resource = pdf.',
      );
    if (lien)
      erreurs.ajouter(
        'lien_resource',
        'Ne pas fournir de lien quand type_resource = pdf.',
      );
    for (const f of [...(seul ? [seul] : []), ...plusieurs]) {
      if (!EXT_DOCUMENTS.includes(extension(f.originalname))) {
        erreurs.ajouter(
          'fichiers_resource',
          'Extensions autorisées: .pdf, .docx, .pptx',
        );
        break;
      }
      if (f.size > TAILLE_MAX_FICHIER) {
        erreurs.ajouter(
          'fichiers_resource',
          'Fichier trop volumineux (max 10MB).',
        );
        break;
      }
    }
    return;
  }
  erreurs.ajouter(
    'type_resource',
    'Type resource invalide. Valeurs autorisées: lien, pdf.',
  );
}
