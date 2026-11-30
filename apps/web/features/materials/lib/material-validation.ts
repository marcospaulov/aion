const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
]);

export function isValidYoutubeVideoId(
  videoId: string | null | undefined,
): videoId is string {
  return typeof videoId === 'string' && YOUTUBE_VIDEO_ID_PATTERN.test(videoId);
}

export function extractYoutubeVideoIdFromUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') {
    return null;
  }

  const hostname = parsed.hostname.toLowerCase();
  let candidateId: string | null = null;

  if (hostname === 'youtu.be') {
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments.length === 1) {
      candidateId = segments[0] ?? null;
    }
  } else if (YOUTUBE_HOSTS.has(hostname)) {
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (parsed.pathname === '/watch') {
      candidateId = parsed.searchParams.get('v');
    } else if (
      segments.length === 2 &&
      (segments[0] === 'embed' || segments[0] === 'shorts')
    ) {
      candidateId = segments[1] ?? null;
    }
  }

  return isValidYoutubeVideoId(candidateId) ? candidateId : null;
}

export function isSafeHttpsUrl(
  rawUrl: string | null | undefined,
): rawUrl is string {
  if (!rawUrl) {
    return false;
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

export function getYoutubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function getYoutubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}`;
}
