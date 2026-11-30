import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MembersManager } from '../components/members-manager';

const mockRequest = vi.fn();

vi.mock('../../auth/hooks/use-authenticated-api', () => ({
  useAuthenticatedApi: () => ({
    isConfigured: true,
    isLoaded: true,
    isSignedIn: true,
    request: mockRequest,
  }),
}));

describe('MembersManager', () => {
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

  const initialMembers = [
    {
      id: 'mem-1',
      institutionId: 'inst-1',
      userId: 'user-1',
      email: 'alice@alpha.edu',
      fullName: 'Alice Manager',
      role: 'MANAGER',
      createdAt: '2026-11-29T12:00:00.000Z',
      updatedAt: '2026-11-29T12:00:00.000Z',
    },
    {
      id: 'mem-2',
      institutionId: 'inst-1',
      userId: 'user-2',
      email: 'bob@alpha.edu',
      fullName: 'Bob Student',
      role: 'STUDENT',
      createdAt: '2026-11-29T12:00:00.000Z',
      updatedAt: '2026-11-29T12:00:00.000Z',
    },
  ];

  beforeEach(() => {
    mockRequest.mockReset();
  });

  it('lists members with role badges and adds a member with validation', async () => {
    const user = userEvent.setup();
    mockRequest
      .mockResolvedValueOnce(managerProfile)
      .mockResolvedValueOnce(initialMembers)
      .mockResolvedValueOnce({
        id: 'mem-3',
        institutionId: 'inst-1',
        userId: 'user-3',
        email: 'carol@alpha.edu',
        fullName: 'Carol Teacher',
        role: 'TEACHER',
        createdAt: '2026-11-29T12:00:00.000Z',
        updatedAt: '2026-11-29T12:00:00.000Z',
      });

    render(<MembersManager institutionSlug="alpha-academy" />);

    expect(await screen.findByText('Bob Student')).toBeInTheDocument();
    expect(
      screen.getByRole('combobox', { name: 'Role for Bob Student' }),
    ).toHaveValue('STUDENT');

    await user.click(screen.getByRole('button', { name: 'Add member' }));
    await user.click(screen.getByRole('button', { name: 'Save member' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter a valid email address.',
    );

    await user.type(screen.getByLabelText('Email address'), 'carol@alpha.edu');
    await user.type(
      screen.getByLabelText('Full name (optional)'),
      'Carol Teacher',
    );
    await user.click(screen.getByRole('button', { name: 'Save member' }));

    await waitFor(() => {
      expect(screen.getByText('Carol Teacher')).toBeInTheDocument();
    });
    expect(mockRequest).toHaveBeenCalledWith('/memberships', {
      method: 'POST',
      institutionId: 'inst-1',
      body: {
        email: 'carol@alpha.edu',
        fullName: 'Carol Teacher',
        role: 'TEACHER',
      },
    });
  });

  it('confirms before removing a member', async () => {
    const user = userEvent.setup();
    mockRequest
      .mockResolvedValueOnce(managerProfile)
      .mockResolvedValueOnce(initialMembers)
      .mockResolvedValueOnce(undefined);

    render(<MembersManager institutionSlug="alpha-academy" />);

    expect(await screen.findByText('Bob Student')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Remove Bob Student' }),
    );
    expect(screen.getByText('Remove member')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Confirm removal' }));

    await waitFor(() => {
      expect(screen.queryByText('Bob Student')).not.toBeInTheDocument();
    });
    expect(mockRequest).toHaveBeenCalledWith('/memberships/mem-2', {
      method: 'DELETE',
      institutionId: 'inst-1',
    });
  });
});
