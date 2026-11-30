import type { AuthenticatedApiClient } from '../../../shared/api/client';
import type {
  CreateInstitutionInput,
  CurrentUserProfileResponse,
  InstitutionSummary,
  UpdateInstitutionInput,
} from '../../../shared/types';

export function fetchCurrentUserProfile(
  request: AuthenticatedApiClient['request'],
): Promise<CurrentUserProfileResponse> {
  return request<CurrentUserProfileResponse>('/me');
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
