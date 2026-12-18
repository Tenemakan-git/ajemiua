import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, finalize, tap } from 'rxjs';
import { RequestContextService } from 'src/core/request-context/request-context.service';
import { LoggerService } from 'src/core/logger/logger.service';
import { AuthenticatedUser } from 'src/auth/types/authenticated-user';

interface IncomingRequest {
  user?: AuthenticatedUser;
  ip?: string;
  headers: Record<string, string>;
  method?: string;
  url?: string;
}

@Injectable()
export class RequestContextInterceptor implements NestInterceptor {
  constructor(
    private readonly requestContextService: RequestContextService,
    private readonly logger: LoggerService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<IncomingRequest>();
    const response = context
      .switchToHttp()
      .getResponse<{ statusCode: number }>();
    const start = performance.now();
    let statusCode = 500;

    const logRequest = () => {
      const ms = (performance.now() - start).toFixed(2);
      const message = `${request.method} ${request.url} ${statusCode} — ${ms}ms`;

      if (statusCode >= 500) {
        this.logger.error(message, 'RequestContext');
      } else if (statusCode >= 400) {
        this.logger.warn(message, 'RequestContext');
      } else {
        this.logger.log(message, 'RequestContext');
      }
    };

    return new Observable((subscriber) => {
      this.requestContextService.run(
        {
          user: request.user,
          ip: request.ip,
          userAgent: request.headers['user-agent'],
          method: request.method,
          url: request.url,
        },
        () => {
          next
            .handle()
            .pipe(
              tap({
                next: () => {
                  statusCode = response.statusCode || 200;
                },
                error: (err: unknown) => {
                  statusCode =
                    err instanceof HttpException ? err.getStatus() : 500;
                },
              }),
              finalize(() => logRequest()),
            )
            .subscribe({
              next: (value) => subscriber.next(value),
              error: (err) => subscriber.error(err),
              complete: () => subscriber.complete(),
            });
        },
      );
    });
  }
}
