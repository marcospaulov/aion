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

export interface CourseSummary {
  id: string;
  institutionId: string;
  title: string;
  code: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCourseInput {
  title: string;
  code?: string;
  description?: string;
}

export interface UpdateCourseInput {
  title?: string;
  code?: string | null;
  description?: string | null;
}

export interface ClassSummary {
  id: string;
  institutionId: string;
  courseId: string;
  courseTitle: string;
  courseCode: string | null;
  name: string;
  term: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateClassInput {
  courseId: string;
  name: string;
  term?: string;
  description?: string;
}

export interface UpdateClassInput {
  courseId?: string;
  name?: string;
  term?: string | null;
  description?: string | null;
}

export interface ClassTeacherItem {
  id: string;
  institutionId: string;
  classId: string;
  userId: string;
  email: string;
  fullName: string;
  createdAt: string;
}

export interface ClassEnrollmentItem {
  id: string;
  institutionId: string;
  classId: string;
  userId: string;
  email: string;
  fullName: string;
  createdAt: string;
}

export interface AssignClassTeacherInput {
  userId: string;
}

export interface EnrollClassStudentInput {
  userId: string;
}

export interface LessonSummary {
  id: string;
  institutionId: string;
  classId: string;
  title: string;
  summary: string | null;
  position: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLessonInput {
  title: string;
  summary?: string;
  isPublished?: boolean;
}

export interface UpdateLessonInput {
  title?: string;
  summary?: string | null;
  isPublished?: boolean;
}

export interface ReorderLessonsInput {
  lessonIds: string[];
}

export interface MaterialSummary {
  id: string;
  institutionId: string;
  lessonId: string;
  type: MaterialType;
  title: string;
  contentMarkdown: string | null;
  externalUrl: string | null;
  youtubeVideoId: string | null;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMaterialInput {
  type: MaterialType;
  title: string;
  contentMarkdown?: string;
  externalUrl?: string;
  youtubeUrl?: string;
}

export interface UpdateMaterialInput {
  type?: MaterialType;
  title?: string;
  contentMarkdown?: string | null;
  externalUrl?: string | null;
  youtubeUrl?: string | null;
}

export interface ReorderMaterialsInput {
  materialIds: string[];
}
