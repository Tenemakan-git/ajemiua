/** Mots de passe hachés avec bcrypt (comme les autres projets de l'équipe). */
import * as bcrypt from 'bcrypt';

/** Coût bcrypt (BCRYPT_ROUNDS, 12 par défaut ; plus bas dans les tests). */
export const coutMotDePasse = (): number => {
  const n = Number(process.env.BCRYPT_ROUNDS);
  return Number.isInteger(n) && n >= 4 && n <= 15 ? n : 12;
};

export function hacherMotDePasse(motDePasse: string): Promise<string> {
  return bcrypt.hash(motDePasse, coutMotDePasse());
}

export async function verifierMotDePasse(
  motDePasse: string,
  hache: string | null | undefined,
): Promise<boolean> {
  if (!hache?.startsWith('$2')) return false;
  return bcrypt.compare(motDePasse, hache);
}

/** Vrai si le hachage a été fait avec un coût plus faible que la configuration actuelle. */
export function aRehacher(hache: string): boolean {
  return bcrypt.getRounds(hache) < coutMotDePasse();
}

/** Règles minimales d'un nouveau mot de passe. */
export function problemesMotDePasse(
  motDePasse: string,
  contexte: string[] = [],
): string[] {
  const problemes: string[] = [];
  if (motDePasse.length < 8)
    problemes.push('Le mot de passe doit contenir au moins 8 caractères.');
  if (/^\d+$/.test(motDePasse))
    problemes.push('Le mot de passe ne peut pas être entièrement numérique.');
  const bas = motDePasse.toLowerCase();
  if (contexte.some((c) => c && c.length >= 3 && bas.includes(c.toLowerCase())))
    problemes.push(
      'Le mot de passe est trop proche de vos informations personnelles.',
    );
  if (
    [
      'password',
      'motdepasse',
      '12345678',
      'azerty123',
      'etudiant123',
      'adminpassword',
    ].includes(bas)
  )
    problemes.push('Ce mot de passe est trop courant.');
  return problemes;
}
