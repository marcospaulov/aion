import type {
  CreateMaterialInput,
  MaterialType,
  UpdateMaterialInput,
} from '@repo/api';

import type { MaterialRecord } from '../../../shared/database/schema';
import { DomainValidationError } from '../../../shared/domain/domain-error';
import { normalizeRequiredText } from '../../classes/domain/class.policies';

const YOUTUBE_VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
]);

function hasProvidedValue(value: string | null | undefined): boolean {
  return value !== undefined && value !== null && value.trim().length > 0;
}

export function extractYoutubeVideoId(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new DomainValidationError('YouTube URL is required');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new DomainValidationError('YouTube URL must be a valid https:// URL');
  }

  if (parsed.protocol !== 'https:') {
    throw new DomainValidationError('YouTube URL must use the https:// scheme');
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

  if (!candidateId || !YOUTUBE_VIDEO_ID_PATTERN.test(candidateId)) {
    throw new DomainValidationError(
      'YouTube URL must contain a valid 11-character video ID (youtube.com/watch?v=... or youtu.be/...)',
    );
  }

  return candidateId;
}

export function validateExternalLinkUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new DomainValidationError('External link URL is required');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new DomainValidationError(
      'External link URL must be a valid https:// URL',
    );
  }

  if (parsed.protocol !== 'https:') {
    throw new DomainValidationError(
      'External link URL must use the https:// scheme',
    );
  }

  if (!parsed.hostname) {
    throw new DomainValidationError(
      'External link URL must include a hostname',
    );
  }

  return parsed.toString();
}

export interface NormalizedMaterialPayload {
  type: MaterialType;
  title: string;
  contentMarkdown: string | null;
  externalUrl: string | null;
  youtubeVideoId: string | null;
}

export function validateMaterialCreatePayload(
  input: CreateMaterialInput,
): NormalizedMaterialPayload {
  const title = normalizeRequiredText(input.title, 'Material title');

  switch (input.type) {
    case 'MARKDOWN': {
      if (
        hasProvidedValue(input.externalUrl) ||
        hasProvidedValue(input.youtubeUrl)
      ) {
        throw new DomainValidationError(
          'MARKDOWN materials cannot include externalUrl or youtubeUrl',
        );
      }
      const contentMarkdown = normalizeRequiredText(
        input.contentMarkdown ?? '',
        'Markdown content',
      );
      return {
        type: 'MARKDOWN',
        title,
        contentMarkdown,
        externalUrl: null,
        youtubeVideoId: null,
      };
    }

    case 'YOUTUBE': {
      if (
        hasProvidedValue(input.contentMarkdown) ||
        hasProvidedValue(input.externalUrl)
      ) {
        throw new DomainValidationError(
          'YOUTUBE materials cannot include contentMarkdown or externalUrl',
        );
      }
      const youtubeVideoId = extractYoutubeVideoId(input.youtubeUrl ?? '');
      return {
        type: 'YOUTUBE',
        title,
        contentMarkdown: null,
        externalUrl: null,
        youtubeVideoId,
      };
    }

    case 'EXTERNAL_LINK': {
      if (
        hasProvidedValue(input.contentMarkdown) ||
        hasProvidedValue(input.youtubeUrl)
      ) {
        throw new DomainValidationError(
          'EXTERNAL_LINK materials cannot include contentMarkdown or youtubeUrl',
        );
      }
      const externalUrl = validateExternalLinkUrl(input.externalUrl ?? '');
      return {
        type: 'EXTERNAL_LINK',
        title,
        contentMarkdown: null,
        externalUrl,
        youtubeVideoId: null,
      };
    }
  }
}

export interface NormalizedMaterialUpdatePayload {
  type?: MaterialType;
  title?: string;
  contentMarkdown?: string | null;
  externalUrl?: string | null;
  youtubeVideoId?: string | null;
}

export function validateMaterialUpdatePayload(
  existing: MaterialRecord,
  input: UpdateMaterialInput,
): NormalizedMaterialUpdatePayload {
  const hasAnyField =
    input.type !== undefined ||
    input.title !== undefined ||
    input.contentMarkdown !== undefined ||
    input.externalUrl !== undefined ||
    input.youtubeUrl !== undefined;

  if (!hasAnyField) {
    throw new DomainValidationError(
      'Provide at least one material field to update',
    );
  }

  const nextTitle =
    input.title !== undefined
      ? normalizeRequiredText(input.title, 'Material title')
      : undefined;

  const targetType = input.type ?? existing.type;
  const isTypeChanging =
    input.type !== undefined && input.type !== existing.type;

  if (isTypeChanging) {
    const validated = validateMaterialCreatePayload({
      type: targetType,
      title: nextTitle ?? existing.title,
      contentMarkdown: input.contentMarkdown ?? undefined,
      externalUrl: input.externalUrl ?? undefined,
      youtubeUrl: input.youtubeUrl ?? undefined,
    });

    return {
      type: validated.type,
      title: validated.title,
      contentMarkdown: validated.contentMarkdown,
      externalUrl: validated.externalUrl,
      youtubeVideoId: validated.youtubeVideoId,
    };
  }

  switch (targetType) {
    case 'MARKDOWN': {
      if (
        hasProvidedValue(input.externalUrl) ||
        hasProvidedValue(input.youtubeUrl)
      ) {
        throw new DomainValidationError(
          'MARKDOWN materials cannot include externalUrl or youtubeUrl',
        );
      }
      const nextMarkdown =
        input.contentMarkdown !== undefined
          ? normalizeRequiredText(
              input.contentMarkdown ?? '',
              'Markdown content',
            )
          : undefined;

      return {
        ...(nextTitle !== undefined ? { title: nextTitle } : {}),
        ...(nextMarkdown !== undefined
          ? { contentMarkdown: nextMarkdown }
          : {}),
      };
    }

    case 'YOUTUBE': {
      if (
        hasProvidedValue(input.contentMarkdown) ||
        hasProvidedValue(input.externalUrl)
      ) {
        throw new DomainValidationError(
          'YOUTUBE materials cannot include contentMarkdown or externalUrl',
        );
      }
      const nextVideoId =
        input.youtubeUrl !== undefined
          ? extractYoutubeVideoId(input.youtubeUrl ?? '')
          : undefined;

      return {
        ...(nextTitle !== undefined ? { title: nextTitle } : {}),
        ...(nextVideoId !== undefined ? { youtubeVideoId: nextVideoId } : {}),
      };
    }

    case 'EXTERNAL_LINK': {
      if (
        hasProvidedValue(input.contentMarkdown) ||
        hasProvidedValue(input.youtubeUrl)
      ) {
        throw new DomainValidationError(
          'EXTERNAL_LINK materials cannot include contentMarkdown or youtubeUrl',
        );
      }
      const nextExternalUrl =
        input.externalUrl !== undefined
          ? validateExternalLinkUrl(input.externalUrl ?? '')
          : undefined;

      return {
        ...(nextTitle !== undefined ? { title: nextTitle } : {}),
        ...(nextExternalUrl !== undefined
          ? { externalUrl: nextExternalUrl }
          : {}),
      };
    }
  }
}
