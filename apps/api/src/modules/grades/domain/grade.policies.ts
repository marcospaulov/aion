import {
  ASSESSMENT_TYPES,
  type AssessmentType,
  type CreateAssessmentInput,
  type UpdateAssessmentInput,
  type UpsertGradeInput,
} from '@repo/api';

import { DomainValidationError } from '../../../shared/domain/domain-error';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ALLOWED_SCORE = 10000;
const MAX_ALLOWED_WEIGHT = 100;

export interface NormalizedAssessmentCreatePayload {
  title: string;
  type: AssessmentType;
  description: string | null;
  maxScore: number;
  weight: number;
  dueDate: string | null;
  isPublished: boolean;
}

export interface NormalizedAssessmentUpdatePayload {
  title?: string;
  type?: AssessmentType;
  description?: string | null;
  maxScore?: number;
  weight?: number;
  dueDate?: string | null;
  isPublished?: boolean;
}

export interface NormalizedGradeUpsertPayload {
  studentUserId: string;
  score: number;
  feedback: string | null;
}

function normalizeTitle(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new DomainValidationError('Assessment title is required');
  }
  if (trimmed.length > 255) {
    throw new DomainValidationError(
      'Assessment title must be 255 characters or fewer',
    );
  }
  return trimmed;
}

function normalizeOptionalText(raw: string | null | undefined): string | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeAssessmentType(raw: string): AssessmentType {
  if (!ASSESSMENT_TYPES.includes(raw as AssessmentType)) {
    throw new DomainValidationError(
      `Assessment type must be one of: ${ASSESSMENT_TYPES.join(', ')}`,
    );
  }
  return raw as AssessmentType;
}

function normalizeMaxScore(raw: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
    throw new DomainValidationError(
      'Assessment maxScore must be a positive number',
    );
  }
  if (raw > MAX_ALLOWED_SCORE) {
    throw new DomainValidationError(
      `Assessment maxScore cannot exceed ${MAX_ALLOWED_SCORE}`,
    );
  }
  return roundTwoDecimals(raw);
}

function normalizeWeight(raw: number | undefined): number {
  if (raw === undefined) {
    return 1;
  }
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
    throw new DomainValidationError(
      'Assessment weight must be a positive number',
    );
  }
  if (raw > MAX_ALLOWED_WEIGHT) {
    throw new DomainValidationError(
      `Assessment weight cannot exceed ${MAX_ALLOWED_WEIGHT}`,
    );
  }
  return roundTwoDecimals(raw);
}

function normalizeDueDate(raw: string | null | undefined): string | null {
  if (raw === undefined || raw === null) {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  if (!ISO_DATE_REGEX.test(trimmed)) {
    throw new DomainValidationError('Due date must use YYYY-MM-DD format');
  }
  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== trimmed
  ) {
    throw new DomainValidationError('Due date is not a valid calendar date');
  }
  return trimmed;
}

export function roundTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}

export function validateAssessmentCreatePayload(
  input: CreateAssessmentInput,
): NormalizedAssessmentCreatePayload {
  return {
    title: normalizeTitle(input.title),
    type: normalizeAssessmentType(input.type),
    description: normalizeOptionalText(input.description),
    maxScore: normalizeMaxScore(input.maxScore),
    weight: normalizeWeight(input.weight),
    dueDate: normalizeDueDate(input.dueDate),
    isPublished: input.isPublished ?? false,
  };
}

export function validateAssessmentUpdatePayload(
  input: UpdateAssessmentInput,
): NormalizedAssessmentUpdatePayload {
  const payload: NormalizedAssessmentUpdatePayload = {};

  if (input.title !== undefined) {
    payload.title = normalizeTitle(input.title);
  }
  if (input.type !== undefined) {
    payload.type = normalizeAssessmentType(input.type);
  }
  if (input.description !== undefined) {
    payload.description = normalizeOptionalText(input.description);
  }
  if (input.maxScore !== undefined) {
    payload.maxScore = normalizeMaxScore(input.maxScore);
  }
  if (input.weight !== undefined) {
    payload.weight = normalizeWeight(input.weight);
  }
  if (input.dueDate !== undefined) {
    payload.dueDate = normalizeDueDate(input.dueDate);
  }
  if (input.isPublished !== undefined) {
    payload.isPublished = Boolean(input.isPublished);
  }

  return payload;
}

export function validateGradeUpsertPayload(
  input: UpsertGradeInput,
  maxScore: number,
): NormalizedGradeUpsertPayload {
  const studentUserId = input.studentUserId?.trim();
  if (!studentUserId) {
    throw new DomainValidationError('Student user ID is required');
  }
  if (typeof input.score !== 'number' || !Number.isFinite(input.score)) {
    throw new DomainValidationError('Grade score must be a valid number');
  }
  if (input.score < 0 || input.score > maxScore) {
    throw new DomainValidationError(
      `Grade score must be between 0 and ${maxScore}`,
    );
  }

  return {
    studentUserId,
    score: roundTwoDecimals(input.score),
    feedback: normalizeOptionalText(input.feedback),
  };
}

export function computeScorePercentage(
  score: number,
  maxScore: number,
): number {
  if (maxScore <= 0) {
    return 0;
  }
  return roundTwoDecimals((score / maxScore) * 100);
}

export function computeWeightedAveragePercentage(
  entries: Array<{
    score: number | null;
    maxScore: number;
    weight: number;
  }>,
): number | null {
  let weightedSum = 0;
  let totalWeight = 0;

  for (const entry of entries) {
    if (entry.score === null || entry.maxScore <= 0 || entry.weight <= 0) {
      continue;
    }
    const pct = (entry.score / entry.maxScore) * 100;
    weightedSum += pct * entry.weight;
    totalWeight += entry.weight;
  }

  if (totalWeight === 0) {
    return null;
  }

  return roundTwoDecimals(weightedSum / totalWeight);
}
