import { NotFoundException } from '@nestjs/common';

/** Identifiant d'URL → identifiant Prisma (404 si ce n'est pas un entier positif). */
export function toId(raw: string | number): number {
  const texte = String(raw).trim();
  if (!/^\d+$/.test(texte) || /^0+$/.test(texte) || texte.length > 9)
    throw new NotFoundException('Introuvable.');
  return Number(texte);
}

/** Identifiant → nombre ou null, pour les réponses JSON. */
export const num = (id: number): number => id;
export const numOuNull = (id: number | null | undefined): number | null =>
  id ?? null;
