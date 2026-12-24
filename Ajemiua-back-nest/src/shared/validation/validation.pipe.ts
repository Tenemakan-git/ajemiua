import {
  BadRequestException,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

/** Erreurs class-validator → format DRF `{"champ": ["message", ...]}` attendu par le front. */
export function erreursParChamp(
  errors: ValidationError[],
  prefixe = '',
): Record<string, string[]> {
  const resultat: Record<string, string[]> = {};
  for (const e of errors) {
    const cle = prefixe ? `${prefixe}.${e.property}` : e.property;
    // Un seul message par contrainte, dans l'ordre de déclaration (le premier est le plus utile)
    const messages = Object.values(e.constraints ?? {});
    if (messages.length) resultat[cle] = [messages[messages.length - 1]];
    if (e.children?.length)
      Object.assign(resultat, erreursParChamp(e.children, cle));
  }
  return resultat;
}

/** Pipe global : transforme le corps (JSON ou multipart) en DTO, retire les champs inconnus. */
export function creerValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    transform: true,
    stopAtFirstError: true,
    exceptionFactory: (errors) =>
      new BadRequestException(erreursParChamp(errors)),
  });
}

/** Valide un objet hors requête HTTP (ex. une ligne d'import Excel) avec les mêmes règles qu'un DTO. */
export async function validerDto<T extends object>(
  classe: new () => T,
  donnees: Record<string, unknown>,
): Promise<T> {
  const instance = plainToInstance(classe, donnees);
  const erreurs = await validate(instance, {
    whitelist: true,
    stopAtFirstError: true,
  });
  if (erreurs.length) throw new BadRequestException(erreursParChamp(erreurs));
  return instance;
}
