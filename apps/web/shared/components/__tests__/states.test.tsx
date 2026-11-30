import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '@repo/ui/button';

import { EmptyState, ErrorState, LoadingState, PageHeader } from '../index';

describe('Shared UI states', () => {
  it('renders LoadingState with accessible status role', () => {
    render(<LoadingState label="Loading courses..." />);

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Loading courses...');
  });

  it('renders EmptyState with title, description, and action', () => {
    render(
      <EmptyState
        title="No courses yet"
        description="Create your first course to get started."
        action={<Button>Create course</Button>}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'No courses yet' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Create your first course to get started.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Create course' }),
    ).toBeInTheDocument();
  });

  it('renders ErrorState with alert role and invokes onRetry', () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        title="Unable to load classes"
        message="Network timeout"
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Network timeout');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders PageHeader with main heading and actions', () => {
    render(
      <PageHeader
        title="Dashboard"
        description="Institution overview"
        actions={<Button>New item</Button>}
      />,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Dashboard' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Institution overview')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'New item' }),
    ).toBeInTheDocument();
  });
});
