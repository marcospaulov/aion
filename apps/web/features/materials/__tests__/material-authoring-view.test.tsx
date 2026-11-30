import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MaterialAuthoringView } from '../components/material-authoring-view';

const mockRequest = vi.fn();

vi.mock('../../auth/hooks/use-authenticated-api', () => ({
  useAuthenticatedApi: () => ({
    isConfigured: true,
    isLoaded: true,
    isSignedIn: true,
    request: mockRequest,
  }),
}));

describe('MaterialAuthoringView', () => {
  const teacherProfile = {
    id: 'user-2',
    clerkUserId: 'clerk_2',
    email: 'teacher@alpha.edu',
    fullName: 'Ada Teacher',
    memberships: [
      {
        id: 'mem-2',
        institutionId: 'inst-1',
        institutionName: 'Alpha Academy',
        institutionSlug: 'alpha-academy',
        role: 'TEACHER',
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

  const lessonSummary = {
    id: 'lesson-1',
    institutionId: 'inst-1',
    classId: 'class-1',
    title: 'Kinematics',
    summary: 'Motion basics',
    position: 0,
    isPublished: true,
    createdAt: '2026-11-30T10:00:00.000Z',
    updatedAt: '2026-11-30T10:00:00.000Z',
  };

  beforeEach(() => {
    mockRequest.mockReset();
  });

  it('validates form fields inline and creates a Markdown material', async () => {
    const user = userEvent.setup();
    mockRequest
      .mockResolvedValueOnce(teacherProfile)
      .mockResolvedValueOnce(classSummary)
      .mockResolvedValueOnce(lessonSummary)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce({
        id: 'mat-1',
        institutionId: 'inst-1',
        lessonId: 'lesson-1',
        type: 'MARKDOWN',
        title: 'Lecture Notes',
        contentMarkdown: '# Velocity\n\nRate of change of position.',
        externalUrl: null,
        youtubeVideoId: null,
        position: 0,
        createdAt: '2026-11-30T10:00:00.000Z',
        updatedAt: '2026-11-30T10:00:00.000Z',
      });

    render(
      <MaterialAuthoringView
        institutionSlug="alpha-academy"
        classId="class-1"
        lessonId="lesson-1"
      />,
    );

    expect(await screen.findByText('No materials yet')).toBeInTheDocument();

    // Submit empty form to trigger inline validation
    await user.click(screen.getByRole('button', { name: /Add material/i }));
    expect(screen.getByText('Material title is required.')).toBeInTheDocument();
    expect(
      screen.getByText('Markdown content cannot be empty.'),
    ).toBeInTheDocument();

    // Fill valid Markdown material and test live preview toggle
    await user.type(screen.getByLabelText('Material title'), 'Lecture Notes');
    await user.type(
      screen.getByLabelText('Markdown content'),
      '# Velocity\n\nRate of change of position.',
    );

    await user.click(screen.getByRole('button', { name: 'Preview Markdown' }));
    expect(screen.getByText('Velocity')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Add material/i }));

    expect(
      await screen.findByText('Added material "Lecture Notes".'),
    ).toBeInTheDocument();
    expect(screen.getByText('Lecture Notes')).toBeInTheDocument();
  });

  it('validates YouTube URL and shows live video ID preview', async () => {
    const user = userEvent.setup();
    mockRequest
      .mockResolvedValueOnce(teacherProfile)
      .mockResolvedValueOnce(classSummary)
      .mockResolvedValueOnce(lessonSummary)
      .mockResolvedValueOnce([]);

    render(
      <MaterialAuthoringView
        institutionSlug="alpha-academy"
        classId="class-1"
        lessonId="lesson-1"
      />,
    );

    await screen.findByText('No materials yet');

    await user.click(screen.getByRole('button', { name: 'YouTube video' }));
    await user.type(screen.getByLabelText('Material title'), 'Demo Video');
    await user.type(
      screen.getByLabelText('YouTube URL'),
      'http://insecure.example.com/watch',
    );
    await user.click(screen.getByRole('button', { name: /Add material/i }));

    expect(
      screen.getByText(/Enter a valid https:\/\/ YouTube URL/i),
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText('YouTube URL'));
    await user.type(
      screen.getByLabelText('YouTube URL'),
      'https://youtu.be/dQw4w9WgXcQ',
    );
    expect(screen.getByText('dQw4w9WgXcQ')).toBeInTheDocument();
  });
});
