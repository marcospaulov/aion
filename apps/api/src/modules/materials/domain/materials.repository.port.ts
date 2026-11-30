import type { MaterialType } from '@repo/api';

import type { MaterialRecord } from '../../../shared/database/schema';

export const MATERIALS_REPOSITORY = Symbol('MATERIALS_REPOSITORY');

export interface MaterialsRepositoryPort {
  listByLessonInInstitution(
    institutionId: string,
    lessonId: string,
  ): Promise<MaterialRecord[]>;
  findByIdInInstitution(
    institutionId: string,
    materialId: string,
  ): Promise<MaterialRecord | null>;
  createInLesson(input: {
    institutionId: string;
    lessonId: string;
    type: MaterialType;
    title: string;
    contentMarkdown: string | null;
    externalUrl: string | null;
    youtubeVideoId: string | null;
  }): Promise<MaterialRecord>;
  updateInInstitution(
    institutionId: string,
    materialId: string,
    input: {
      type?: MaterialType;
      title?: string;
      contentMarkdown?: string | null;
      externalUrl?: string | null;
      youtubeVideoId?: string | null;
    },
  ): Promise<MaterialRecord | null>;
  deleteInInstitution(
    institutionId: string,
    materialId: string,
  ): Promise<boolean>;
  reorderInLesson(
    institutionId: string,
    lessonId: string,
    materialIds: string[],
  ): Promise<MaterialRecord[]>;
}
