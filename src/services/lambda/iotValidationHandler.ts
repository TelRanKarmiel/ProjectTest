import type { Context, Callback } from 'aws-lambda';
import { handleIoTIngestion } from '../../adapters/iot/ingestion';
import type { RawIoTMessage } from '../../core/iot/validation';
import type { IDatabaseClient, IQueueClient, ILogger } from '../../ports';

export interface LambdaDeps {
  db: IDatabaseClient;
  queue: IQueueClient;
  logger: ILogger;
  validatedTopic: string;
}

// This handler is wired by the Lambda adapter (in infra code) to receive messages
// from SQS that originate from IoT Core via SNS.
export function createIoTValidationHandler(deps: LambdaDeps) {
  return async (
    event: { Records: { body: string }[] },
    _context: Context,
    _cb: Callback,
  ): Promise<void> => {
    for (const record of event.Records) {
      let msg: RawIoTMessage;
      try {
        msg = JSON.parse(record.body) as RawIoTMessage;
      } catch {
        deps.logger.warn('Failed to parse IoT message body as JSON');
        continue;
      }
      await handleIoTIngestion(msg, deps);
    }
  };
}

