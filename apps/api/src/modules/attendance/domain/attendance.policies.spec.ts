import { describe, expect, it } from 'vitest';

import { DomainValidationError } from '../../../shared/domain/domain-error';
import {
  computeAttendanceStats,
  validateAttendanceRecordUpsertPayload,
  validateAttendanceSessionCreatePayload,
  validateAttendanceSessionUpdatePayload,
} from './attendance.policies';

describe('attendance.policies', () => {
  it('normalizes valid attendance session creation payload', () => {
    const result = validateAttendanceSessionCreatePayload({
      title: '  Week 1 Lecture  ',
      sessionDate: '2026-03-10',
      lessonId: 'lesson-1',
      notes: '  Lab room B  ',
    });

    expect(result).toEqual({
      title: 'Week 1 Lecture',
      sessionDate: '2026-03-10',
      lessonId: 'lesson-1',
      notes: 'Lab room B',
    });
  });

  it('rejects invalid calendar dates and empty titles', () => {
    expect(() =>
      validateAttendanceSessionCreatePayload({
        title: '   ',
        sessionDate: '2026-03-10',
      }),
    ).toThrow(DomainValidationError);

    expect(() =>
      validateAttendanceSessionCreatePayload({
        title: 'Session',
        sessionDate: '2026-02-31',
      }),
    ).toThrow(DomainValidationError);
  });

  it('normalizes partial session updates and record upserts', () => {
    expect(
      validateAttendanceSessionUpdatePayload({
        title: '  Updated Session  ',
        lessonId: null,
      }),
    ).toEqual({
      title: 'Updated Session',
      lessonId: null,
    });

    expect(
      validateAttendanceRecordUpsertPayload({
        studentUserId: 'stu-1',
        status: 'LATE',
        notes: '  Arrived 5m late ',
      }),
    ).toEqual({
      studentUserId: 'stu-1',
      status: 'LATE',
      notes: 'Arrived 5m late',
    });
  });

  it('computes attendance counts and rate percentage accurately', () => {
    // 2 PRESENT + 1 LATE + 1 EXCUSED + 1 ABSENT + 1 unrecorded
    // Recorded = 5; attended (present+late+excused) = 4 => 80%
    const stats = computeAttendanceStats([
      'PRESENT',
      'PRESENT',
      'LATE',
      'EXCUSED',
      'ABSENT',
      null,
    ]);

    expect(stats).toEqual({
      totalSessions: 6,
      presentCount: 2,
      lateCount: 1,
      excusedCount: 1,
      absentCount: 1,
      unrecordedCount: 1,
      attendanceRatePercentage: 80,
    });

    expect(
      computeAttendanceStats([null, null]).attendanceRatePercentage,
    ).toBeNull();
  });
});
