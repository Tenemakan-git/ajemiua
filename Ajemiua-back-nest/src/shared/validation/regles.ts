/**
 * Règles de validation des DTO, avec les messages en français de l'ancienne API (format DRF).
 *
 * Elles acceptent indifféremment du JSON et du multipart (où tout arrive en texte) :
 * "" vaut null pour les champs non texte, les booléens acceptent true/false/1/0/on/off,
 * les listes acceptent un tableau, une chaîne JSON ou « a, b, c ».
 *
 *   class CreerActualiteDto {
 *     @Texte({ requis: true, max: 30 }) titre: string;
 *     @Choix(TYPES, { requis: true }) type: string;
 *     @Booleen() archived?: boolean;
 *   }
 *
 * Chaque règle est un seul validateur (présence + type + bornes), pour un seul message par champ.
 * DTO de modification : `Partiel(CreerXDto)` (tout facultatif, mais `null` reste contrôlé).
 */
import { applyDecorators, Type } from '@nestjs/common';
import { PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ValidateBy } from 'class-validator';
import { fuseauParDefaut, naifVersUtc } from '../utils/temps';

export const MESSAGES = {
  requis: 'Ce champ est obligatoire.',
  nul: 'Ce champ ne peut être nul.',
  vide: 'Ce champ ne peut être vide.',
  texte: 'Chaîne de caractères attendue.',
  max: (n: number) =>
    `Assurez-vous que ce champ ne comporte pas plus de ${n} caractères.`,
  choix: (v: unknown) => `"${String(v)}" n'est pas un choix valide.`,
  entier: 'Un nombre entier valide est requis.',
  min: (n: number) =>
    `Assurez-vous que cette valeur est supérieure ou égale à ${n}.`,
  maxi: (n: number) =>
    `Assurez-vous que cette valeur est inférieure ou égale à ${n}.`,
  nombre: 'Un nombre valide est requis.',
  decimal: "Assurez-vous qu'il n'y a pas plus de 3 chiffres avant la virgule.",
  booleen: 'Doit être un booléen valide.',
  date: "La date n'a pas le bon format. Utilisez le format AAAA-MM-JJ.",
  dateHeure: "La date et l'heure n'ont pas le bon format.",
  heure: 'Format attendu : HH:MM.',
  url: 'Saisissez une URL valide.',
  email: 'Saisissez une adresse e-mail valide.',
  liste: 'Une liste est attendue.',
  reference:
    'Type incorrect. Attendait une clé primaire, a reçu une valeur invalide.',
};

export interface OptionsChamp {
  /** Obligatoire (les DTO de modification passent tout en facultatif). */
  requis?: boolean;
  /** Accepte null (sinon : « Ce champ ne peut être nul. »). */
  nullable?: boolean;
}

/** DTO de modification : tous les champs facultatifs, mais `null` reste contrôlé. */
export const Partiel = <T>(classe: Type<T>) =>
  PartialType(classe, { skipNullProperties: false });

/** Multipart : un champ envoyé deux fois arrive en tableau, on garde la dernière valeur. */
const derniere = (v: unknown): unknown =>
  Array.isArray(v) ? v[v.length - 1] : v;
const videVersNull = (v: unknown): unknown => {
  const x = derniere(v);
  return x === '' ? null : x;
};

/** Transformation typée (la valeur brute reçue est inconnue). */
const transformer = (
  fn: (valeur: unknown, obj: Record<string, unknown>) => unknown,
) =>
  Transform(
    ({ value, obj }: { value: unknown; obj: Record<string, unknown> }) =>
      fn(value, obj),
  );

/** Validateur unique : présence, null, puis contrôle propre à la règle (renvoie un message ou null). */
function regle(
  nom: string,
  o: OptionsChamp,
  controle: (v: unknown) => string | null,
) {
  const message = (v: unknown): string | null => {
    if (v === undefined) return o.requis ? MESSAGES.requis : null;
    if (v === null) return o.nullable ? null : MESSAGES.nul;
    return controle(v);
  };
  return ValidateBy({
    name: nom,
    validator: {
      validate: (v) => message(v) === null,
      defaultMessage: (args) => message(args?.value) ?? '',
    },
  });
}

export function Texte(
  o: OptionsChamp & { max?: number; vide?: boolean; brut?: boolean } = {},
) {
  return applyDecorators(
    transformer((value) => {
      let v = derniere(value);
      if (typeof v === 'number' || typeof v === 'boolean') v = String(v);
      if (typeof v !== 'string') return v;
      if (!o.brut) v = v.trim();
      return v === '' && !o.vide && o.nullable ? null : v;
    }),
    regle('texte', o, (v) => {
      if (typeof v !== 'string') return MESSAGES.texte;
      if (v === '' && !o.vide) return MESSAGES.vide;
      if (o.max && v.length > o.max) return MESSAGES.max(o.max);
      return null;
    }),
  );
}

export function Choix(valeurs: readonly string[], o: OptionsChamp = {}) {
  return applyDecorators(
    transformer((value) => {
      const v = derniere(value);
      if (typeof v !== 'string') return v;
      const t = v.trim();
      return t === '' && o.nullable ? null : t;
    }),
    regle('choix', o, (v) =>
      valeurs.includes(v as string) ? null : MESSAGES.choix(v),
    ),
  );
}

export function Entier(o: OptionsChamp & { min?: number; max?: number } = {}) {
  return applyDecorators(
    transformer((value) => {
      const v = videVersNull(value);
      if (typeof v !== 'string') return v;
      const s = v.trim();
      return /^-?\d+$/.test(s) ? Number(s) : v;
    }),
    regle('entier', o, (v) => {
      if (typeof v !== 'number' || !Number.isInteger(v)) return MESSAGES.entier;
      if (o.min !== undefined && v < o.min) return MESSAGES.min(o.min);
      if (o.max !== undefined && v > o.max) return MESSAGES.maxi(o.max);
      return null;
    }),
  );
}

/** Décimal (9,6) : coordonnées GPS. */
export function Decimal(o: OptionsChamp = {}) {
  return applyDecorators(
    transformer((value) => {
      const v = videVersNull(value);
      if (typeof v !== 'string') return v;
      const n = Number(v.trim().replace(',', '.'));
      return Number.isFinite(n) ? n : v;
    }),
    regle('decimal', o, (v) => {
      if (typeof v !== 'number' || !Number.isFinite(v)) return MESSAGES.nombre;
      return Math.abs(v) < 1000 ? null : MESSAGES.decimal;
    }),
  );
}

const VRAI = ['true', '1', 'on', 'yes', 't', 'y', 'oui'];
const FAUX = ['false', '0', 'off', 'no', 'f', 'n', 'non'];

export function Booleen(o: OptionsChamp = {}) {
  return applyDecorators(
    transformer((value) => {
      const v = videVersNull(value);
      if (typeof v !== 'string' && typeof v !== 'number') return v;
      const s = String(v).trim().toLowerCase();
      if (VRAI.includes(s)) return true;
      if (FAUX.includes(s)) return false;
      return v;
    }),
    regle('booleen', o, (v) =>
      typeof v === 'boolean' ? null : MESSAGES.booleen,
    ),
  );
}

/** Colonne `date` : "AAAA-MM-JJ" (une date+heure est tronquée au jour). */
export function DateJour(o: OptionsChamp = {}) {
  return applyDecorators(
    transformer((value) => {
      const v = videVersNull(value);
      if (typeof v !== 'string') return v;
      const m = /^(\d{4}-\d{2}-\d{2})/.exec(v.trim());
      return m && !Number.isNaN(Date.parse(`${m[1]}T00:00:00Z`)) ? m[1] : v;
    }),
    regle('date', o, (v) =>
      typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
        ? null
        : MESSAGES.date,
    ),
  );
}

/**
 * Date + heure → Date. Sans fuseau, l'heure est lue dans le fuseau du champ `champFuseau`
 * de la même requête (ex. `timezone` d'un événement), sinon dans APP_TIMEZONE.
 */
export function DateHeure(o: OptionsChamp & { champFuseau?: string } = {}) {
  return applyDecorators(
    transformer((value, obj) => {
      const v = videVersNull(value);
      if (typeof v !== 'string') return v;
      const s = v.trim();
      const naif = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(
        s,
      );
      const fuseau = o.champFuseau ? derniere(obj[o.champFuseau]) : undefined;
      const tz =
        typeof fuseau === 'string' && fuseau.trim()
          ? fuseau.trim()
          : fuseauParDefaut();
      const d = naif ? naifVersUtc(s, tz) : new Date(s);
      return Number.isNaN(d.getTime()) ? v : d;
    }),
    regle('dateHeure', o, (v) =>
      v instanceof Date ? null : MESSAGES.dateHeure,
    ),
  );
}

/** "HH:MM" (accepte "H:MM" et "HH:MM:SS", normalisé en "HH:MM"). */
export function Heure(o: OptionsChamp = {}) {
  return applyDecorators(
    transformer((value) => {
      const v = derniere(value);
      if (typeof v !== 'string') return v;
      if (v.trim() === '' && o.nullable) return null;
      const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(v.trim());
      return m ? `${m[1].padStart(2, '0')}:${m[2]}` : v.trim();
    }),
    regle('heure', o, (v) =>
      typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)
        ? null
        : MESSAGES.heure,
    ),
  );
}

const urlValide = (v: string) => {
  try {
    return ['http:', 'https:', 'ftp:', 'ftps:'].includes(new URL(v).protocol);
  } catch {
    return false;
  }
};

/** URL (http, https, ftp). Vide → null si nullable, sinon "" accepté. */
export function Url(o: OptionsChamp & { max?: number } = {}) {
  const max = o.max ?? 200;
  return applyDecorators(
    transformer((value) => {
      const v = derniere(value);
      if (typeof v !== 'string') return v;
      const t = v.trim();
      return t === '' && o.nullable ? null : t;
    }),
    regle('url', o, (v) => {
      if (typeof v !== 'string') return MESSAGES.texte;
      if (v === '') return null;
      if (v.length > max) return MESSAGES.max(max);
      return urlValide(v) ? null : MESSAGES.url;
    }),
  );
}

export function Email(o: OptionsChamp & { max?: number } = {}) {
  const max = o.max ?? 254;
  return applyDecorators(
    transformer((value) => {
      const v = derniere(value);
      if (typeof v !== 'string') return v;
      const t = v.trim();
      return t === '' && o.nullable ? null : t;
    }),
    regle('email', o, (v) => {
      if (typeof v !== 'string') return MESSAGES.texte;
      if (v === '') return null;
      if (v.length > max) return MESSAGES.max(max);
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : MESSAGES.email;
    }),
  );
}

/** Liste JSON (tableau, chaîne JSON, « a, b, c » ou plusieurs valeurs multipart). */
export function ListeJson(o: OptionsChamp = {}) {
  return applyDecorators(
    transformer((value) => {
      if (typeof value !== 'string') return value;
      const s = value.trim();
      if (s === '') return [];
      try {
        return JSON.parse(s);
      } catch {
        return s
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean);
      }
    }),
    regle('liste', o, (v) => (Array.isArray(v) ? null : MESSAGES.liste)),
  );
}

/** Identifiant d'une autre table (entier ≥ 1). */
export function Reference(o: OptionsChamp = {}) {
  return applyDecorators(
    transformer((value) => {
      const v = videVersNull(value);
      if (typeof v !== 'string') return v;
      const s = v.trim();
      return /^\d+$/.test(s) ? Number(s) : v;
    }),
    regle('reference', o, (v) =>
      typeof v === 'number' && Number.isInteger(v) && v >= 1
        ? null
        : MESSAGES.reference,
    ),
  );
}
