import React, { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { getFrontendConfig } from '../config';

interface AdminUser {
  userId: string;
  username?: string;
  groups: string[];
}

export const AdminConsole: React.FC = () => {
  const { accessToken } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [groupName, setGroupName] = useState('');

  useEffect(() => {
    if (!accessToken) return;
    const cfg = getFrontendConfig();
    const load = async () => {
      const resp = await fetch(`${cfg.apiBaseUrl}/admin/users`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (resp.ok) {
        const body = (await resp.json()) as { users: AdminUser[] };
        setUsers(body.users);
      }
    };
    void load();
  }, [accessToken]);

  const addToGroup = async (userId: string) => {
    if (!accessToken || !groupName.trim()) return;
    const cfg = getFrontendConfig();
    await fetch(
      `${cfg.apiBaseUrl}/admin/users/${encodeURIComponent(
        userId,
      )}/groups`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ groupName }),
      },
    );
  };

  return (
    <div>
      <h1>Admin Console</h1>
      <section>
        <h2>Users and Roles</h2>
        <label>
          Group name:
          <input
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />
        </label>
        <ul>
          {users.map((u) => (
            <li key={u.userId}>
              <strong>{u.username ?? u.userId}</strong> –{' '}
              {u.groups.join(', ') || 'no groups'}
              <button
                type="button"
                onClick={() => void addToGroup(u.userId)}
              >
                Add to group
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

