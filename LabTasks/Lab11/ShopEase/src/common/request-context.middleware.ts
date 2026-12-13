import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(request: Request, response: Response, next: NextFunction) {
    const requestId = randomUUID();
    const start = performance.now();
    response.locals.requestId = requestId;
    response.setHeader('X-Request-Id', requestId);
    response.once('finish', () => {
      // Exclude query strings and bodies: checkout contains personal information.
      this.logger.log(`${requestId} ${request.method} ${request.path} ${response.statusCode} ${(performance.now() - start).toFixed(2)}ms`);
    });
    next();
  }
}
