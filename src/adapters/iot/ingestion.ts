import type { RawIoTMessage } from '../../core/iot/validation';
import { validateRawIoTMessage, toIoTEvent } from '../../core/iot/validation';
import type { IDatabaseClient, ILogger, IQueueClient } from '../../ports';

export interface IoTIngestionDeps {
  db: IDatabaseClient;
  logger: ILogger;
  queue: IQueueClient;
  validatedTopic: string;
}

export async function handleIoTIngestion(
  raw: RawIoTMessage,
  deps: IoTIngestionDeps,
): Promise<void> {
  const errors = validateRawIoTMessage(raw);
  if (errors.length > 0) {
    deps.logger.warn('IoT message validation failed', {
      errors,
      deviceId: raw.deviceId,
      patientId: raw.patientId,
    });
    return;
  }

  const event = toIoTEvent(raw);

  const patient = await deps.db.getPatientById(event.patientId);
  if (!patient) {
    deps.logger.warn('IoT event for unknown patient', {
      patientId: event.patientId,
      traceId: event.traceId,
    });
    return;
  }

  const device = await deps.db.getDeviceById(event.deviceId);
  if (!device || !device.isActive) {
    deps.logger.warn('IoT event for unknown or inactive device', {
      deviceId: event.deviceId,
      traceId: event.traceId,
    });
    return;
  }

  await deps.db.saveIoTEvent(event);

  await deps.queue.publish(deps.validatedTopic, {
    idempotencyKey: event.idempotencyKey,
    patientId: event.patientId,
    deviceId: event.deviceId,
    painLevel: event.painLevel,
    occurredAt: event.occurredAt.toISOString(),
    traceId: event.traceId,
  });

  deps.logger.info('IoT event validated and published', {
    traceId: event.traceId,
    deviceId: event.deviceId,
  });
}

