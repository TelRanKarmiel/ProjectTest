export type Role = 'NURSE' | 'DOCTOR' | 'ADMIN';

export interface Attributes {
  wards?: string[];
  patients?: string[];
  [key: string]: unknown;
}

export interface Principal {
  userId: string;
  roles: Role[];
  attributes: Attributes;
}

export type ResourceType =
  | 'PATIENT'
  | 'RECOMMENDATION'
  | 'APPROVAL'
  | 'ADMIN_USER';

export interface ResourceContext {
  type: ResourceType;
  ownerPatientId?: string;
}

export type Action =
  | 'READ'
  | 'WRITE'
  | 'APPROVE_NURSE'
  | 'APPROVE_DOCTOR'
  | 'ADMIN_MANAGE_USER';

export interface AuthorizationDecision {
  allowed: boolean;
  reason: string;
}

export function authorize(
  principal: Principal,
  action: Action,
  resource: ResourceContext,
): AuthorizationDecision {
  // Admins manage users only, never see PHI.
  if (action === 'ADMIN_MANAGE_USER') {
    const isAdmin = principal.roles.includes('ADMIN');
    return isAdmin
      ? { allowed: true, reason: 'Admin managing users' }
      : { allowed: false, reason: 'Only admins may manage users' };
  }

  // Admins are never allowed to access PHI resources.
  if (principal.roles.includes('ADMIN')) {
    return { allowed: false, reason: 'Admins cannot access PHI resources' };
  }

  const isNurse = principal.roles.includes('NURSE');
  const isDoctor = principal.roles.includes('DOCTOR');

  // Nurses can read/write/approve within their patient panel.
  if (isNurse) {
    if (action === 'APPROVE_NURSE') {
      return isPatientInScope(principal, resource)
        ? { allowed: true, reason: 'Nurse approving in-scope patient' }
        : { allowed: false, reason: 'Patient not in nurse scope' };
    }

    if (action === 'READ' || action === 'WRITE') {
      return isPatientInScope(principal, resource)
        ? { allowed: true, reason: 'Nurse accessing in-scope patient' }
        : { allowed: false, reason: 'Patient not in nurse scope' };
    }
  }

  // Doctors can read/write and perform doctor approvals for in-scope patients.
  if (isDoctor) {
    if (action === 'APPROVE_DOCTOR') {
      return isPatientInScope(principal, resource)
        ? { allowed: true, reason: 'Doctor approving in-scope patient' }
        : { allowed: false, reason: 'Patient not in doctor scope' };
    }

    if (action === 'READ' || action === 'WRITE') {
      return isPatientInScope(principal, resource)
        ? { allowed: true, reason: 'Doctor accessing in-scope patient' }
        : { allowed: false, reason: 'Patient not in doctor scope' };
    }
  }

  return { allowed: false, reason: 'No matching permission' };
}

function isPatientInScope(
  principal: Principal,
  resource: ResourceContext,
): boolean {
  if (!resource.ownerPatientId) return false;
  const panel = principal.attributes.patients ?? [];
  return panel.includes(resource.ownerPatientId);
}

