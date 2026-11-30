'use client';

import { AlertCircle, ExternalLink } from 'lucide-react';

import {
  getYoutubeEmbedUrl,
  getYoutubeWatchUrl,
  isValidYoutubeVideoId,
} from '../lib/material-validation';

export function YoutubeEmbed({
  videoId,
  title,
}: {
  videoId: string | null | undefined;
  title: string;
}) {
  if (!isValidYoutubeVideoId(videoId)) {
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
          <p className="font-medium text-foreground">
            Video unavailable for embedding
          </p>
          <p className="mt-0.5 text-xs">
            This YouTube video reference is invalid or incomplete.
          </p>
        </div>
      </div>
    );
  }

  const embedUrl = getYoutubeEmbedUrl(videoId);
  const watchUrl = getYoutubeWatchUrl(videoId);

  return (
    <div className="space-y-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-md border border-border bg-black">
        <iframe
          src={embedUrl}
          title={title}
          className="h-full w-full"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
      <div className="flex justify-end">
        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-sm text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Open on YouTube
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
