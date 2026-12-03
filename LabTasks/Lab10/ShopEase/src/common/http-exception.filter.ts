import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const statusCode = exception instanceof HttpException ? exception.getStatus() : 500;
    const detail = exception instanceof HttpException ? exception.getResponse() : undefined;
    const message = typeof detail === 'string' ? detail :
      (detail as { message?: string | string[] } | undefined)?.message ?? 'Internal server error';
    if (statusCode >= 500) this.logger.error(exception);
    if (response.headersSent) return;
    response.status(statusCode).json({
      statusCode, message, path: request.path,
      timestamp: new Date().toISOString(), requestId: response.locals.requestId,
    });
  }
}
