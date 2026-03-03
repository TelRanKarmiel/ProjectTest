import type {
  Patient,
  Device,
  IoTEvent,
  Recommendation,
  Approval,
  AuditEntry,
  RuleSet,
} from '../core/domain/models';

export interface IDatabaseClient {
  getPatientById(id: string): Promise<Patient | null>;
  savePatient(patient: Patient): Promise<void>;

  getDeviceById(id: string): Promise<Device | null>;
  saveDevice(device: Device): Promise<void>;

  saveIoTEvent(event: IoTEvent): Promise<void>;

  saveRecommendation(recommendation: Recommendation): Promise<void>;
  getRecommendationById(id: string): Promise<Recommendation | null>;
  updateRecommendation(recommendation: Recommendation): Promise<void>;

  saveApproval(approval: Approval): Promise<void>;
  listPendingRecommendationsForRole(
    role: 'NURSE' | 'DOCTOR',
  ): Promise<Recommendation[]>;
}

export interface IAuditStore {
  append(entry: AuditEntry): Promise<void>;
}

export interface IRuleSetStore {
  getCurrentRuleSet(): Promise<RuleSet>;
  getRuleSetById(id: string, version: string): Promise<RuleSet | null>;
}

export interface IQueueClient {
  publish(topic: string, message: unknown): Promise<void>;
}

export interface IEventPublisher {
  publishDomainEvent(type: string, payload: unknown): Promise<void>;
}

export interface IUserDirectory {
  getUserRoles(userId: string): Promise<string[]>;
}

/** Admin-only: list users and manage group membership. No PHI in responses. */
export interface IAdminUserDirectory {
  listUsers(): Promise<{ userId: string; username?: string; groups: string[] }[]>;
  addUserToGroup(userId: string, groupName: string): Promise<void>;
  removeUserFromGroup(userId: string, groupName: string): Promise<void>;
}

export interface ITokenValidator {
  validate(
    token: string,
  ): Promise<{ userId: string; roles: string[]; attributes: Record<string, unknown> }>;
}

export interface IClinicalDataProvider {
  fetchClinicalContext(patientId: string): Promise<Record<string, unknown>>;
}

export interface IClock {
  now(): Date;
}

export interface ILogger {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
}

export interface ITracer {
  startSpan(name: string, meta?: Record<string, unknown>): { end(): void };
}

