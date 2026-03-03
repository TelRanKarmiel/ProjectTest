import type { Context, Callback } from 'aws-lambda';
import type { IDatabaseClient, ILogger, IQueueClient } from '../../ports';
import type { Recommendation } from '../../core/domain/models';

export interface ApprovalRoutingDeps {
  db: IDatabaseClient;
  logger: ILogger;
  queue: IQueueClient;
  nurseTopic: string;
  doctorTopic: string;
}

export function createApprovalRoutingHandler(deps: ApprovalRoutingDeps) {
  return async (
    _event: unknown,
    _context: Context,
    _cb: Callback,
  ): Promise<void> => {
    // For simplicity, route based on current DB state; in production this
    // would typically be triggered by change events or scheduled scans.
    const nursePending = await deps.db.listPendingRecommendationsForRole(
      'NURSE',
    );
    const doctorPending = await deps.db.listPendingRecommendationsForRole(
      'DOCTOR',
    );

    await routeToRole(nursePending, 'NURSE', deps);
    await routeToRole(doctorPending, 'DOCTOR', deps);
  };
}

async function routeToRole(
  recs: Recommendation[],
  role: 'NURSE' | 'DOCTOR',
  deps: ApprovalRoutingDeps,
): Promise<void> {
  const topic = role === 'NURSE' ? deps.nurseTopic : deps.doctorTopic;
  for (const r of recs) {
    await deps.queue.publish(topic, {
      recommendationId: r.id,
      patientId: r.patientId,
      state: r.state,
    });
    deps.logger.info('Approval routed', {
      recommendationId: r.id,
      role,
    });
  }
}

