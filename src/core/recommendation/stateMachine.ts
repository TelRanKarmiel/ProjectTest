import type { Recommendation, ApprovalRole } from '../domain/models';

export type RecommendationTransitionAction =
  | 'NURSE_APPROVE'
  | 'NURSE_DECLINE'
  | 'DOCTOR_APPROVE'
  | 'DOCTOR_DECLINE';

export function applyRecommendationTransition(
  rec: Recommendation,
  action: RecommendationTransitionAction,
  actorRole: ApprovalRole,
): Recommendation {
  const next: Recommendation = { ...rec, updatedAt: new Date() };

  switch (action) {
    case 'NURSE_APPROVE':
      if (rec.state !== 'PENDING_NURSE') {
        throw new Error('Invalid state for nurse approval');
      }
      next.state = 'NURSE_APPROVED';
      next.status = 'PENDING';
      next.assignedByRole = actorRole;
      return next;
    case 'NURSE_DECLINE':
      if (rec.state !== 'PENDING_NURSE') {
        throw new Error('Invalid state for nurse decline');
      }
      next.state = 'DECLINED';
      next.status = 'REJECTED';
      next.assignedByRole = actorRole;
      return next;
    case 'DOCTOR_APPROVE':
      if (rec.state !== 'PENDING_DOCTOR' && rec.state !== 'NURSE_APPROVED') {
        throw new Error('Invalid state for doctor approval');
      }
      next.state = 'DOCTOR_APPROVED';
      next.status = 'ASSIGNED';
      next.assignedByRole = actorRole;
      return next;
    case 'DOCTOR_DECLINE':
      if (rec.state !== 'PENDING_DOCTOR' && rec.state !== 'NURSE_APPROVED') {
        throw new Error('Invalid state for doctor decline');
      }
      next.state = 'DECLINED';
      next.status = 'REJECTED';
      next.assignedByRole = actorRole;
      return next;
    default:
      throw new Error('Unknown transition action');
  }
}

