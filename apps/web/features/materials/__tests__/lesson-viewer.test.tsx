import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LessonViewer } from '../components/lesson-viewer';

const mockRequest = vi.fn();

vi.mock('../../auth/hooks/use-authenticated-api', () => ({
  useAuthenticatedApi: () => ({
    isConfigured: true,
    isLoaded: true,
    isSignedIn: true,
    request: mockRequest,
  }),
}));

describe('LessonViewer', () => {
  const studentProfile = {
    id: 'user-3',
    clerkUserId: 'clerk_3',
    email: 'student@alpha.edu',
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

  const lessons = [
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
      summary: 'Forces and laws of motion',
      position: 1,
      isPublished: true,
      createdAt: '2026-11-30T10:00:00.000Z',
      updatedAt: '2026-11-30T10:00:00.000Z',
    },
  ];

  beforeEach(() => {
    mockRequest.mockReset();
  });

  it('renders ordered materials and Prev/Next lesson navigation for enrolled students', async () => {
    mockRequest
      .mockResolvedValueOnce(studentProfile)
      .mockResolvedValueOnce(classSummary)
      .mockResolvedValueOnce(lessons)
      .mockResolvedValueOnce([
        {
          id: 'mat-1',
          institutionId: 'inst-1',
          lessonId: 'lesson-1',
          type: 'MARKDOWN',
          title: 'Key Formulas',
          contentMarkdown: '## Motion\n\nDistance equals speed times time.',
          externalUrl: null,
          youtubeVideoId: null,
          position: 0,
          createdAt: '2026-11-30T10:00:00.000Z',
          updatedAt: '2026-11-30T10:00:00.000Z',
        },
        {
          id: 'mat-2',
          institutionId: 'inst-1',
          lessonId: 'lesson-1',
          type: 'YOUTUBE',
          title: 'Motion Demo',
          contentMarkdown: null,
          externalUrl: null,
          youtubeVideoId: 'dQw4w9WgXcQ',
          position: 1,
          createdAt: '2026-11-30T10:00:00.000Z',
          updatedAt: '2026-11-30T10:00:00.000Z',
        },
        {
          id: 'mat-3',
          institutionId: 'inst-1',
          lessonId: 'lesson-1',
          type: 'EXTERNAL_LINK',
          title: 'Interactive Simulation',
          contentMarkdown: null,
          externalUrl: 'https://phet.colorado.edu/en/simulations',
          youtubeVideoId: null,
          position: 2,
          createdAt: '2026-11-30T10:00:00.000Z',
          updatedAt: '2026-11-30T10:00:00.000Z',
        },
      ]);

    render(
      <LessonViewer
        institutionSlug="alpha-academy"
        classId="class-1"
        lessonId="lesson-1"
      />,
    );

    expect(await screen.findByText('Lesson 1 of 2')).toBeInTheDocument();
    expect(
      screen.getByText('Distance equals speed times time.'),
    ).toBeInTheDocument();
    expect(screen.getByTitle('Motion Demo')).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    );
    expect(
      screen.getByRole('link', { name: /Interactive Simulation/i }),
    ).toHaveAttribute('href', 'https://phet.colorado.edu/en/simulations');

    // Previous button disabled on first lesson; Next links to lesson-2
    expect(
      screen.getByRole('button', { name: /Previous lesson/i }),
    ).toBeDisabled();
    expect(
      screen.getByRole('link', { name: /Next: Dynamics/i }),
    ).toHaveAttribute(
      'href',
      '/alpha-academy/classes/class-1/lessons/lesson-2',
    );
  });

  it('renders an empty state when a lesson has no materials', async () => {
    mockRequest
      .mockResolvedValueOnce(studentProfile)
      .mockResolvedValueOnce(classSummary)
      .mockResolvedValueOnce(lessons)
      .mockResolvedValueOnce([]);

    render(
      <LessonViewer
        institutionSlug="alpha-academy"
        classId="class-1"
        lessonId="lesson-1"
      />,
    );

    expect(
      await screen.findByText('No learning materials yet'),
    ).toBeInTheDocument();
  });

  it('renders an error state when loading fails', async () => {
    mockRequest.mockRejectedValueOnce(new Error('Network failure'));

    render(
      <LessonViewer
        institutionSlug="alpha-academy"
        classId="class-1"
        lessonId="lesson-1"
      />,
    );

    expect(
      await screen.findByText('Unable to load lesson'),
    ).toBeInTheDocument();
    expect(screen.getByText('Network failure')).toBeInTheDocument();
  });
});
