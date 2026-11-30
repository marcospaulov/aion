import type { AuthenticatedApiClient } from '../../../shared/api/client';
import type {
  CreateMembershipInput,
  InstitutionMemberItem,
  UpdateMembershipRoleInput,
} from '../../../shared/types';

export function fetchMemberships(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
): Promise<InstitutionMemberItem[]> {
  return request<InstitutionMemberItem[]>('/memberships', {
    institutionId,
  });
}

export function addMembership(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  input: CreateMembershipInput,
): Promise<InstitutionMemberItem> {
  return request<InstitutionMemberItem>('/memberships', {
    method: 'POST',
    institutionId,
    body: input,
  });
}

export function updateMembershipRole(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  membershipId: string,
  input: UpdateMembershipRoleInput,
): Promise<InstitutionMemberItem> {
  return request<InstitutionMemberItem>(`/memberships/${membershipId}`, {
    method: 'PATCH',
    institutionId,
    body: input,
  });
}

export function removeMembership(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  membershipId: string,
): Promise<void> {
  return request<void>(`/memberships/${membershipId}`, {
    method: 'DELETE',
    institutionId,
  });
}
