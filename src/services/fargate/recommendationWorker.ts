import type { Context } from 'aws-lambda';
import type { IoTEvent } from '../../core/domain/models';
import { processValidatedIoTEvent } from '../../core/recommendation/engine';
import type {
  IDatabaseClient,
  IRuleSetStore,
  IClinicalDataProvider,
  IAuditStore,
  IClock,
  ILogger,
  IEventPublisher,
} from '../../ports';

export interface RecommendationWorkerDeps {
  db: IDatabaseClient;
  rules: IRuleSetStore;
  clinical: IClinicalDataProvider;
  audit: IAuditStore;
  clock: IClock;
  logger: ILogger;
  events: IEventPublisher;
}

export function createRecommendationWorker(deps: RecommendationWorkerDeps) {
  return async (
    event: { Records: { body: string }[] },
    _context: Context,
  ): Promise<void> => {
    for (const record of event.Records) {
      let parsed: IoTEvent;
      try {
        parsed = JSON.parse(record.body) as IoTEvent;
      } catch {
        deps.logger.warn('Failed to parse recommendation trigger body');
        continue;
      }
      await processValidatedIoTEvent(parsed, deps);
    }
  };
}

