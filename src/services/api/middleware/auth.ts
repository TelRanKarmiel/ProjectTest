import type { Request, Response, NextFunction } from 'express';
import type { ITokenValidator } from '../../../ports';
import type { Principal } from '../../../core/auth/rbac';
import type { ApiRequestLocals } from '../types';
import type { Role } from '../../../core/auth/rbac';

const BEARER_PREFIX = 'Bearer ';

function mapCognitoGroupsToRoles(groups: string[]): Role[] {
  const roleSet = new Set<Role>();
  const upper = (s: string) => s.toUpperCase();
  for (const g of groups) {
    const r = upper(g);
    if (r === 'NURSE' || r === 'DOCTOR' || r === 'ADMIN') roleSet.add(r as Role);
  }
  return Array.from(roleSet);
}

export function createAuthMiddleware(tokenValidator: ITokenValidator) {
  return async function authMiddleware(
    req: Request,
    res: Response<unknown, ApiRequestLocals>,
    next: NextFunction,
  ): Promise<void> {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith(BEARER_PREFIX)) {
      res.status(401).json({ error: 'Missing or invalid Authorization header' });
      return;
    }
    const token = authHeader.slice(BEARER_PREFIX.length);
    try {
      const { userId, roles: groupNames, attributes } = await tokenValidator.validate(token);
      const roles = mapCognitoGroupsToRoles(groupNames);
      const principal: Principal = {
        userId,
        roles,
        attributes: { ...attributes },
      };
      res.locals.principal = principal;
      next();
    } catch {
      res.status(401).json({ error: 'Invalid or expired token' });
    }
  };
}
