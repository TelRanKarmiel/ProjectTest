import type { AuditEntry } from '../domain/models';

export interface AiTrainingRecord {
  datasetId: string;
  patientHash?: string;
  actorRole?: string;
  actionType: string;
  timestamp: string;
  ruleSetId?: string;
  ruleSetVersion?: string;
  treatment?: string;
  priority?: string;
  outcome?: string;
}

export interface AiTransformConfig {
  datasetId: string;
}

export function toAiTrainingRecord(
  entry: AuditEntry,
  cfg: AiTransformConfig,
): AiTrainingRecord {
  const base: AiTrainingRecord = {
    datasetId: cfg.datasetId,
    patientHash: undefined,
    actorRole: entry.actorRole,
    actionType: entry.type,
    timestamp: entry.occurredAt.toISOString(),
    ruleSetId: undefined,
    ruleSetVersion: undefined,
    treatment: undefined,
    priority: undefined,
    outcome: undefined,
  };

  const d = entry.data;
  if (d.patientIdHash && typeof d.patientIdHash === 'string') {
    base.patientHash = d.patientIdHash;
  }
  if (d.ruleSetId && typeof d.ruleSetId === 'string') {
    base.ruleSetId = d.ruleSetId;
  }
  if (d.ruleSetVersion && typeof d.ruleSetVersion === 'string') {
    base.ruleSetVersion = d.ruleSetVersion;
  }
  if (d.treatment && typeof d.treatment === 'string') {
    base.treatment = d.treatment;
  }
  if (d.priority && typeof d.priority === 'string') {
    base.priority = d.priority;
  }
  if (d.outcome && typeof d.outcome === 'string') {
    base.outcome = d.outcome;
  }

  return base;
}

