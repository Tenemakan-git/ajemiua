import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from 'src/generated/prisma/client';

/**
 * Toutes les erreurs au format de l'ancienne API Django REST Framework, lu par le front (lib/api/erreurs.ts) :
 *  - `{"detail": "..."}` pour une erreur simple (avec parfois `code`, `non_field_errors`) ;
 *  - `{"champ": ["..."]}` pour une erreur de validation.
 */
@Catch()
export class ErreursApiFilter implements ExceptionFilter {
  private readonly logger = new Logger('Erreurs');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        res.status(status).json({ detail: body });
        return;
      }
      const obj = body as Record<string, unknown>;
      // Exceptions Nest : {statusCode, message, error}
      if ('statusCode' in obj && 'message' in obj) {
        const message = Array.isArray(obj.message)
          ? obj.message.join(' ')
          : String(obj.message);
        const generique =
          message === 'Not Found' || message.startsWith('Cannot ');
        res.status(status).json({
          detail: status === 404 && generique ? 'Introuvable.' : message,
        });
        return;
      }
      res.status(status).json(obj);
      return;
    }

    // Erreur d'envoi multipart (multer, utilisé par @nestjs/platform-express)
    const envoi = exception as {
      name?: string;
      code?: string;
      message?: string;
    };
    if (envoi?.name === 'MulterError') {
      const detail =
        envoi.code === 'LIMIT_FILE_SIZE'
          ? 'Fichier trop volumineux.'
          : `Erreur d'envoi de fichier : ${envoi.message}`;
      res.status(400).json({ detail });
      return;
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        res.status(400).json({
          detail: "Cet enregistrement existe déjà (contrainte d'unicité).",
        });
        return;
      }
      if (exception.code === 'P2025') {
        res.status(404).json({ detail: 'Introuvable.' });
        return;
      }
      if (exception.code === 'P2003') {
        res
          .status(400)
          .json({ detail: 'Cet élément est encore utilisé ailleurs.' });
        return;
      }
    }
    // Index unique partiel (inscriptions) : erreur PostgreSQL brute 23505
    const brute = exception as {
      code?: string;
      cause?: { code?: string };
      message?: string;
    };
    if (
      brute?.code === '23505' ||
      brute?.cause?.code === '23505' ||
      /23505|unique constraint/i.test(brute?.message ?? '')
    ) {
      res.status(400).json({
        detail: "Cet enregistrement existe déjà (contrainte d'unicité).",
      });
      return;
    }

    this.logger.error(
      exception instanceof Error ? exception.stack : String(exception),
    );
    res.status(500).json({ detail: 'Erreur interne du serveur.' });
  }
}
