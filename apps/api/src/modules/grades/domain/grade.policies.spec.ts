import { describe, expect, it } from 'vitest';

import { DomainValidationError } from '../../../shared/domain/domain-error';
import {
  computeScorePercentage,
  computeWeightedAveragePercentage,
  validateAssessmentCreatePayload,
  validateAssessmentUpdatePayload,
  validateGradeUpsertPayload,
} from './grade.policies';

describe('grade.policies', () => {
  it('normalizes valid assessment creation payload', () => {
    const result = validateAssessmentCreatePayload({
      title: '  Midterm Exam  ',
      type: 'EXAM',
      description: '  Chapters 1 to 4  ',
      maxScore: 100,
      weight: 2.5,
      dueDate: '2026-05-15',
      isPublished: true,
    });

    expect(result).toEqual({
      title: 'Midterm Exam',
      type: 'EXAM',
      description: 'Chapters 1 to 4',
      maxScore: 100,
      weight: 2.5,
      dueDate: '2026-05-15',
      isPublished: true,
    });
  });

  it('defaults weight to 1 and isPublished to false when omitted', () => {
    const result = validateAssessmentCreatePayload({
      title: 'Quiz 1',
      type: 'QUIZ',
      maxScore: 10,
    });

    expect(result.weight).toBe(1);
    expect(result.isPublished).toBe(false);
    expect(result.dueDate).toBeNull();
    expect(result.description).toBeNull();
  });

  it('rejects non-positive maxScore or invalid calendar dueDate', () => {
    expect(() =>
      validateAssessmentCreatePayload({
        title: 'Bad Max',
        type: 'ASSIGNMENT',
        maxScore: 0,
      }),
    ).toThrow(DomainValidationError);

    expect(() =>
      validateAssessmentCreatePayload({
        title: 'Bad Date',
        type: 'ASSIGNMENT',
        maxScore: 10,
        dueDate: '2026-02-30',
      }),
    ).toThrow(DomainValidationError);
  });

  it('validates partial assessment updates cleanly', () => {
    const result = validateAssessmentUpdatePayload({
      title: '  Updated Exam ',
      dueDate: null,
      isPublished: true,
    });

    expect(result).toEqual({
      title: 'Updated Exam',
      dueDate: null,
      isPublished: true,
    });
  });

  it('validates grade scores within [0, maxScore]', () => {
    expect(
      validateGradeUpsertPayload(
        { studentUserId: 'stu-1', score: 87.556, feedback: '  Nice work!  ' },
        100,
      ),
    ).toEqual({
      studentUserId: 'stu-1',
      score: 87.56,
      feedback: 'Nice work!',
    });

    expect(() =>
      validateGradeUpsertPayload({ studentUserId: 'stu-1', score: -1 }, 100),
    ).toThrow(DomainValidationError);

    expect(() =>
      validateGradeUpsertPayload({ studentUserId: 'stu-1', score: 100.5 }, 100),
    ).toThrow(DomainValidationError);
  });

  it('computes score percentage and weighted average accurately', () => {
    expect(computeScorePercentage(18, 20)).toBe(90);

    // Entry 1: 80/100 (80%) weight 1
    // Entry 2: 18/20 (90%) weight 3
    // Entry 3: ungraded (ignored)
    // Weighted avg = (80*1 + 90*3) / (1 + 3) = 350 / 4 = 87.5
    const avg = computeWeightedAveragePercentage([
      { score: 80, maxScore: 100, weight: 1 },
      { score: 18, maxScore: 20, weight: 3 },
      { score: null, maxScore: 50, weight: 2 },
    ]);

    expect(avg).toBe(87.5);
    expect(
      computeWeightedAveragePercentage([
        { score: null, maxScore: 100, weight: 1 },
      ]),
    ).toBeNull();
  });
});
