/**
 * Operational RDS schema representations.
 * These types describe how core domain concepts are persisted relationally.
 */

export interface PatientRecord {
  id: string;
  external_reference?: string | null;
  // PHI columns (e.g., name, dob) exist in the DB but are intentionally omitted from logs.
  created_at: Date;
  updated_at: Date;
  is_active: boolean;
}

export interface DeviceRecord {
  id: string;
  patient_id: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface IoTEventRecord {
  id: string;
  idempotency_key: string;
  patient_id: string;
  device_id: string;
  pain_level: number; // 1–10
  occurred_at: Date;
  trace_id: string;
  created_at: Date;
}

export type RecommendationStateRecord =
  | 'CREATED'
  | 'PENDING_NURSE'
  | 'NURSE_APPROVED'
  | 'PENDING_DOCTOR'
  | 'DOCTOR_APPROVED'
  | 'DECLINED'
  | 'SUPERSEDED';

export interface RecommendationRecord {
  id: string;
  patient_id: string;
  source_event_id: string;
  rule_set_id: string;
  rule_set_version: string;
  treatment: string;
  source: string;
  status: 'ASSIGNED' | 'PENDING' | 'REJECTED';
  assigned_by_role: 'NURSE' | 'DOCTOR' | 'SYSTEM';
  notes?: string | null;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  state: RecommendationStateRecord;
  created_at: Date;
  updated_at: Date;
}

export type ApprovalRoleRecord = 'NURSE' | 'DOCTOR';

export interface ApprovalRecord {
  id: string;
  recommendation_id: string;
  role: ApprovalRoleRecord;
  actor_id: string;
  decision: 'APPROVED' | 'DECLINED';
  reason?: string | null;
  created_at: Date;
}

/**
 * Audit RDS schema representations.
 * Append-only tables with immutable rows keyed by id and trace_id.
 */

export interface AuditEntryRecord {
  id: string;
  trace_id: string;
  occurred_at: Date;
  actor_id?: string | null;
  actor_role?: string | null;
  event_type: string;
  // JSON column with structured, non-PHI metadata about the event.
  data: unknown;
}

export interface NotificationRecord {
  id: string;
  user_id?: string | null;
  role?: string | null;
  type: string;
  payload: unknown;
  created_at: Date;
  read: boolean;
}


