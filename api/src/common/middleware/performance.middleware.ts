import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class PerformanceMonitoringMiddleware implements NestMiddleware {
  private logger = new Logger('Performance');

  use(req: Request, res: Response, next: NextFunction) {
    const { method, url } = req;
    const startTime = Date.now();

    res.on('finish', () => {
      const duration = Date.now() - startTime;
      const { statusCode } = res;

      // Log slow requests
      if (duration > 500) {
        this.logger.warn(
          `[SLOW] ${method} ${url} - ${statusCode} - ${duration}ms`,
        );
      } else {
        this.logger.log(
          `${method} ${url} - ${statusCode} - ${duration}ms`,
        );
      }

      // Check latency targets
      if (method === 'GET' && duration > 200) {
        this.logger.warn(`[READ_LAG] ${url} took ${duration}ms (target: <200ms)`);
      }
      if (method !== 'GET' && duration > 500) {
        this.logger.warn(`[WRITE_LAG] ${url} took ${duration}ms (target: <500ms)`);
      }
    });

    next();
  }
}
