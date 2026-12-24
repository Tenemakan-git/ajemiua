import type { Actualite, Evenement } from 'src/generated/prisma/client';
import { jour, naifVersUtc } from 'src/shared/utils/temps';

/** Durée de publication d'une actualité avant archivage automatique ("jamais" = pas d'archivage). */
export const DUREES_ACTUALITE: Record<string, number> = {
  '24h': 24 * 3600e3,
  '7 jours': 7 * 24 * 3600e3,
  '14 jours': 14 * 24 * 3600e3,
  '1 mois': 30 * 24 * 3600e3,
};

/** Actualité dont la durée de publication est dépassée. */
export function actualiteExpiree(
  a: Pick<Actualite, 'duree' | 'createdAt' | 'programmeLe'>,
  maintenant = Date.now(),
): boolean {
  const delai = DUREES_ACTUALITE[a.duree];
  // La durée court à partir de la mise en ligne, qui peut être programmée après la création
  const enLigne = Math.max(
    a.createdAt?.getTime() ?? 0,
    a.programmeLe?.getTime() ?? 0,
  );
  return !!delai && !!enLigne && enLigne + delai <= maintenant;
}

/** Mise en ligne programmée dans le futur : pas encore visible du public. */
export function enAttenteDePublication(
  c: { programmeLe: Date | null },
  maintenant = Date.now(),
): boolean {
  return !!c.programmeLe && c.programmeLe.getTime() > maintenant;
}

type EvenementDates = Pick<Evenement, 'date' | 'dateDebut' | 'dateFin'>;

/** Fin effective : date_fin, sinon date_debut, sinon la fin de la journée `date` (heure d'Abidjan). */
export function evenementTermine(
  e: EvenementDates,
  maintenant = Date.now(),
): boolean {
  let fin = e.dateFin ?? e.dateDebut ?? null;
  if (!fin && e.date) fin = naifVersUtc(`${jour(e.date)}T23:59:59.999`);
  return !!fin && fin.getTime() <= maintenant;
}

/** Statut affiché : un événement terminé est « archive » même si la tâche d'archivage n'est pas encore passée. */
export function statutEffectif(
  e: EvenementDates & Pick<Evenement, 'statut'>,
): string {
  return e.statut === 'active' && evenementTermine(e) ? 'archive' : e.statut;
}

/** Visible par le public (et ouvert aux inscriptions) : actif, public, déjà en ligne et pas encore terminé. */
export function evenementVisible(
  e: EvenementDates & Pick<Evenement, 'statut' | 'visibilite' | 'programmeLe'>,
): boolean {
  return (
    statutEffectif(e) === 'active' &&
    e.visibilite === 'public' &&
    !enAttenteDePublication(e)
  );
}

/** Nom affiché d'un auteur : « Nom Prénom », sinon le matricule. */
export function nomAffiche(
  u:
    | { nom?: string; prenom?: string; matricule?: string | null; id: number }
    | null
    | undefined,
): string {
  if (!u) return '';
  const complet = `${u.nom ?? ''} ${u.prenom ?? ''}`.trim();
  return complet || u.matricule || String(u.id);
}
