import { parse as lireCsv } from 'csv-parse/sync';
import readXlsxFile from 'read-excel-file/node';
import { requeteInvalide } from 'src/shared/errors';

export interface FichierRecu {
  originalname: string;
  buffer: Buffer;
}

function cellule(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (typeof v !== 'string') return '';
  const s = v.trim();
  return ['nan', 'none', 'null'].includes(s.toLowerCase()) ? '' : s;
}

/** Lit un fichier .xlsx ou .csv (séparateur détecté) : en-têtes en minuscules + lignes non vides. */
export async function lireTableau(fichier: FichierRecu): Promise<{
  entetes: string[];
  lignes: { numero: number; valeurs: unknown[] }[];
}> {
  const nom = (fichier.originalname || '').toLowerCase();
  let tableau: unknown[][];
  if (nom.endsWith('.xlsx')) {
    try {
      tableau = await readXlsxFile(fichier.buffer);
    } catch (e) {
      throw requeteInvalide('Erreur lors de la lecture du fichier Excel.', {
        erreur: (e as Error).message,
        instructions:
          'Assurez-vous que le fichier est un fichier Excel valide (.xlsx).',
      });
    }
  } else if (nom.endsWith('.csv')) {
    const texte = fichier.buffer.toString('utf8').replace(/^\uFEFF/, '');
    const premiere = texte.split(/\r?\n/, 1)[0] || '';
    const pointsVirgules = (premiere.match(/;/g) || []).length;
    const virgules = (premiere.match(/,/g) || []).length;
    const separateur =
      pointsVirgules > virgules
        ? ';'
        : premiere.includes('\t') && !virgules
          ? '\t'
          : ',';
    tableau = (lireCsv as (t: string, o: object) => string[][])(texte, {
      delimiter: separateur,
      relax_column_count: true,
      skip_empty_lines: false,
      trim: true,
    });
  } else if (nom.endsWith('.xls')) {
    throw requeteInvalide(
      "L'ancien format .xls n'est plus pris en charge : enregistrez le fichier en .xlsx ou .csv.",
      {
        fichier_recu: fichier.originalname,
      },
    );
  } else {
    throw requeteInvalide(
      'Le fichier doit être un fichier Excel (.xlsx) ou CSV (.csv)',
      { fichier_recu: fichier.originalname },
    );
  }
  const [tete = [], ...reste] = tableau;
  return {
    entetes: tete.map((h) => cellule(h).toLowerCase()),
    lignes: reste
      .map((valeurs, i) => ({ numero: i + 2, valeurs }))
      .filter((l) => l.valeurs.some((v) => cellule(v) !== '')),
  };
}

export const COLONNES_REQUISES = ['nom', 'prenom', 'telephone'];

/** Lignes du fichier → membres à créer, triés (nom, prénom, filière, genre, téléphone) pour des matricules ordonnés. */
export function lignesVersMembres(
  entetes: string[],
  lignes: { numero: number; valeurs: unknown[] }[],
  motDePasse: string,
) {
  const lire = (valeurs: unknown[], colonne: string) => {
    const i = entetes.indexOf(colonne);
    return i >= 0 ? cellule(valeurs[i]) : '';
  };
  const membres = lignes.map((l) => ({
    numero: l.numero,
    donnees: {
      matricule: lire(l.valeurs, 'matricule') || null,
      nom: lire(l.valeurs, 'nom'),
      prenom: lire(l.valeurs, 'prenom'),
      telephone: lire(l.valeurs, 'telephone'),
      filiere: lire(l.valeurs, 'filiere') || null,
      niveau: lire(l.valeurs, 'niveau') || null,
      genre: lire(l.valeurs, 'genre').toUpperCase() || null,
      email: lire(l.valeurs, 'email') || null,
      default_password: motDePasse,
    },
  }));
  const cle = (d: (typeof membres)[number]['donnees']) =>
    [d.nom, d.prenom, d.filiere || '', d.genre || '', d.telephone].map((s) =>
      s.toLowerCase(),
    );
  return membres.sort((a, b) => {
    const ka = cle(a.donnees);
    const kb = cle(b.donnees);
    for (let i = 0; i < ka.length; i++)
      if (ka[i] !== kb[i]) return ka[i] < kb[i] ? -1 : 1;
    return 0;
  });
}

/** Message lisible d'une erreur Nest (`{detail}` ou `{champ: [...]}`). */
export function messageDe(e: unknown): string {
  const corps = (e as { getResponse?: () => unknown }).getResponse?.();
  if (corps && typeof corps === 'object') {
    const r = corps as Record<string, unknown>;
    if (typeof r.detail === 'string') return r.detail;
    return Object.entries(r)
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(' ') : String(v)}`)
      .join(' | ');
  }
  return (e as Error).message;
}
