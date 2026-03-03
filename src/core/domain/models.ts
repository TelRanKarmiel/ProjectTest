export interface Patient {
  id: string;
  externalReference?: string;
  // PHI fields like name or DOB should be modeled but carefully controlled in adapters, not logged
}

export interface Device {
  id: string;
  patientId: string;
  isActive: boolean;
}

export interface IoTEvent {
  idempotencyKey: string;
  patientId: string;
  deviceId: string;
  painLevel: number; // 1–10
  occurredAt: Date;
  traceId: string;
}

export type RecommendationState =
  | 'CREATED'
  | 'PENDING_NURSE'
  | 'NURSE_APPROVED'
  | 'PENDING_DOCTOR'
  | 'DOCTOR_APPROVED'
  | 'DECLINED'
  | 'SUPERSEDED';

export interface RuleSet {
  id: string;
  version: string;
  // Opaque rule payload loaded from S3 JSON derived from the protocol CSV.
  payload: unknown;
}

export interface Recommendation {
  id: string;
  patientId: string;
  sourceEventId: string;
  ruleSetId: string;
  ruleSetVersion: string;
  // High-level treatment string, aligned with protocol mapping (e.g., regimen name).
  treatment: string;
  // Source of the recommendation (e.g., 'ENGINE', 'MANUAL_OVERRIDE').
  source: string;
  // Lifecycle status for high-level reporting (assigned to nurse/doctor, pending, rejected).
  status: 'ASSIGNED' | 'PENDING' | 'REJECTED';
  // Which role the recommendation is currently assigned to, if any.
  assignedByRole: ApprovalRole | 'SYSTEM';
  notes?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  state: RecommendationState;
  createdAt: Date;
  updatedAt: Date;
}

export type ApprovalRole = 'NURSE' | 'DOCTOR';

export interface Approval {
  id: string;
  recommendationId: string;
  role: ApprovalRole;
  actorId: string;
  decision: 'APPROVED' | 'DECLINED';
  reason?: string;
  createdAt: Date;
}

export interface AuditEntry {
  id: string;
  traceId: string;
  occurredAt: Date;
  actorId?: string;
  actorRole?: string;
  type: string;
  // Payload should avoid raw PHI; store references and minimal context only
  data: Record<string, unknown>;
}

