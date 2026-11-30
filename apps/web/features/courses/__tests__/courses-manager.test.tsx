import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CoursesManager } from '../components/courses-manager';

const mockRequest = vi.fn();

vi.mock('../../auth/hooks/use-authenticated-api', () => ({
  useAuthenticatedApi: () => ({
    isConfigured: true,
    isLoaded: true,
    isSignedIn: true,
    request: mockRequest,
  }),
}));

describe('CoursesManager', () => {
  const managerProfile = {
    id: 'user-1',
    clerkUserId: 'clerk_1',
    email: 'alice@alpha.edu',
    fullName: 'Alice Manager',
    memberships: [
      {
        id: 'mem-1',
        institutionId: 'inst-1',
        institutionName: 'Alpha Academy',
        institutionSlug: 'alpha-academy',
        role: 'MANAGER',
      },
    ],
  };

  const initialCourses = [
    {
      id: 'course-1',
      institutionId: 'inst-1',
      title: 'Linear Algebra',
      code: 'MATH-101',
      description: 'Vectors and matrices',
      createdAt: '2026-11-30T10:00:00.000Z',
      updatedAt: '2026-11-30T10:00:00.000Z',
    },
  ];

  beforeEach(() => {
    mockRequest.mockReset();
  });

  it('lists courses, validates blank title, and creates a new course', async () => {
    const user = userEvent.setup();
    mockRequest
      .mockResolvedValueOnce(managerProfile)
      .mockResolvedValueOnce(initialCourses)
      .mockResolvedValueOnce({
        id: 'course-2',
        institutionId: 'inst-1',
        title: 'Quantum Physics',
        code: 'PHYS-201',
        description: null,
        createdAt: '2026-11-30T10:00:00.000Z',
        updatedAt: '2026-11-30T10:00:00.000Z',
      });

    render(<CoursesManager institutionSlug="alpha-academy" />);

    expect(await screen.findByText('Linear Algebra')).toBeInTheDocument();
    expect(screen.getByText('MATH-101')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Create course' }));
    await user.click(screen.getByRole('button', { name: 'Save course' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Course title is required.',
    );

    await user.type(screen.getByLabelText('Course title'), 'Quantum Physics');
    await user.type(
      screen.getByLabelText('Course code (optional)'),
      'PHYS-201',
    );
    await user.click(screen.getByRole('button', { name: 'Save course' }));

    await waitFor(() => {
      expect(screen.getByText('Quantum Physics')).toBeInTheDocument();
    });
    expect(mockRequest).toHaveBeenCalledWith('/courses', {
      method: 'POST',
      institutionId: 'inst-1',
      body: {
        title: 'Quantum Physics',
        code: 'PHYS-201',
      },
    });
  });
});
