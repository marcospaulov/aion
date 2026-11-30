import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ClassLessonsView } from '../components/class-lessons-view';

const mockRequest = vi.fn();

vi.mock('../../auth/hooks/use-authenticated-api', () => ({
  useAuthenticatedApi: () => ({
    isConfigured: true,
    isLoaded: true,
    isSignedIn: true,
    request: mockRequest,
  }),
}));

describe('ClassLessonsView', () => {
  const studentProfile = {
    id: 'user-3',
    clerkUserId: 'clerk_3',
    email: 'stu@alpha.edu',
    fullName: 'Amelia Student',
    memberships: [
      {
        id: 'mem-3',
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

  it('navigates ordered published lessons for enrolled students', async () => {
    const user = userEvent.setup();
    mockRequest
      .mockResolvedValueOnce(studentProfile)
      .mockResolvedValueOnce(classSummary)
      .mockResolvedValueOnce([
        {
          id: 'lesson-1',
          institutionId: 'inst-1',
          classId: 'class-1',
          title: 'Kinematics',
          summary: 'Motion basics',
          position: 0,
          isPublished: true,
          createdAt: '2026-11-30T10:00:00.000Z',
          updatedAt: '2026-11-30T10:00:00.000Z',
        },
        {
          id: 'lesson-2',
          institutionId: 'inst-1',
          classId: 'class-1',
          title: 'Dynamics',
          summary: 'Forces and Newton laws',
          position: 1,
          isPublished: true,
          createdAt: '2026-11-30T10:00:00.000Z',
          updatedAt: '2026-11-30T10:00:00.000Z',
        },
      ])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);

    render(
      <ClassLessonsView institutionSlug="alpha-academy" classId="class-1" />,
    );

    expect(await screen.findByText('Lesson 1 of 2')).toBeInTheDocument();
    expect(screen.getByText('Motion basics')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Next lesson/i }));

    expect(screen.getByText('Lesson 2 of 2')).toBeInTheDocument();
    expect(screen.getByText('Forces and Newton laws')).toBeInTheDocument();
  });

  it('renders an empty state when no published lessons exist', async () => {
    mockRequest
      .mockResolvedValueOnce(studentProfile)
      .mockResolvedValueOnce(classSummary)
      .mockResolvedValueOnce([]);

    render(
      <ClassLessonsView institutionSlug="alpha-academy" classId="class-1" />,
    );

    expect(
      await screen.findByText('No published lessons yet'),
    ).toBeInTheDocument();
  });
});
