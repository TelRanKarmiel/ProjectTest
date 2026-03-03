import type { Request, Response } from 'express';
import type { IAdminUserDirectory } from '../../../ports';

export function createAdminRoutes(adminDirectory: IAdminUserDirectory) {
  return {
    /** GET /admin/users - list users and their groups only (no PHI). */
    async listUsers(_req: Request, res: Response): Promise<void> {
      try {
        const users = await adminDirectory.listUsers();
        res.json({ users });
      } catch (e) {
        res.status(500).json({ error: 'Failed to list users' });
      }
    },

    /** POST /admin/users/:userId/groups - add user to group. Body: { groupName: string } */
    async addUserToGroup(req: Request, res: Response): Promise<void> {
      const userId = req.params.userId;
      const groupName = (req.body?.groupName as string)?.trim();
      if (!userId || !groupName) {
        res.status(400).json({ error: 'userId and groupName required' });
        return;
      }
      try {
        await adminDirectory.addUserToGroup(userId, groupName);
        res.json({ ok: true });
      } catch {
        res.status(500).json({ error: 'Failed to add user to group' });
      }
    },

    /** DELETE /admin/users/:userId/groups/:groupName - remove user from group */
    async removeUserFromGroup(req: Request, res: Response): Promise<void> {
      const userId = req.params.userId;
      const groupName = req.params.groupName;
      if (!userId || !groupName) {
        res.status(400).json({ error: 'userId and groupName required' });
        return;
      }
      try {
        await adminDirectory.removeUserFromGroup(userId, groupName);
        res.json({ ok: true });
      } catch {
        res.status(500).json({ error: 'Failed to remove user from group' });
      }
    },
  };
}
