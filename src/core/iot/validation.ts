import type { IoTEvent } from '../domain/models';

export interface RawIoTMessage {
  patientId: string;
  deviceId: string;
  painLevel: number;
  occurredAt: string;
  idempotencyKey: string;
  traceId?: string;
}

export function validateRawIoTMessage(msg: RawIoTMessage): string[] {
  const errors: string[] = [];
  if (!msg.patientId) errors.push('patientId is required');
  if (!msg.deviceId) errors.push('deviceId is required');
  if (
    typeof msg.painLevel !== 'number' ||
    Number.isNaN(msg.painLevel) ||
    msg.painLevel < 1 ||
    msg.painLevel > 10
  ) {
    errors.push('painLevel must be a number between 1 and 10');
  }
  if (!msg.occurredAt || Number.isNaN(Date.parse(msg.occurredAt))) {
    errors.push('occurredAt must be a valid ISO timestamp');
  }
  if (!msg.idempotencyKey) {
    errors.push('idempotencyKey is required');
  }
  return errors;
}

export function toIoTEvent(msg: RawIoTMessage): IoTEvent {
  return {
    idempotencyKey: msg.idempotencyKey,
    patientId: msg.patientId,
    deviceId: msg.deviceId,
    painLevel: msg.painLevel,
    occurredAt: new Date(msg.occurredAt),
    traceId: msg.traceId ?? msg.idempotencyKey,
  };
}

