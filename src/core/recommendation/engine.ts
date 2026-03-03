import type { IoTEvent, Patient, RuleSet, Recommendation } from '../domain/models';
import type {
  IDatabaseClient,
  IRuleSetStore,
  IClinicalDataProvider,
  IAuditStore,
  IClock,
  ILogger,
  IEventPublisher,
} from '../../ports';
import type { AuditEntry } from '../domain/models';

interface RecommendationEngineDeps {
  db: IDatabaseClient;
  rules: IRuleSetStore;
  clinical: IClinicalDataProvider;
  audit: IAuditStore;
  clock: IClock;
  logger: ILogger;
  events: IEventPublisher;
}

interface ProtocolRule {
  id: string;
  minPainLevel: number;
  maxPainLevel: number;
  treatment: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
}

interface ProtocolPayload {
  rules: ProtocolRule[];
}

function selectRule(
  payload: ProtocolPayload,
  painLevel: number,
): ProtocolRule | null {
  const candidates = payload.rules.filter(
    (r) => painLevel >= r.minPainLevel && painLevel <= r.maxPainLevel,
  );
  if (candidates.length === 0) return null;
  const order = { HIGH: 3, MEDIUM: 2, LOW: 1 } as const;
  return candidates.sort(
    (a, b) => order[b.priority] - order[a.priority],
  )[0];
}

export async function processValidatedIoTEvent(
  event: IoTEvent,
  deps: RecommendationEngineDeps,
): Promise<Recommendation | null> {
  const patient = await deps.db.getPatientById(event.patientId);
  if (!patient) {
    deps.logger.warn('Recommendation skipped for unknown patient', {
      patientId: event.patientId,
      traceId: event.traceId,
    });
    return null;
  }

  const ruleSet = await deps.rules.getCurrentRuleSet();
  const payload = ruleSet.payload as ProtocolPayload;
  const chosen = selectRule(payload, event.painLevel);
  if (!chosen) {
    deps.logger.warn('No matching protocol rule for pain level', {
      painLevel: event.painLevel,
      traceId: event.traceId,
    });
    return null;
  }

  const clinicalContext = await deps.clinical.fetchClinicalContext(
    event.patientId,
  );

  const now = deps.clock.now();
  const rec: Recommendation = {
    id: event.idempotencyKey,
    patientId: event.patientId,
    sourceEventId: event.idempotencyKey,
    ruleSetId: ruleSet.id,
    ruleSetVersion: ruleSet.version,
    treatment: chosen.treatment,
    source: 'ENGINE',
    status: 'ASSIGNED',
    assignedByRole: 'SYSTEM',
    notes: undefined,
    priority: chosen.priority,
    state: 'PENDING_NURSE',
    createdAt: now,
    updatedAt: now,
  };

  await deps.db.saveRecommendation(rec);

  const auditEntry: AuditEntry = {
    id: `${event.idempotencyKey}-rec`,
    traceId: event.traceId,
    occurredAt: now,
    actorId: undefined,
    actorRole: undefined,
    type: 'recommendation_created',
    data: {
      // Use a hash or tokenised identifier in real implementation; for now keep separate from logs.
      patientIdHash: `patient-${rec.patientId}`,
      ruleSetId: rec.ruleSetId,
      ruleSetVersion: rec.ruleSetVersion,
      treatment: rec.treatment,
      priority: rec.priority,
      clinicalContextSummary: clinicalContext ? 'present' : 'missing',
    },
  };

  await deps.audit.append(auditEntry);

  await deps.events.publishDomainEvent('recommendation.created', {
    recommendationId: rec.id,
    patientId: rec.patientId,
    state: rec.state,
  });

  return rec;
}

