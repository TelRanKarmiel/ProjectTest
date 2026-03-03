import React, { createContext, useContext, useEffect, useState } from 'react';
import { getFrontendConfig } from '../config';

export type Role = 'NURSE' | 'DOCTOR' | 'ADMIN';

export interface AuthState {
  userId: string | null;
  roles: Role[];
  accessToken: string | null;
  loading: boolean;
}

interface AuthContextValue extends AuthState {
  login: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function parseJwt(token: string): unknown {
  try {
    const [, payload] = token.split('.');
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json);
  } catch {
    return {};
  }
}

function extractRolesFromToken(token: string): Role[] {
  const payload = parseJwt(token) as { [key: string]: unknown };
  const groups = (payload['cognito:groups'] as string[] | undefined) ?? [];
  const roles: Role[] = [];
  for (const g of groups) {
    const upper = g.toUpperCase();
    if (upper === 'NURSE' || upper === 'DOCTOR' || upper === 'ADMIN') {
      roles.push(upper as Role);
    }
  }
  return roles;
}

function extractSubFromToken(token: string): string | null {
  const payload = parseJwt(token) as { [key: string]: unknown };
  const sub = payload.sub;
  return typeof sub === 'string' ? sub : null;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<AuthState>({
    userId: null,
    roles: [],
    accessToken: null,
    loading: true,
  });

  useEffect(() => {
    const stored = sessionStorage.getItem('accessToken');
    if (stored) {
      const roles = extractRolesFromToken(stored);
      const userId = extractSubFromToken(stored);
      setState({
        userId,
        roles,
        accessToken: stored,
        loading: false,
      });
    } else {
      setState((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  const login = () => {
    const cfg = getFrontendConfig();
    const url = new URL(`https://${cfg.cognitoDomain}/oauth2/authorize`);
    url.searchParams.set('response_type', 'token');
    url.searchParams.set('client_id', cfg.clientId);
    url.searchParams.set('redirect_uri', cfg.redirectUri);
    url.searchParams.set('scope', 'openid');
    window.location.href = url.toString();
  };

  const logout = () => {
    sessionStorage.removeItem('accessToken');
    setState({
      userId: null,
      roles: [],
      accessToken: null,
      loading: false,
    });
  };

  const value: AuthContextValue = {
    ...state,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}

