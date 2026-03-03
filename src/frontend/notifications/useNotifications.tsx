import { useEffect } from 'react';
import { getFrontendConfig } from '../config';
import { useAuth } from '../auth/AuthContext';

export function useNotifications(onChange: () => void, intervalMs = 10000) {
  const { accessToken } = useAuth();

  useEffect(() => {
    if (!accessToken) return;
    const cfg = getFrontendConfig();
    let cancelled = false;
    const tick = async () => {
      try {
        const resp = await fetch(`${cfg.apiBaseUrl}/notifications`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (resp.ok && !cancelled) {
          onChange();
        }
      } catch {
        // Swallow errors; observability handled on backend
      }
    };
    const id = window.setInterval(() => {
      void tick();
    }, intervalMs);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [accessToken, intervalMs, onChange]);
}

