import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LessonsOrganizer } from '../components/lessons-organizer';

const mockRequest = vi.fn();

vi.mock('../../auth/hooks/use-authenticated-api', () => ({
  useAuthenticatedApi: () => ({
    isConfigured: true,
    isLoaded: true,
    isSignedIn: true,
    request: mockRequest,
  }),
}));

describe('LessonsOrganizer', () => {
  const initialLessons = [
    {
      id: 'lesson-1',
      institutionId: 'inst-1',
      classId: 'class-1',
      title: 'Kinematics',
      summary: 'Motion in 1D',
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
      summary: 'Newton laws',
      position: 1,
      isPublished: false,
      createdAt: '2026-11-30T10:00:00.000Z',
      updatedAt: '2026-11-30T10:00:00.000Z',
    },
  ];

  beforeEach(() => {
    mockRequest.mockReset();
  });

  it('reorders lessons atomically and toggles publish state', async () => {
    const user = userEvent.setup();
    mockRequest
      .mockResolvedValueOnce(initialLessons)
      .mockResolvedValueOnce([
        { ...initialLessons[1], position: 0 },
        { ...initialLessons[0], position: 1 },
      ])
      .mockResolvedValueOnce({ ...initialLessons[1], isPublished: true });

    render(
      <LessonsOrganizer
        institutionId="inst-1"
        classId="class-1"
        canEdit={true}
      />,
    );

    expect(await screen.findByText('Kinematics')).toBeInTheDocument();
    expect(screen.getByText('Published')).toBeInTheDocument();
    expect(screen.getByText('Draft')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Move Dynamics up' }));

    await waitFor(() => {
      expect(mockRequest).toHaveBeenCalledWith(
        '/classes/class-1/lessons/reorder',
        {
          method: 'PATCH',
          institutionId: 'inst-1',
          body: { lessonIds: ['lesson-2', 'lesson-1'] },
        },
      );
    });

    await user.click(screen.getByRole('button', { name: 'Publish' }));

    await waitFor(() => {
      expect(mockRequest).toHaveBeenCalledWith('/lessons/lesson-2', {
        method: 'PATCH',
        institutionId: 'inst-1',
        body: { isPublished: true },
      });
    });
  });
});
