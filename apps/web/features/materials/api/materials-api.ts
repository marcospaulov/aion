import type { AuthenticatedApiClient } from '../../../shared/api/client';
import type {
  CreateMaterialInput,
  MaterialSummary,
  ReorderMaterialsInput,
  UpdateMaterialInput,
} from '../../../shared/types';

export function fetchLessonMaterials(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  lessonId: string,
): Promise<MaterialSummary[]> {
  return request<MaterialSummary[]>(`/lessons/${lessonId}/materials`, {
    institutionId,
  });
}

export function createMaterial(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  lessonId: string,
  input: CreateMaterialInput,
): Promise<MaterialSummary> {
  return request<MaterialSummary>(`/lessons/${lessonId}/materials`, {
    method: 'POST',
    institutionId,
    body: input,
  });
}

export function updateMaterial(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  materialId: string,
  input: UpdateMaterialInput,
): Promise<MaterialSummary> {
  return request<MaterialSummary>(`/materials/${materialId}`, {
    method: 'PATCH',
    institutionId,
    body: input,
  });
}

export function deleteMaterial(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  materialId: string,
): Promise<void> {
  return request<void>(`/materials/${materialId}`, {
    method: 'DELETE',
    institutionId,
  });
}

export function reorderLessonMaterials(
  request: AuthenticatedApiClient['request'],
  institutionId: string,
  lessonId: string,
  input: ReorderMaterialsInput,
): Promise<MaterialSummary[]> {
  return request<MaterialSummary[]>(`/lessons/${lessonId}/materials/reorder`, {
    method: 'PATCH',
    institutionId,
    body: input,
  });
}
