import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, from, mergeMap } from 'rxjs';
import type { AuthenticatedUser } from 'src/auth/types/authenticated-user';
import { PERMISSION_KEY } from 'src/shared/constants/auth.constants';
import { JOURNAL_KEY } from 'src/shared/decorators/journal.decorator';
import { JournalService } from './journal.service';

const ACTIONS: Record<string, string> = {
  POST: 'creer',
  PUT: 'modifier',
  PATCH: 'modifier',
  DELETE: 'supprimer',
};

const entier = (v: unknown) =>
  typeof v === 'number' || (typeof v === 'string' && /^\d{1,9}$/.test(v))
    ? Number(v)
    : null;

/** Nom lisible tiré de la réponse (jamais le corps de la requête : il peut contenir un mot de passe). */
function libelleReponse(reponse: unknown): string | null {
  if (!reponse || typeof reponse !== 'object') return null;
  const r = reponse as Record<string, unknown>;
  for (const dedans of [r.demande, r.inscription, r.user])
    if (dedans && typeof dedans === 'object') return libelleReponse(dedans);
  const nom = [r.nom, r.prenom].filter((v) => typeof v === 'string').join(' ');
  for (const v of [r.titre, nom, r.user_display, r.nom_complet, r.name, r.type])
    if (typeof v === 'string' && v) return v;
  return null;
}

/**
 * Écrit au journal chaque action réussie du bureau : toute route protégée par une permission,
 * sauf les lectures. Rien à ajouter dans les services.
 */
@Injectable()
export class JournalInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly journal: JournalService,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const requete = context.switchToHttp().getRequest<{
      method: string;
      path: string;
      params: Record<string, string>;
      user?: AuthenticatedUser | null;
    }>();
    const cibles = [context.getHandler(), context.getClass()];
    const permissions = this.reflector.getAllAndOverride<string[] | undefined>(
      PERMISSION_KEY,
      cibles,
    );
    const { user, method } = requete;
    if (!user || !permissions?.length || !ACTIONS[method]) return next.handle();

    const action =
      this.reflector.getAllAndOverride<string | undefined>(
        JOURNAL_KEY,
        cibles,
      ) ?? ACTIONS[method];
    const id = entier(requete.params?.id);
    const avant =
      id !== null && (method === 'DELETE' || action === 'reinitialiser')
        ? await this.journal.libelleDe(requete.path, id)
        : null;

    return next.handle().pipe(
      mergeMap((reponse: unknown) =>
        from(
          this.journal
            .ecrire({
              utilisateurId: user.utilisateur.id,
              action,
              module: permissions[0].split(':')[0],
              cibleId:
                id ?? entier((reponse as { id?: unknown } | undefined)?.id),
              libelle: avant ?? libelleReponse(reponse),
              methode: method,
              chemin: requete.path,
            })
            .then(() => reponse),
        ),
      ),
    );
  }
}
