import { Injectable } from '@nestjs/common';
import { Fichiers, FichierEnvoye } from 'src/infrastructure/storage/fichiers';
import {
  GenreFichier,
  StockageService,
} from 'src/infrastructure/storage/stockage.service';
import { num } from 'src/shared/utils/id';

/** Accès à une table de documents joints (api_actualitepdf, api_evenementpdf…). */
export interface TableDocuments {
  lister(parentId: number): Promise<{ id: number; fichier: string }[]>;
  supprimerTout(parentId: number): Promise<unknown>;
  ajouter(
    parentId: number,
    fichier: string,
    envoye: FichierEnvoye,
  ): Promise<unknown>;
}

/**
 * Fichiers des contenus (image de couverture, documents joints), communs aux actualités, événements,
 * galerie et bibliothèque : enregistrement, remplacement, suppression des anciens fichiers.
 */
@Injectable()
export class PiecesJointesService {
  constructor(readonly stockage: StockageService) {}

  /**
   * Nouvelle valeur d'un champ fichier : le nom du fichier envoyé, `null` s'il a été vidé,
   * `undefined` s'il ne change pas.
   */
  async remplacer(
    fichier: FichierEnvoye | undefined,
    efface: boolean,
    dossier: string,
    genre: GenreFichier,
  ) {
    if (fichier) return this.stockage.enregistrer(fichier, dossier, genre);
    return efface ? null : undefined;
  }

  /** Supprime l'ancien fichier s'il a été remplacé ou retiré. */
  async nettoyer(
    ancien: string | null | undefined,
    actuel: string | null | undefined,
    genre: GenreFichier,
  ) {
    if (ancien && ancien !== actuel)
      await this.stockage.supprimer(ancien, genre);
  }

  /** Remplace en bloc les documents d'un contenu (les anciens fichiers sont supprimés). */
  async remplacerDocuments(
    table: TableDocuments,
    parentId: number,
    envoyes: FichierEnvoye[],
    dossier: string,
  ) {
    const anciens = await table.lister(parentId);
    if (anciens.length) {
      await table.supprimerTout(parentId);
      for (const d of anciens) await this.stockage.supprimer(d.fichier, 'raw');
    }
    for (const f of envoyes)
      await table.ajouter(
        parentId,
        await this.stockage.enregistrer(f, dossier, 'raw'),
        f,
      );
  }

  /**
   * Documents d'une actualité ou d'un événement selon `type_resource` :
   * "pdf" + nouveaux fichiers → remplacés ; "lien" → tous retirés ; sinon inchangés.
   */
  async synchroniserRessourceJointe(
    table: TableDocuments,
    parentId: number,
    typeResource: string | null,
    fichiers: Fichiers,
    dossier: string,
  ) {
    let envoyes = fichiers.tous('fichiers_resource');
    const seul = fichiers.un('fichier_resource');
    if (!envoyes.length && seul) envoyes = [seul];
    if ((typeResource === 'pdf' && envoyes.length) || typeResource === 'lien') {
      await this.remplacerDocuments(
        table,
        parentId,
        typeResource === 'pdf' ? envoyes : [],
        dossier,
      );
    }
  }

  /** Documents au format de l'API (`fichier_url` = lien de téléchargement signé). */
  documentsApi<T extends { id: number; fichier: string }>(
    documents: T[],
    parent: (d: T) => Record<string, number>,
  ) {
    return documents.map((d) => ({
      id: num(d.id),
      fichier_url: this.stockage.urlDocument(d.fichier),
      fichier: this.stockage.url(d.fichier, 'raw'),
      ...parent(d),
    }));
  }

  /** Supprime une liste de fichiers (après suppression d'un contenu). */
  async supprimerFichiers(
    fichiers: { nom: string | null | undefined; genre: GenreFichier }[],
  ) {
    for (const f of fichiers) await this.stockage.supprimer(f.nom, f.genre);
  }
}
