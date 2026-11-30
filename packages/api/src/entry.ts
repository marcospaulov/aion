export const INSTITUTION_ROLES = ['MANAGER', 'TEACHER', 'STUDENT'] as const;

export type InstitutionRole = (typeof INSTITUTION_ROLES)[number];

export const MATERIAL_TYPES = ['MARKDOWN', 'YOUTUBE', 'EXTERNAL_LINK'] as const;

export type MaterialType = (typeof MATERIAL_TYPES)[number];

export interface HealthResponse {
  status: 'ok';
  service: 'aion-api';
}

export interface HealthReadinessResponse {
  status: 'ok' | 'error';
  service: 'aion-api';
  database: 'up' | 'down';
}

export interface ApiErrorResponse {
  statusCode: number;
  error: string;
  message: string | string[];
  code?: string;
  path?: string;
  timestamp?: string;
}

export interface InstitutionSummary {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserMembershipSummary {
  id: string;
  institutionId: string;
  institutionName: string;
  institutionSlug: string;
  role: InstitutionRole;
}

export interface CurrentUserProfileResponse {
  id: string;
  clerkUserId: string;
  email: string;
  fullName: string;
  memberships: UserMembershipSummary[];
}

export interface CreateInstitutionInput {
  name: string;
  slug?: string;
}

export interface UpdateInstitutionInput {
  name?: string;
  slug?: string;
}

export interface InstitutionMemberItem {
  id: string;
  institutionId: string;
  userId: string;
  email: string;
  fullName: string;
  role: InstitutionRole;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMembershipInput {
  email: string;
  fullName?: string;
  role: InstitutionRole;
}

export interface UpdateMembershipRoleInput {
  role: InstitutionRole;
}
