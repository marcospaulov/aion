import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ExternalLinkCard } from '../components/external-link-card';
import { MarkdownViewer } from '../components/markdown-viewer';
import { YoutubeEmbed } from '../components/youtube-embed';

describe('Material renderers', () => {
  describe('MarkdownViewer', () => {
    it('renders headings, lists, and code blocks while neutralizing raw HTML and javascript links', () => {
      const markdown = [
        '# Chapter 1',
        '',
        '- Point A',
        '- Point B',
        '',
        'Use `velocity = dx / dt` in kinematics.',
        '',
        '<script>window.__xss = true;</script>',
        '<img src="x" onerror="window.__xss = true" />',
        '',
        '[Bad Link](javascript:alert(1))',
        '',
        '[Safe Link](https://example.org/docs)',
      ].join('\n');

      const { container } = render(<MarkdownViewer content={markdown} />);

      expect(screen.getByText('Chapter 1')).toBeInTheDocument();
      expect(screen.getByText('Point A')).toBeInTheDocument();
      expect(screen.getByText('velocity = dx / dt')).toBeInTheDocument();

      // Raw HTML script/img tags must not be mounted as executable DOM nodes
      expect(container.querySelector('script')).toBeNull();
      expect(container.querySelector('img')).toBeNull();

      // Safe link keeps https URL + security attributes
      const safeLink = screen.getByRole('link', { name: 'Safe Link' });
      expect(safeLink).toHaveAttribute('href', 'https://example.org/docs');
      expect(safeLink).toHaveAttribute('rel', 'noopener noreferrer');

      // javascript: link must be neutralized
      const badLink = container.querySelector('a[href^="javascript:"]');
      expect(badLink).toBeNull();
    });
  });

  describe('YoutubeEmbed', () => {
    it('renders a youtube-nocookie iframe with accessible title and fallback link', () => {
      render(<YoutubeEmbed videoId="dQw4w9WgXcQ" title="Kinematics Lecture" />);

      const iframe = screen.getByTitle('Kinematics Lecture');
      expect(iframe.tagName).toBe('IFRAME');
      expect(iframe).toHaveAttribute(
        'src',
        'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
      );

      const fallbackLink = screen.getByRole('link', {
        name: /Open on YouTube/i,
      });
      expect(fallbackLink).toHaveAttribute(
        'href',
        'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      );
      expect(fallbackLink).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('renders a safe fallback when video ID is invalid', () => {
      const { container } = render(
        <YoutubeEmbed videoId="bad-id" title="Broken Video" />,
      );

      expect(container.querySelector('iframe')).toBeNull();
      expect(
        screen.getByText('Video unavailable for embedding'),
      ).toBeInTheDocument();
    });
  });

  describe('ExternalLinkCard', () => {
    it('renders https links with target=_blank and noopener noreferrer', () => {
      render(
        <ExternalLinkCard
          title="MDN Web Docs"
          url="https://developer.mozilla.org/en-US/"
        />,
      );

      const link = screen.getByRole('link', { name: /MDN Web Docs/i });
      expect(link).toHaveAttribute(
        'href',
        'https://developer.mozilla.org/en-US/',
      );
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('blocks unsafe schemes with a fallback notice', () => {
      render(
        <ExternalLinkCard title="Unsafe Link" url="javascript:alert(1)" />,
      );

      expect(screen.queryByRole('link')).toBeNull();
      expect(screen.getByText('Invalid external link')).toBeInTheDocument();
    });
  });
});
