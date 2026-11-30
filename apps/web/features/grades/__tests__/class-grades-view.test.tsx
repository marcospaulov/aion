import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ClassGradesView } from '../components/class-grades-view';

const mockRequest = vi.fn();

vi.mock('../../auth/hooks/use-authenticated-api', () => ({
  useAuthenticatedApi: () => ({
    isConfigured: true,
    isLoaded: true,
    isSignedIn: true,
    request: mockRequest,
  }),
}));

describe('ClassGradesView', () => {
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

  it('renders personal gradebook summary and entries for students', async () => {
    mockRequest
      .mockResolvedValueOnce(studentProfile)
      .mockResolvedValueOnce(classSummary)
      .mockResolvedValueOnce({
        classId: 'class-1',
        studentUserId: 'user-student',
        weightedAveragePercentage: 87.5,
        gradedCount: 2,
        totalAssessments: 2,
        entries: [
          {
            assessmentId: 'a-1',
            assessmentTitle: 'Quiz 1',
            assessmentType: 'QUIZ',
            maxScore: 10,
            weight: 1,
            dueDate: '2026-04-10',
            score: 8,
            percentage: 80,
            feedback: 'Good work',
            gradedAt: '2026-11-30T10:00:00.000Z',
          },
          {
            assessmentId: 'a-2',
            assessmentTitle: 'Midterm Exam',
            assessmentType: 'EXAM',
            maxScore: 100,
            weight: 3,
            dueDate: '2026-05-01',
            score: 90,
            percentage: 90,
            feedback: null,
            gradedAt: '2026-11-30T10:00:00.000Z',
          },
        ],
      });

    render(
      <ClassGradesView institutionSlug="alpha-academy" classId="class-1" />,
    );

    expect(await screen.findByText('87.5%')).toBeInTheDocument();
    expect(screen.getByText('Quiz 1')).toBeInTheDocument();
    expect(screen.getByText('8 / 10 (80%)')).toBeInTheDocument();
    expect(screen.getByText('Good work')).toBeInTheDocument();
    expect(screen.queryByText('Create Assessment')).not.toBeInTheDocument();
  });

  it('allows teachers to create an assessment and save student grades', async () => {
    const assessment = {
      id: 'a-1',
      institutionId: 'inst-1',
      classId: 'class-1',
      title: 'Midterm Exam',
      type: 'EXAM',
      description: null,
      maxScore: 100,
      weight: 2,
      dueDate: '2026-05-10',
      isPublished: true,
      createdAt: '2026-11-30T10:00:00.000Z',
      updatedAt: '2026-11-30T10:00:00.000Z',
    };

    mockRequest
      .mockResolvedValueOnce(teacherProfile)
      .mockResolvedValueOnce(classSummary)
      .mockResolvedValueOnce([assessment])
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
      .mockResolvedValueOnce([
        {
          id: 'g-1',
          institutionId: 'inst-1',
          assessmentId: 'a-1',
          studentUserId: 'user-student',
          studentFullName: 'Amelia Student',
          studentEmail: 'student@alpha.edu',
          score: 94,
          feedback: 'Excellent',
          gradedByUserId: 'user-teacher',
          createdAt: '2026-11-30T10:00:00.000Z',
          updatedAt: '2026-11-30T10:00:00.000Z',
        },
      ]);

    render(
      <ClassGradesView institutionSlug="alpha-academy" classId="class-1" />,
    );

    const scoreInput = await screen.findByLabelText(/Score \(0–100\)/i);
    fireEvent.change(scoreInput, { target: { value: '94' } });

    const feedbackInput = screen.getByLabelText(/Feedback \(optional\)/i);
    fireEvent.change(feedbackInput, { target: { value: 'Excellent' } });

    fireEvent.click(screen.getByRole('button', { name: /Save grades/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Saved 1 grade record for "Midterm Exam"/i),
      ).toBeInTheDocument();
    });
  });
});
