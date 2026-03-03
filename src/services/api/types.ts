import type { Principal } from '../../core/auth/rbac';

export interface ApiRequestLocals {
  principal?: Principal;
}
