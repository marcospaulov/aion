import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ClassAttendanceView } from '../components/class-attendance-view';

const mockRequest = vi.fn();

vi.mock('../../auth/hooks/use-authenticated-api', () => ({
  useAuthenticatedApi: () => ({
    isConfigured: true,
    isLoaded: true,
    isSignedIn: true,
    request: mockRequest,
  }),
}));

describe('ClassAttendanceView', () => {
  const teacherProfile = {
    id: 'user-teacher',
    clerkUserId: 'clerk_teacher',
    email: 'teacher@alpha.edu',
    fullName: 'Grace Teacher',
    memberships: [
      {
        id: 'mem-teacher',
        institutionId: 'inst-1',
        institutionName: 'Alpha Academy',
        institutionSlug: 'alpha-academy',
        role: 'TEACHER',
      },
    ],
  };

  const studentProfile = {
    id: 'user-student',
    clerkUserId: 'clerk_student',
    email: 'student@alpha.edu',
    fullName: 'Amelia Student',
    memberships: [
      {
        id: 'mem-student',
        institutionId: 'inst-1',
        institutionName: 'Alpha Academy',
        institutionSlug: 'alpha-academy',
        role: 'STUDENT',
      },
    ],
  };

  const classSummary = {
    id: 'class-1',
    institutionId: 'inst-1',
    courseId: 'course-1',
    courseTitle: 'Physics',
    courseCode: 'PHYS-101',
    name: 'Morning Cohort',
    term: '2026.2',
    description: null,
    createdAt: '2026-11-30T10:00:00.000Z',
    updatedAt: '2026-11-30T10:00:00.000Z',
  };

  beforeEach(() => {
    mockRequest.mockReset();
  });

  it('renders attendance rate and session history for enrolled students', async () => {
    mockRequest
      .mockResolvedValueOnce(studentProfile)
      .mockResolvedValueOnce(classSummary)
      .mockResolvedValueOnce({
        classId: 'class-1',
        studentUserId: 'user-student',
        totalSessions: 2,
        presentCount: 1,
        lateCount: 0,
        excusedCount: 0,
        absentCount: 1,
        unrecordedCount: 0,
        attendanceRatePercentage: 50,
        entries: [
          {
            sessionId: 's-1',
            sessionTitle: 'Week 1 Lecture',
            sessionDate: '2026-04-01',
            lessonId: null,
            status: 'PRESENT',
            notes: null,
            recordedAt: '2026-11-30T10:00:00.000Z',
          },
          {
            sessionId: 's-2',
            sessionTitle: 'Week 2 Lab',
            sessionDate: '2026-04-08',
            lessonId: null,
            status: 'ABSENT',
            notes: 'Medical leave',
            recordedAt: '2026-11-30T10:00:00.000Z',
          },
        ],
      });

    render(
      <ClassAttendanceView institutionSlug="alpha-academy" classId="class-1" />,
    );

    expect(await screen.findByText('50%')).toBeInTheDocument();
    expect(screen.getByText('Week 1 Lecture')).toBeInTheDocument();
    expect(screen.getByText('Medical leave')).toBeInTheDocument();
    expect(
      screen.queryByText('Create Attendance Session'),
    ).not.toBeInTheDocument();
  });

  it('allows teachers to record attendance statuses for enrolled students', async () => {
    mockRequest
      .mockResolvedValueOnce(teacherProfile)
      .mockResolvedValueOnce(classSummary)
      .mockResolvedValueOnce([
        {
          id: 's-1',
          institutionId: 'inst-1',
          classId: 'class-1',
          lessonId: null,
          title: 'Week 1 Lecture',
          sessionDate: '2026-04-01',
          notes: null,
          createdAt: '2026-11-30T10:00:00.000Z',
          updatedAt: '2026-11-30T10:00:00.000Z',
        },
      ])
      .mockResolvedValueOnce([
        {
          id: 'enr-1',
          institutionId: 'inst-1',
          classId: 'class-1',
          userId: 'user-student',
          email: 'student@alpha.edu',
          fullName: 'Amelia Student',
          createdAt: '2026-11-30T10:00:00.000Z',
        },
      ])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          id: 'r-1',
          institutionId: 'inst-1',
          sessionId: 's-1',
          studentUserId: 'user-student',
          studentFullName: 'Amelia Student',
          studentEmail: 'student@alpha.edu',
          status: 'LATE',
          notes: 'Bus delay',
          recordedByUserId: 'user-teacher',
          createdAt: '2026-11-30T10:00:00.000Z',
          updatedAt: '2026-11-30T10:00:00.000Z',
        },
      ]);

    render(
      <ClassAttendanceView institutionSlug="alpha-academy" classId="class-1" />,
    );

    const statusSelect = await screen.findByLabelText(/Status/i);
    fireEvent.change(statusSelect, { target: { value: 'LATE' } });

    const noteInput = screen.getByLabelText(/^Notes \(optional\)$/i);
    fireEvent.change(noteInput, { target: { value: 'Bus delay' } });

    fireEvent.click(screen.getByRole('button', { name: /Save attendance/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Saved attendance for 1 student in "Week 1 Lecture"/i),
      ).toBeInTheDocument();
    });
  });
});
