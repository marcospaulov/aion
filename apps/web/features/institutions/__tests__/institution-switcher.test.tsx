import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { InstitutionSwitcher } from '../components/institution-switcher';

const mockRequest = vi.fn();

vi.mock('../../auth/hooks/use-authenticated-api', () => ({
  useAuthenticatedApi: () => ({
    isConfigured: true,
    isLoaded: true,
    isSignedIn: true,
    request: mockRequest,
  }),
}));

describe('InstitutionSwitcher', () => {
  beforeEach(() => {
    mockRequest.mockReset();
  });

  it('renders user institutions with role badges', async () => {
    mockRequest.mockResolvedValueOnce({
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
    });

    render(<InstitutionSwitcher />);

    expect(await screen.findByText('Alpha Academy')).toBeInTheDocument();
    expect(screen.getByText('MANAGER')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Open workspace' }),
    ).toHaveAttribute('href', '/alpha-academy/dashboard');
  });

  it('shows empty state and validates/submits create institution dialog', async () => {
    const user = userEvent.setup();
    mockRequest
      .mockResolvedValueOnce({
        id: 'user-1',
        clerkUserId: 'clerk_1',
        email: 'alice@alpha.edu',
        fullName: 'Alice Manager',
        memberships: [],
      })
      .mockResolvedValueOnce({
        id: 'inst-2',
        name: 'Beta Institute',
        slug: 'beta-institute',
        createdAt: '2026-11-29T12:00:00.000Z',
        updatedAt: '2026-11-29T12:00:00.000Z',
      })
      .mockResolvedValueOnce({
        id: 'user-1',
        clerkUserId: 'clerk_1',
        email: 'alice@alpha.edu',
        fullName: 'Alice Manager',
        memberships: [
          {
            id: 'mem-2',
            institutionId: 'inst-2',
            institutionName: 'Beta Institute',
            institutionSlug: 'beta-institute',
            role: 'MANAGER',
          },
        ],
      });

    render(<InstitutionSwitcher />);

    expect(
      await screen.findByText('No institution memberships yet'),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Create institution' }),
    );

    await user.click(
      screen.getByRole('button', { name: 'Create institution' }),
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Institution name is required.',
    );

    await user.type(
      screen.getByLabelText('Institution name'),
      'Beta Institute',
    );
    await user.type(
      screen.getByLabelText('URL slug (optional)'),
      'beta-institute',
    );
    await user.click(
      screen.getByRole('button', { name: 'Create institution' }),
    );

    await waitFor(() => {
      expect(screen.getByText('Beta Institute')).toBeInTheDocument();
    });
    expect(mockRequest).toHaveBeenCalledWith('/institutions', {
      method: 'POST',
      body: { name: 'Beta Institute', slug: 'beta-institute' },
    });
  });
});
