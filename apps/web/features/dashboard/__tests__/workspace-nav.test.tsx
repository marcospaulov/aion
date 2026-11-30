import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { WorkspaceNav } from '../components/workspace-nav';

const mockRequest = vi.fn();
let mockPathname = '/alpha-academy/classes/class-1';

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

vi.mock('../../auth/hooks/use-authenticated-api', () => ({
  useAuthenticatedApi: () => ({
    isConfigured: true,
    isLoaded: true,
    isSignedIn: true,
    request: mockRequest,
  }),
}));

describe('WorkspaceNav', () => {
  beforeEach(() => {
    mockRequest.mockReset();
    mockPathname = '/alpha-academy/classes/class-1';
  });

  it('marks the active route with aria-current="page" and exposes staff links for MANAGER', async () => {
    mockRequest.mockResolvedValueOnce({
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
    });

    render(<WorkspaceNav institutionSlug="alpha-academy" />);

    const nav = screen.getByRole('navigation', {
      name: 'Workspace navigation',
    });
    expect(nav).toBeInTheDocument();

    expect(
      await screen.findByRole('link', { name: 'Courses' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Members' })).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Classes' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('hides staff links for STUDENT while keeping keyboard-accessible navigation', async () => {
    mockPathname = '/alpha-academy/dashboard';
    mockRequest.mockResolvedValueOnce({
      id: 'user-2',
      clerkUserId: 'clerk_2',
      email: 'stu@alpha.edu',
      fullName: 'Amelia Student',
      memberships: [
        {
          id: 'mem-2',
          institutionId: 'inst-1',
          institutionName: 'Alpha Academy',
          institutionSlug: 'alpha-academy',
          role: 'STUDENT',
        },
      ],
    });

    render(<WorkspaceNav institutionSlug="alpha-academy" />);

    expect(
      await screen.findByRole('link', { name: 'Dashboard' }),
    ).toHaveAttribute('aria-current', 'page');
    expect(
      screen.queryByRole('link', { name: 'Courses' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Members' }),
    ).not.toBeInTheDocument();
  });
});
