'use client';

import { AlertCircle, ExternalLink } from 'lucide-react';

import { isSafeHttpsUrl } from '../lib/material-validation';

export function ExternalLinkCard({
  title,
  url,
}: {
  title: string;
  url: string | null | undefined;
}) {
  if (!isSafeHttpsUrl(url)) {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-md border border-border bg-secondary/30 p-4 text-sm text-muted-foreground"
      >
        <AlertCircle
          className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
          aria-hidden="true"
        />
        <div>
          <p className="font-medium text-foreground">Invalid external link</p>
          <p className="mt-0.5 text-xs">
            Only secure https:// links can be opened.
          </p>
        </div>
      </div>
    );
  }

  const parsed = new URL(url);

  return (
    <a
      href={parsed.toString()}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center justify-between gap-4 rounded-md border border-border bg-card p-4 transition-colors hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="min-w-0 space-y-1">
        <p className="truncate text-sm font-medium text-foreground group-hover:underline">
          {title}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {parsed.hostname}
          {parsed.pathname !== '/' ? parsed.pathname : ''}
        </p>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-primary">
        Open resource
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    </a>
  );
}
