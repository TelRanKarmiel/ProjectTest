import type { Request, Response } from 'express';
import type {
  IDatabaseClient,
  IAuditStore,
  ILogger,
} from '../../../ports';
import type { ApiRequestLocals } from '../types';
import { authorize } from '../../../core/auth/rbac';
import type { ApprovalRole } from '../../../core/domain/models';
import { applyRecommendationTransition } from '../../../core/recommendation/stateMachine';

interface ApprovalBody {
  decision: 'APPROVED' | 'DECLINED';
  reason?: string;
}

export function createRecommendationRoutes(
  db: IDatabaseClient,
  audit: IAuditStore,
  logger: ILogger,
) {
  return {
    async nurseWorklist(
      _req: Request,
      res: Response<unknown, ApiRequestLocals>,
    ): Promise<void> {
      const principal = res.locals.principal;
      if (!principal) {
        res.status(401).json({ error: 'Not authenticated' });
        return;
      }
      const recs = await db.listPendingRecommendationsForRole('NURSE');
      const filtered = recs.filter((r) => {
        const decision = authorize(principal, 'READ', {
          type: 'RECOMMENDATION',
          ownerPatientId: r.patientId,
        });
        return decision.allowed;
      });
      res.json({
        recommendations: filtered.map((r) => ({
          id: r.id,
          patientId: r.patientId,
          treatment: r.treatment,
          state: r.state,
          createdAt: r.createdAt.toISOString(),
        })),
      });
    },

    async doctorWorklist(
      _req: Request,
      res: Response<unknown, ApiRequestLocals>,
    ): Promise<void> {
      const principal = res.locals.principal;
      if (!principal) {
        res.status(401).json({ error: 'Not authenticated' });
        return;
      }
      const recs = await db.listPendingRecommendationsForRole('DOCTOR');
      const filtered = recs.filter((r) => {
        const decision = authorize(principal, 'READ', {
          type: 'RECOMMENDATION',
          ownerPatientId: r.patientId,
        });
        return decision.allowed;
      });
      res.json({
        recommendations: filtered.map((r) => ({
          id: r.id,
          patientId: r.patientId,
          summary: r.treatment,
        })),
      });
    },

    async nurseDecision(
      req: Request,
      res: Response<unknown, ApiRequestLocals>,
    ): Promise<void> {
      const principal = res.locals.principal;
      if (!principal) {
        res.status(401).json({ error: 'Not authenticated' });
        return;
      }
      const id = req.params.id;
      const body = req.body as ApprovalBody;
      const rec = await db.getRecommendationById(id);
      if (!rec) {
        res.status(404).json({ error: 'Recommendation not found' });
        return;
      }
      const decision = authorize(principal, 'APPROVE_NURSE', {
        type: 'RECOMMENDATION',
        ownerPatientId: rec.patientId,
      });
      if (!decision.allowed) {
        res.status(403).json({ error: decision.reason });
        return;
      }
      const role: ApprovalRole = 'NURSE';
      const action =
        body.decision === 'APPROVED' ? 'NURSE_APPROVE' : 'NURSE_DECLINE';
      const updated = applyRecommendationTransition(rec, action, role);
      updated.notes = body.reason;
      await db.updateRecommendation(updated);
      const now = new Date();
      await audit.append({
        id: `${id}-nurse-${now.getTime()}`,
        traceId: id,
        occurredAt: now,
        actorId: principal.userId,
        actorRole: role,
        type: 'nurse_decision',
        data: {
          recommendationId: id,
          decision: body.decision,
        },
      });
      logger.info('Nurse decision recorded', { recommendationId: id });
      res.json({ ok: true });
    },

    async doctorDecision(
      req: Request,
      res: Response<unknown, ApiRequestLocals>,
    ): Promise<void> {
      const principal = res.locals.principal;
      if (!principal) {
        res.status(401).json({ error: 'Not authenticated' });
        return;
      }
      const id = req.params.id;
      const body = req.body as ApprovalBody;
      const rec = await db.getRecommendationById(id);
      if (!rec) {
        res.status(404).json({ error: 'Recommendation not found' });
        return;
      }
      const decision = authorize(principal, 'APPROVE_DOCTOR', {
        type: 'RECOMMENDATION',
        ownerPatientId: rec.patientId,
      });
      if (!decision.allowed) {
        res.status(403).json({ error: decision.reason });
        return;
      }
      const role: ApprovalRole = 'DOCTOR';
      const action =
        body.decision === 'APPROVED' ? 'DOCTOR_APPROVE' : 'DOCTOR_DECLINE';
      const updated = applyRecommendationTransition(rec, action, role);
      updated.notes = body.reason;
      await db.updateRecommendation(updated);
      const now = new Date();
      await audit.append({
        id: `${id}-doctor-${now.getTime()}`,
        traceId: id,
        occurredAt: now,
        actorId: principal.userId,
        actorRole: role,
        type: 'doctor_decision',
        data: {
          recommendationId: id,
          decision: body.decision,
        },
      });
      logger.info('Doctor decision recorded', { recommendationId: id });
      res.json({ ok: true });
    },
  };
}

