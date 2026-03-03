import type { Request, Response, NextFunction } from 'express';
import { authorize, type Action, type ResourceContext } from '../../../core/auth/rbac';
import type { ApiRequestLocals } from '../types';

export function requireAction(action: Action, resource: ResourceContext) {
  return function authorizeMiddleware(
    _req: Request,
    res: Response<unknown, ApiRequestLocals>,
    next: NextFunction,
  ): void {
    const principal = res.locals.principal;
    if (!principal) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    const decision = authorize(principal, action, resource);
    if (!decision.allowed) {
      res.status(403).json({ error: decision.reason });
      return;
    }
    next();
  };
}

/** Use for admin-only routes: requires ADMIN and resource type ADMIN_USER. */
export function requireAdmin(
  _req: Request,
  res: Response<unknown, ApiRequestLocals>,
  next: NextFunction,
): void {
  const principal = res.locals.principal;
  if (!principal) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  const decision = authorize(principal, 'ADMIN_MANAGE_USER', { type: 'ADMIN_USER' });
  if (!decision.allowed) {
    res.status(403).json({ error: decision.reason });
    return;
  }
  next();
}
