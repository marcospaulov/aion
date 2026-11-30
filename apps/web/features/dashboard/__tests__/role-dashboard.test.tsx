import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RoleDashboard } from '../components/role-dashboard';

const mockRequest = vi.fn();

vi.mock('../../auth/hooks/use-authenticated-api', () => ({
  useAuthenticatedApi: () => ({
    isConfigured: true,
    isLoaded: true,
    isSignedIn: true,
    request: mockRequest,
  }),
}));

describe('RoleDashboard', () => {
  beforeEach(() => {
    mockRequest.mockReset();
  });

  it('renders manager counts and settings card for MANAGER role', async () => {
    mockRequest.mockImplementation(async (path: string) => {
      if (path === '/me') {
        return {
          id: 'user-1',
          clerkUserId: 'clerk_1',
          email: 'mgr@alpha.edu',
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
      }
      if (path === '/institutions/current') {
        return {
          id: 'inst-1',
          name: 'Alpha Academy',
          slug: 'alpha-academy',
          createdAt: '2026-11-30T10:00:00.000Z',
          updatedAt: '2026-11-30T10:00:00.000Z',
        };
      }
      if (path === '/courses') {
        return [
          {
            id: 'course-1',
            institutionId: 'inst-1',
            title: 'Physics',
            code: 'PHYS-101',
            description: null,
            createdAt: '2026-11-30T10:00:00.000Z',
            updatedAt: '2026-11-30T10:00:00.000Z',
          },
        ];
      }
      if (path === '/classes' || path === '/memberships') {
        return [];
      }
      return null;
    });

    render(<RoleDashboard institutionSlug="alpha-academy" />);

    expect(
      await screen.findByRole('link', { name: /Manage courses/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Manage members/i }),
    ).toBeInTheDocument();
    expect(await screen.findByLabelText('Institution name')).toHaveValue(
      'Alpha Academy',
    );
  });

  it('renders assigned classes for TEACHER role', async () => {
    mockRequest
      .mockResolvedValueOnce({
        id: 'user-2',
        clerkUserId: 'clerk_2',
        email: 'tch@alpha.edu',
        fullName: 'Arthur Teacher',
        memberships: [
          {
            id: 'mem-2',
            institutionId: 'inst-1',
            institutionName: 'Alpha Academy',
            institutionSlug: 'alpha-academy',
            role: 'TEACHER',
          },
        ],
      })
      .mockResolvedValueOnce([
        {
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
        },
      ])
      .mockResolvedValueOnce([]);

    render(<RoleDashboard institutionSlug="alpha-academy" />);

    expect(await screen.findByText('Morning Cohort')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Manage roster & lessons' }),
    ).toHaveAttribute('href', '/alpha-academy/classes/class-1');
  });

  it('renders enrolled classes and empty state for STUDENT role', async () => {
    mockRequest
      .mockResolvedValueOnce({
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
      })
      .mockResolvedValueOnce([]);

    render(<RoleDashboard institutionSlug="alpha-academy" />);

    expect(
      await screen.findByText('You are not enrolled in any classes yet'),
    ).toBeInTheDocument();
  });
});
