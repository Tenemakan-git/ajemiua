import { Request, Response, NextFunction } from 'express';
import { LoggerService } from '../logger/logger.service';

export function createHttpLoggingMiddleware(logger: LoggerService) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.method === 'GET' && (req.path === '/' || req.path === '/health')) {
      next();
      return;
    }

    const start = performance.now();

    res.on('finish', () => {
      const ms = (performance.now() - start).toFixed(2);
      const message = `${req.method} ${req.originalUrl} ${res.statusCode} — ${ms}ms`;

      if (res.statusCode >= 500) {
        logger.error(message, 'HTTP');
      } else if (res.statusCode >= 400) {
        logger.warn(message, 'HTTP');
      } else {
        logger.log(message, 'HTTP');
      }
    });

    next();
  };
}
