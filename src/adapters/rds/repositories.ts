import type {
  IDatabaseClient,
  IAuditStore,
} from '../../ports';
import type {
  PatientRecord,
  DeviceRecord,
  IoTEventRecord,
  RecommendationRecord,
  ApprovalRecord,
  AuditEntryRecord,
  NotificationRecord,
} from '../../model/rdsSchemas';
import type {
  Patient,
  Device,
  IoTEvent,
  Recommendation,
  Approval,
  AuditEntry,
} from '../../core/domain/models';

export interface SqlClient {
  query<T = unknown>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}

export class RdsDatabaseClient implements IDatabaseClient {
  constructor(private readonly client: SqlClient) {}

  async getPatientById(id: string): Promise<Patient | null> {
    const result = await this.client.query<PatientRecord>(
      'SELECT id, external_reference, created_at, updated_at, is_active FROM patients WHERE id = $1',
      [id],
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      externalReference: row.external_reference ?? undefined,
    };
  }

  async savePatient(patient: Patient): Promise<void> {
    await this.client.query(
      `INSERT INTO patients (id, external_reference, created_at, updated_at, is_active)
       VALUES ($1, $2, NOW(), NOW(), TRUE)
       ON CONFLICT (id) DO UPDATE SET external_reference = EXCLUDED.external_reference, updated_at = NOW()`,
      [patient.id, patient.externalReference ?? null],
    );
  }

  async getDeviceById(id: string): Promise<Device | null> {
    const result = await this.client.query<DeviceRecord>(
      'SELECT id, patient_id, is_active, created_at, updated_at FROM devices WHERE id = $1',
      [id],
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      patientId: row.patient_id,
      isActive: row.is_active,
    };
  }

  async saveDevice(device: Device): Promise<void> {
    await this.client.query(
      `INSERT INTO devices (id, patient_id, is_active, created_at, updated_at)
       VALUES ($1, $2, $3, NOW(), NOW())
       ON CONFLICT (id) DO UPDATE SET patient_id = EXCLUDED.patient_id, is_active = EXCLUDED.is_active, updated_at = NOW()`,
      [device.id, device.patientId, device.isActive],
    );
  }

  async saveIoTEvent(event: IoTEvent): Promise<void> {
    await this.client.query(
      `INSERT INTO iot_events (id, idempotency_key, patient_id, device_id, pain_level, occurred_at, trace_id, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       ON CONFLICT (idempotency_key) DO NOTHING`,
      [
        event.idempotencyKey,
        event.idempotencyKey,
        event.patientId,
        event.deviceId,
        event.painLevel,
        event.occurredAt,
        event.traceId,
      ],
    );
  }

  async saveRecommendation(rec: Recommendation): Promise<void> {
    await this.client.query(
      `INSERT INTO recommendations (id, patient_id, source_event_id, rule_set_id, rule_set_version, treatment, source, status, assigned_by_role, notes, priority, state, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       ON CONFLICT (id) DO UPDATE SET
         patient_id = EXCLUDED.patient_id,
         source_event_id = EXCLUDED.source_event_id,
         rule_set_id = EXCLUDED.rule_set_id,
         rule_set_version = EXCLUDED.rule_set_version,
         treatment = EXCLUDED.treatment,
         source = EXCLUDED.source,
         status = EXCLUDED.status,
         assigned_by_role = EXCLUDED.assigned_by_role,
         notes = EXCLUDED.notes,
         priority = EXCLUDED.priority,
         state = EXCLUDED.state,
         updated_at = EXCLUDED.updated_at`,
      [
        rec.id,
        rec.patientId,
        rec.sourceEventId,
        rec.ruleSetId,
        rec.ruleSetVersion,
        rec.treatment,
        rec.source,
        rec.status,
        rec.assignedByRole,
        rec.notes ?? null,
        rec.priority,
        rec.state,
        rec.createdAt,
        rec.updatedAt,
      ],
    );
  }

  async getRecommendationById(id: string): Promise<Recommendation | null> {
    const result = await this.client.query<RecommendationRecord>(
      `SELECT id, patient_id, source_event_id, rule_set_id, rule_set_version, treatment, source, status, assigned_by_role, notes, priority, state, created_at, updated_at
       FROM recommendations WHERE id = $1`,
      [id],
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      patientId: row.patient_id,
      sourceEventId: row.source_event_id,
      ruleSetId: row.rule_set_id,
      ruleSetVersion: row.rule_set_version,
      treatment: row.treatment,
      source: row.source,
      status: row.status,
      assignedByRole: row.assigned_by_role,
      notes: row.notes ?? undefined,
      priority: row.priority,
      state: row.state,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async updateRecommendation(rec: Recommendation): Promise<void> {
    await this.client.query(
      `UPDATE recommendations
       SET state = $2, updated_at = $3
       WHERE id = $1`,
      [rec.id, rec.state, rec.updatedAt],
    );
  }

  async saveApproval(approval: Approval): Promise<void> {
    await this.client.query(
      `INSERT INTO approvals (id, recommendation_id, role, actor_id, decision, reason, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        approval.id,
        approval.recommendationId,
        approval.role,
        approval.actorId,
        approval.decision,
        approval.reason ?? null,
        approval.createdAt,
      ],
    );
  }

  async listPendingRecommendationsForRole(
    role: 'NURSE' | 'DOCTOR',
  ): Promise<Recommendation[]> {
    const targetState =
      role === 'NURSE' ? 'PENDING_NURSE' : 'PENDING_DOCTOR';
    const result = await this.client.query<RecommendationRecord>(
      `SELECT id, patient_id, source_event_id, rule_set_id, rule_set_version, treatment, source, status, assigned_by_role, notes, priority, state, created_at, updated_at
       FROM recommendations WHERE state = $1`,
      [targetState],
    );
    return result.rows.map((row) => ({
      id: row.id,
      patientId: row.patient_id,
      sourceEventId: row.source_event_id,
      ruleSetId: row.rule_set_id,
      ruleSetVersion: row.rule_set_version,
      treatment: row.treatment,
      source: row.source,
      status: row.status,
      assignedByRole: row.assigned_by_role,
      notes: row.notes ?? undefined,
      priority: row.priority,
      state: row.state,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }
}

export class RdsAuditStore implements IAuditStore {
  constructor(private readonly client: SqlClient) {}

  async append(entry: AuditEntry): Promise<void> {
    const record: AuditEntryRecord = {
      id: entry.id,
      trace_id: entry.traceId,
      occurred_at: entry.occurredAt,
      actor_id: entry.actorId ?? null,
      actor_role: entry.actorRole ?? null,
      event_type: entry.type,
      data: entry.data,
    };
    await this.client.query(
      `INSERT INTO audit_entries (id, trace_id, occurred_at, actor_id, actor_role, event_type, data)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        record.id,
        record.trace_id,
        record.occurred_at,
        record.actor_id,
        record.actor_role,
        record.event_type,
        record.data,
      ],
    );
  }
}

export class RdsNotificationStore {
  constructor(private readonly client: SqlClient) {}

  async addNotification(
    userId: string | null,
    role: string | null,
    type: string,
    payload: unknown,
  ): Promise<void> {
    const id = `${type}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    await this.client.query(
      `INSERT INTO notifications (id, user_id, role, type, payload, created_at, read)
       VALUES ($1, $2, $3, $4, $5, NOW(), FALSE)`,
      [id, userId, role, type, payload],
    );
  }

  async listForPrincipal(
    userId: string,
    roles: string[],
  ): Promise<NotificationRecord[]> {
    const result = await this.client.query<NotificationRecord>(
      `SELECT id, user_id, role, type, payload, created_at, read
       FROM notifications
       WHERE read = FALSE AND (user_id = $1 OR role = ANY($2::text[]))
       ORDER BY created_at DESC`,
      [userId, roles],
    );
    return result.rows;
  }

  async markAllRead(
    userId: string,
    roles: string[],
  ): Promise<void> {
    await this.client.query(
      `UPDATE notifications
       SET read = TRUE
       WHERE read = FALSE AND (user_id = $1 OR role = ANY($2::text[]))`,
      [userId, roles],
    );
  }
}

