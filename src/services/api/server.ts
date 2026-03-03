import express from 'express';
import { createAuthMiddleware } from './middleware/auth';
import { requireAdmin } from './middleware/authorize';
import { health } from './routes/health';
import { createAdminRoutes } from './routes/admin';
import { createRecommendationRoutes } from './routes/recommendations';
import type {
  ITokenValidator,
  IAdminUserDirectory,
  ILogger,
  IDatabaseClient,
  IAuditStore,
} from '../../ports';
import { RdsNotificationStore, type SqlClient } from '../../adapters/rds/repositories';

export interface ApiServerDeps {
  tokenValidator: ITokenValidator;
  adminDirectory: IAdminUserDirectory;
  logger: ILogger;
  db?: IDatabaseClient;
  audit?: IAuditStore;
  sqlClient?: SqlClient;
}

export function createApp(deps: ApiServerDeps): express.Application {
  const app = express();
  app.use(express.json());

  const auth = createAuthMiddleware(deps.tokenValidator);

  app.get('/health', health);

  const adminRoutes = createAdminRoutes(deps.adminDirectory);
  app.get('/admin/users', auth, requireAdmin, adminRoutes.listUsers.bind(adminRoutes));
  app.post('/admin/users/:userId/groups', auth, requireAdmin, adminRoutes.addUserToGroup.bind(adminRoutes));
  app.delete('/admin/users/:userId/groups/:groupName', auth, requireAdmin, adminRoutes.removeUserFromGroup.bind(adminRoutes));

  if (deps.db && deps.audit) {
    const recRoutes = createRecommendationRoutes(deps.db, deps.audit, deps.logger);
    app.get('/recommendations', auth, recRoutes.nurseWorklist.bind(recRoutes));
    app.get('/doctor/recommendations', auth, recRoutes.doctorWorklist.bind(recRoutes));
    app.post(
      '/recommendations/:id/nurse-decision',
      auth,
      recRoutes.nurseDecision.bind(recRoutes),
    );
    app.post(
      '/recommendations/:id/doctor-decision',
      auth,
      recRoutes.doctorDecision.bind(recRoutes),
    );
  }

  if (deps.sqlClient) {
    const store = new RdsNotificationStore(deps.sqlClient);
    app.get('/notifications', auth, async (req, res) => {
      const principal = (res as any).locals.principal;
      if (!principal) {
        res.status(401).json({ error: 'Not authenticated' });
        return;
      }
      const records = await store.listForPrincipal(
        principal.userId,
        principal.roles,
      );
      res.json({
        notifications: records.map((r) => ({
          id: r.id,
          type: r.type,
          payload: r.payload,
          createdAt: r.created_at.toISOString(),
        })),
      });
      await store.markAllRead(principal.userId, principal.roles);
    });
  }

  return app;
}
