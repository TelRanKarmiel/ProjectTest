import type { IClinicalDataProvider, ILogger } from '../../ports';

export interface InternalServiceConfig {
  baseUrl: string;
  timeoutMs?: number;
}

export function createInternalServiceProvider(
  cfg: InternalServiceConfig,
  logger: ILogger,
): IClinicalDataProvider {
  const timeoutMs = cfg.timeoutMs ?? 2000;

  return {
    async fetchClinicalContext(patientId: string): Promise<Record<string, unknown>> {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const url = new URL('/clinical-context', cfg.baseUrl);
        url.searchParams.set('patientId', patientId);
        const resp = await fetch(url.toString(), {
          method: 'GET',
          signal: controller.signal,
        });
        if (!resp.ok) {
          logger.warn('Internal service non-200 response', {
            status: resp.status,
          });
          return {};
        }
        const json = (await resp.json()) as Record<string, unknown>;
        return json;
      } catch (e) {
        logger.error('Error calling internal clinical service', {});
        return {};
      } finally {
        clearTimeout(id);
      }
    },
  };
}

