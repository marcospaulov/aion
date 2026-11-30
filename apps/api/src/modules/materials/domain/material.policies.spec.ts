import { describe, expect, it } from 'vitest';

import type { MaterialRecord } from '../../../shared/database/schema';
import { DomainValidationError } from '../../../shared/domain/domain-error';
import {
  extractYoutubeVideoId,
  validateExternalLinkUrl,
  validateMaterialCreatePayload,
  validateMaterialUpdatePayload,
} from './material.policies';

describe('material.policies', () => {
  describe('extractYoutubeVideoId', () => {
    it.each([
      ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
      ['https://youtube.com/watch?v=dQw4w9WgXcQ&t=42s', 'dQw4w9WgXcQ'],
      ['https://m.youtube.com/watch?v=abc_123-XYZ', 'abc_123-XYZ'],
      ['https://youtu.be/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
      ['https://youtu.be/dQw4w9WgXcQ?si=tracking123', 'dQw4w9WgXcQ'],
      ['https://www.youtube.com/embed/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
      ['https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
      ['https://www.youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ])('extracts 11-char ID from %s', (url, expectedId) => {
      expect(extractYoutubeVideoId(url)).toBe(expectedId);
    });

    it.each([
      '',
      '   ',
      'http://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'https://vimeo.com/123456789',
      'https://www.youtube.com/watch?v=short',
      'https://www.youtube.com/watch?v=waytoolongvideoid123',
      'https://youtu.be/',
      'https://youtu.be/dQw4w9WgXcQ/extra',
    ])('rejects invalid YouTube URL: %s', (url) => {
      expect(() => extractYoutubeVideoId(url)).toThrow(DomainValidationError);
    });
  });

  describe('validateExternalLinkUrl', () => {
    it('accepts valid https:// URLs', () => {
      expect(
        validateExternalLinkUrl('https://developer.mozilla.org/en-US/'),
      ).toBe('https://developer.mozilla.org/en-US/');
    });

    it.each([
      '',
      'http://example.com',
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'file:///etc/passwd',
      'ftp://example.com/file',
      'not-a-url',
    ])('rejects unsafe or invalid URL: %s', (url) => {
      expect(() => validateExternalLinkUrl(url)).toThrow(DomainValidationError);
    });
  });

  describe('validateMaterialCreatePayload', () => {
    it('validates MARKDOWN payload and rejects mismatched fields', () => {
      expect(
        validateMaterialCreatePayload({
          type: 'MARKDOWN',
          title: '  Intro Notes  ',
          contentMarkdown: '  # Welcome\n\nRead carefully.  ',
        }),
      ).toEqual({
        type: 'MARKDOWN',
        title: 'Intro Notes',
        contentMarkdown: '# Welcome\n\nRead carefully.',
        externalUrl: null,
        youtubeVideoId: null,
      });

      expect(() =>
        validateMaterialCreatePayload({
          type: 'MARKDOWN',
          title: 'Empty',
          contentMarkdown: '   ',
        }),
      ).toThrow(DomainValidationError);

      expect(() =>
        validateMaterialCreatePayload({
          type: 'MARKDOWN',
          title: 'Mismatch',
          contentMarkdown: '# Hello',
          externalUrl: 'https://example.com',
        }),
      ).toThrow(DomainValidationError);
    });

    it('validates YOUTUBE payload and rejects mismatched fields', () => {
      expect(
        validateMaterialCreatePayload({
          type: 'YOUTUBE',
          title: 'Lecture Video',
          youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
        }),
      ).toEqual({
        type: 'YOUTUBE',
        title: 'Lecture Video',
        contentMarkdown: null,
        externalUrl: null,
        youtubeVideoId: 'dQw4w9WgXcQ',
      });

      expect(() =>
        validateMaterialCreatePayload({
          type: 'YOUTUBE',
          title: 'Mismatch',
          youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
          contentMarkdown: '# Notes',
        }),
      ).toThrow(DomainValidationError);
    });

    it('validates EXTERNAL_LINK payload and rejects mismatched fields', () => {
      expect(
        validateMaterialCreatePayload({
          type: 'EXTERNAL_LINK',
          title: 'Reference Guide',
          externalUrl: 'https://example.org/guide',
        }),
      ).toEqual({
        type: 'EXTERNAL_LINK',
        title: 'Reference Guide',
        contentMarkdown: null,
        externalUrl: 'https://example.org/guide',
        youtubeVideoId: null,
      });

      expect(() =>
        validateMaterialCreatePayload({
          type: 'EXTERNAL_LINK',
          title: 'Mismatch',
          externalUrl: 'https://example.org/guide',
          youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
        }),
      ).toThrow(DomainValidationError);
    });
  });

  describe('validateMaterialUpdatePayload', () => {
    const existingMarkdown: MaterialRecord = {
      id: 'mat-1',
      institutionId: 'inst-1',
      lessonId: 'lesson-1',
      type: 'MARKDOWN',
      title: 'Original',
      contentMarkdown: '# Original',
      externalUrl: null,
      youtubeVideoId: null,
      position: 0,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    };

    it('rejects empty updates', () => {
      expect(() => validateMaterialUpdatePayload(existingMarkdown, {})).toThrow(
        DomainValidationError,
      );
    });

    it('allows partial update for same type and rejects mismatched fields', () => {
      expect(
        validateMaterialUpdatePayload(existingMarkdown, {
          title: 'Updated Title',
        }),
      ).toEqual({ title: 'Updated Title' });

      expect(() =>
        validateMaterialUpdatePayload(existingMarkdown, {
          externalUrl: 'https://example.com',
        }),
      ).toThrow(DomainValidationError);
    });

    it('clears previous type fields when switching material type', () => {
      expect(
        validateMaterialUpdatePayload(existingMarkdown, {
          type: 'YOUTUBE',
          youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        }),
      ).toEqual({
        type: 'YOUTUBE',
        title: 'Original',
        contentMarkdown: null,
        externalUrl: null,
        youtubeVideoId: 'dQw4w9WgXcQ',
      });
    });
  });
});
