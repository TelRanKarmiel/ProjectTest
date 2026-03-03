import type { Context, Callback } from 'aws-lambda';
import type { ILogger } from '../../ports';
import { RdsNotificationStore, type SqlClient } from '../../adapters/rds/repositories';

export interface NotificationInboxDeps {
  sqlClient: SqlClient;
  logger: ILogger;
}

export function createNotificationInboxHandler(
  deps: NotificationInboxDeps,
) {
  const store = new RdsNotificationStore(deps.sqlClient);

  return async (
    event: { Records: { body: string }[] },
    _context: Context,
    _cb: Callback,
  ): Promise<void> => {
    for (const record of event.Records) {
      try {
        const msg = JSON.parse(record.body) as {
          userId?: string;
          role?: string;
          type: string;
          payload?: unknown;
        };
        await store.addNotification(
          msg.userId ?? null,
          msg.role ?? null,
          msg.type,
          msg.payload ?? {},
        );
      } catch {
        deps.logger.warn('Failed to ingest notification message');
      }
    }
  };
}

