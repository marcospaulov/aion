import type { AuthenticatedApiClient } from '../../../shared/api/client';
import type {
  CreateInstitutionInput,
  CurrentUserProfileResponse,
  InstitutionSummary,
  UpdateInstitutionInput,
  UserMembershipSummary,
} from '../../../shared/types';

export function fetchCurrentUserProfile(
  request: AuthenticatedApiClient['request'],
): Promise<CurrentUserProfileResponse> {
  return request<CurrentUserProfileResponse>('/me');
}

export async function resolveInstitutionMembership(
  request: AuthenticatedApiClient['request'],
  institutionSlug: string,
): Promise<UserMembershipSummary | null> {
  const profile = await fetchCurrentUserProfile(request);
  return (
    profile.memberships.find(
      (item) => item.institutionSlug === institutionSlug,
    ) ?? null
  );
}

export function createInstitution(
  request: AuthenticatedApiClient['request'],
  input: CreateInstitutionInput,
): Promise<InstitutionSummary> {
  return request<InstitutionSummary>('/institutions', {
    method: 'POST',
    body: input,
  });
}

export function fetchCurrentInstitution(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
): Promise<InstitutionSummary> {
  return request<InstitutionSummary>('/institutions/current', {
    institutionId,
  });
}

export function updateCurrentInstitution(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  input: UpdateInstitutionInput,
): Promise<InstitutionSummary> {
  return request<InstitutionSummary>('/institutions/current', {
    method: 'PATCH',
    institutionId,
    body: input,
  });
}
