import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Response } from 'express';
import { tap } from 'rxjs';

@Injectable()
export class ResponseTimeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const start = performance.now();
    const response = context.switchToHttp().getResponse<Response>();
    return next.handle().pipe(tap(() => {
      // sendFile handlers write their own headers, so leave those responses alone.
      if (!response.headersSent) {
        response.setHeader('X-Response-Time', `${(performance.now() - start).toFixed(2)}ms`);
      }
    }));
  }
}
