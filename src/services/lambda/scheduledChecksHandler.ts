import type { Context, Callback } from 'aws-lambda';
import type { IDatabaseClient, ILogger, IQueueClient } from '../../ports';

export interface ScheduledChecksDeps {
  db: IDatabaseClient;
  logger: ILogger;
  queue: IQueueClient;
  notificationTopic: string;
}

export function createScheduledChecksHandler(deps: ScheduledChecksDeps) {
  return async (
    _event: unknown,
    _context: Context,
    _cb: Callback,
  ): Promise<void> => {
    // In a full implementation, these would query specific RDS views.
    // Here we emit high-level notifications for nurses/doctors.
    await deps.queue.publish(deps.notificationTopic, {
      type: 'patients_without_recommendations',
      // PHI-free: actual patient lists are fetched via secure APIs.
    });
    await deps.queue.publish(deps.notificationTopic, {
      type: 'recommendations_awaiting_approval',
    });
    deps.logger.info('Scheduled checks notifications published', {});
  };
}

