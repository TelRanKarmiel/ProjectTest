import type { ILogger, ITracer } from '../../ports';

export class ConsoleLogger implements ILogger {
  info(message: string, meta?: Record<string, unknown>): void {
    // In production, this adapter will be wired to CloudWatch.
    // For now, emit structured logs to stdout.
    // Avoid including PHI in meta.
    // eslint-disable-next-line no-console
    console.log(JSON.stringify({ level: 'info', message, meta }));
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    // eslint-disable-next-line no-console
    console.warn(JSON.stringify({ level: 'warn', message, meta }));
  }

  error(message: string, meta?: Record<string, unknown>): void {
    // eslint-disable-next-line no-console
    console.error(JSON.stringify({ level: 'error', message, meta }));
  }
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

