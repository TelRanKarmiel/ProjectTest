import pino from 'pino';
import type { ILogger, ITracer } from '../../ports';

export function createPinoLogger(options?: { level?: string }): ILogger {
  const logger = pino({
    level: options?.level ?? 'info',
    // Structured JSON to stdout; CloudWatch can ingest this.
    // Never attach PHI to meta in callers.
    formatters: {
      level: (label) => ({ level: label }),
    },
  });

  return {
    info(message: string, meta?: Record<string, unknown>): void {
      logger.info(meta ?? {}, message);
    },
    warn(message: string, meta?: Record<string, unknown>): void {
      logger.warn(meta ?? {}, message);
    },
    error(message: string, meta?: Record<string, unknown>): void {
      logger.error(meta ?? {}, message);
    },
  };
}

class NoopSpan {
  end(): void {
    // no-op
  }
}

export class NoopTracer implements ITracer {
  startSpan(_name: string, _meta?: Record<string, unknown>): { end(): void } {
    return new NoopSpan();
  }
}
