import {
  applyDecorators,
  CallHandler,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  NestInterceptor,
  UseInterceptors,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { ApiConsumes } from '@nestjs/swagger';
import { Allow } from 'class-validator';
import { catchError, Observable, throwError } from 'rxjs';
import {
  FichierEnvoye,
  LIMITES_ENVOI,
} from 'src/infrastructure/storage/fichiers';

const AUCUN_FICHIER = "Aucun fichier n'a été soumis.";

/**
 * Quand la validation du DTO échoue, ajoute aussi l'erreur des fichiers obligatoires absents :
 * le formulaire reçoit toutes ses erreurs d'un coup (comme avec l'ancienne API).
 * Si le DTO est valide, le contrôle du fichier est fait par le service (verifierImage).
 */
function fichiersRequisInterceptor(champs: string[]) {
  @Injectable()
  class FichiersRequisInterceptor implements NestInterceptor {
    intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
      return next.handle().pipe(
        catchError((e: unknown) => {
          if (
            !(e instanceof HttpException) ||
            e.getStatus() !== Number(HttpStatus.BAD_REQUEST)
          )
            return throwError(() => e);
          const corps = e.getResponse();
          if (!corps || typeof corps !== 'object' || 'detail' in corps)
            return throwError(() => e);
          const envoyes = (
            ctx.switchToHttp().getRequest<{ files?: FichierEnvoye[] }>()
              .files ?? []
          ).map((f) => f.fieldname);
          const complet: Record<string, unknown> = {
            ...(corps as Record<string, unknown>),
          };
          for (const champ of champs)
            if (!envoyes.includes(champ) && !complet[champ])
              complet[champ] = [AUCUN_FICHIER];
          return throwError(
            () => new HttpException(complet, HttpStatus.BAD_REQUEST),
          );
        }),
      );
    }
  }
  return FichiersRequisInterceptor;
}

/**
 * Route qui accepte un formulaire multipart (fichiers + champs) ou du JSON.
 * `fichiersRequis` : champs fichier obligatoires, signalés avec les autres erreurs de champs.
 */
export const FormulaireMultipart = (o: { fichiersRequis?: string[] } = {}) =>
  applyDecorators(
    ApiConsumes('multipart/form-data', 'application/json'),
    UseInterceptors(
      AnyFilesInterceptor(LIMITES_ENVOI),
      ...(o.fichiersRequis?.length
        ? [fichiersRequisInterceptor(o.fichiersRequis)]
        : []),
    ),
  );

/**
 * Champ fichier d'un DTO : la valeur texte n'est lue que pour savoir si le champ a été vidé
 * (`media=""` sans fichier → l'image est retirée). Le fichier lui-même arrive par @UploadedFiles().
 */
export const ChampFichier = () => Allow();

/** Le champ a été envoyé vide (sans fichier) : la valeur enregistrée doit être retirée. */
export const estEfface = (valeur: unknown) => valeur === '' || valeur === null;
