import { Loader2 } from 'lucide-react';

import { cn } from '../lib/cn';

export interface LoadingStateProps {
  label?: string;
  className?: string;
}

export function LoadingState({
  label = 'Loading...',
  className,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-lg border border-border bg-card px-6 py-10 text-center',
        className,
      )}
    >
      <Loader2
        className="h-6 w-6 animate-spin text-muted-foreground"
        aria-hidden="true"
      />
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
    </div>
  );
}
