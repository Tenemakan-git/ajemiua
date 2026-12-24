import { SetMetadata } from '@nestjs/common';

export const JOURNAL_KEY = 'ajemiua:journal';

/** Nom de l'action écrite au journal d'activité (sinon déduite de la méthode : creer / modifier / supprimer). */
export const ActionJournal = (action: string) =>
  SetMetadata(JOURNAL_KEY, action);
