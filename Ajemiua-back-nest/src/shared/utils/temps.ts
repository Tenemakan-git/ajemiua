/** Décalage (en minutes) du fuseau `tz` à l'instant `date`. */
function decalageMinutes(date: Date, tz: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const commeUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  );
  return Math.round((commeUtc - date.getTime()) / 60000);
}

export function fuseauValide(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Fuseau des dates envoyées sans fuseau (APP_TIMEZONE). */
export const fuseauParDefaut = (): string =>
  process.env.APP_TIMEZONE || 'Africa/Abidjan';

/**
 * « 2026-12-20T18:00 » (sans fuseau, envoyé par un <input datetime-local>) → instant UTC,
 * en l'interprétant dans le fuseau `tz` (par défaut Africa/Abidjan).
 */
export function naifVersUtc(naif: string, tz = fuseauParDefaut()): Date {
  const m =
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?$/.exec(
      naif.trim(),
    );
  if (!m) return new Date(NaN);
  const ms = m[7] ? Number(m[7].slice(0, 3).padEnd(3, '0')) : 0;
  const estimation = Date.UTC(
    +m[1],
    +m[2] - 1,
    +m[3],
    +m[4],
    +m[5],
    m[6] ? +m[6] : 0,
    ms,
  );
  const zone = fuseauValide(tz) ? tz : 'UTC';
  let resultat =
    estimation - decalageMinutes(new Date(estimation), zone) * 60000;
  resultat = estimation - decalageMinutes(new Date(resultat), zone) * 60000;
  return new Date(resultat);
}

/** Date+heure → ISO 8601 UTC (format des DateTimeField DRF). */
export function iso(d: Date | null | undefined): string | null {
  if (!d) return null;
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Colonne `date` → "AAAA-MM-JJ". */
export function jour(d: Date | null | undefined): string | null {
  return d ? d.toISOString().slice(0, 10) : null;
}

/** "AAAA-MM-JJ" → Date (minuit UTC) pour une colonne `date`. */
export const versJour = (s: string): Date => new Date(`${s}T00:00:00.000Z`);

/** Jour courant dans le fuseau de l'association, "AAAA-MM-JJ". */
export function aujourdhui(tz = fuseauParDefaut()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: fuseauValide(tz) ? tz : 'UTC',
  }).format(new Date());
}

/** Décimal (9,6) → texte à 6 décimales, comme DRF. */
export function decimal(
  v: { toString(): string } | number | string | null | undefined,
): string | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v.toString());
  return Number.isFinite(n) ? n.toFixed(6) : null;
}
