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
