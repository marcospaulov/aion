# Milestone 5 — Learning Materials

**Goal:** Enable Teachers to attach ordered Markdown, YouTube video, and external link materials to Lessons, and enable enrolled Students to read and watch them safely on desktop and mobile.

**Reference:** [Domain Model](../DOMAIN.md), [Technology Stack](../TECH_STACK.md), [Design Guidelines](../../DESIGN.md)

---

### T5.1 — Add Drizzle Schema & Migration for `materials`

- **Status:** `[x] Done`
- **Branch:** `feature/phase-4-learning-materials` (`feature/materials-schema`)
- **Depends on:** `T4.1`
- **Target Paths:**
  - `apps/api/src/shared/database/schema/materials.ts`
  - `apps/api/src/shared/database/schema/index.ts`
  - `apps/api/src/shared/database/migrations/`
- **Little Steps:**
  - [x] Define `material_type` enum (`MARKDOWN`, `YOUTUBE`, `EXTERNAL_LINK`).
  - [x] Define `materials` table (`id` UUID PK, `institution_id` FK, `lesson_id` FK, `type`, `title`, `content_markdown` TEXT nullable, `external_url` TEXT nullable, `youtube_video_id` TEXT nullable, `position` integer, timestamps).
  - [x] Add index on `(institution_id, lesson_id, position)` and generate SQL migration.
- **Done When:**
  - Migration applies cleanly and `pnpm --filter api check-types` passes.

---

### T5.2 — Implement `materials` Backend Module & Validation

- **Status:** `[x] Done`
- **Branch:** `feature/phase-4-learning-materials` (`feature/materials-module`)
- **Depends on:** `T4.5`, `T5.1`
- **Target Paths:**
  - `apps/api/src/modules/materials/` (expand `domain/` for YouTube/URL/Markdown validation rules alongside `application/`, `infrastructure/`, `presentation/`)
- **Little Steps:**
  - [x] Implement YouTube URL parser extracting canonical 11-character video IDs from `youtube.com/watch?v=...` and `youtu.be/...` URLs.
  - [x] Enforce `https://` protocol allowlist on `EXTERNAL_LINK` URLs (rejecting `javascript:`, `data:`, and insecure schemes).
  - [x] Require non-empty `contentMarkdown` for `MARKDOWN` and reject mismatched payload fields across material types.
  - [x] Implement `GET /lessons/:lessonId/materials`, `POST /lessons/:lessonId/materials`, `PATCH /materials/:id`, `DELETE /materials/:id`, and `PATCH /lessons/:lessonId/materials/reorder` with Manager/assigned-Teacher write and enrolled-Student read checks.
  - [x] Add unit and cross-tenant isolation tests.
- **Done When:**
  - Invalid URLs/schemes return `400`, unauthorized tenants/students are denied, and `pnpm --filter api test` passes.

---

### T5.3 — Build Sanitized Markdown Renderer & Safe YouTube Embed Component

- **Status:** `[x] Done`
- **Branch:** `feature/phase-4-learning-materials` (`feature/web-material-renderers`)
- **Depends on:** `T1.4`
- **Target Paths:**
  - `apps/web/features/materials/components/markdown-viewer.tsx`
  - `apps/web/features/materials/components/youtube-embed.tsx`
  - `apps/web/features/materials/components/external-link-card.tsx`
- **Little Steps:**
  - [x] Install a safe Markdown rendering library (e.g., `react-markdown` + `remark-gfm` with raw HTML disabled/sanitized so XSS payloads cannot execute).
  - [x] Build responsive 16:9 `YoutubeEmbed` rendering `https://www.youtube-nocookie.com/embed/<videoId>` with descriptive `title` attribute and fallback link.
  - [x] Build `ExternalLinkCard` displaying safe `https://` links with `rel="noopener noreferrer"` and `target="_blank"`.
- **Done When:**
  - Components render cleanly and unsafe HTML/script tags in Markdown are neutralized.

---

### T5.4 — Build Teacher Material Authoring UI

- **Status:** `[x] Done`
- **Branch:** `feature/phase-4-learning-materials` (`feature/web-material-authoring`)
- **Depends on:** `T5.2`, `T5.3`
- **Target Paths:**
  - `apps/web/features/materials/components/`
  - `apps/web/features/materials/api/`
  - `apps/web/app/(app)/[institutionSlug]/classes/[classId]/lessons/[lessonId]/edit/page.tsx`
- **Little Steps:**
  - [x] Build type-selector form for adding `MARKDOWN` (textarea + live preview toggle), `YOUTUBE` (URL input with live video ID preview), and `EXTERNAL_LINK` materials.
  - [x] Implement edit, reorder (move up/down), and delete with confirmation dialog.
  - [x] Display inline field validation errors near relevant inputs per `DESIGN.md`.
- **Done When:**
  - Assigned Teachers can create, preview, edit, reorder, and delete all 3 material types in the web UI.

---

### T5.5 — Build Student Lesson Content Viewer & Prev/Next Navigation

- **Status:** `[x] Done`
- **Branch:** `feature/phase-4-learning-materials` (`feature/web-student-lesson-viewer`)
- **Depends on:** `T5.3`, `T4.7`
- **Target Paths:**
  - `apps/web/app/(app)/[institutionSlug]/classes/[classId]/lessons/[lessonId]/page.tsx`
  - `apps/web/features/materials/components/lesson-viewer.tsx`
- **Little Steps:**
  - [x] Render ordered lesson materials (`MarkdownViewer`, `YoutubeEmbed`, `ExternalLinkCard`) in a clean, readable layout.
  - [x] Add Previous / Next lesson navigation controls within the enrolled class.
  - [x] Provide clear loading, empty-lesson, and fetch-error states, verified on mobile viewport widths.
- **Done When:**
  - Enrolled Students can read Markdown, watch embedded YouTube videos, and step through class lessons on desktop and mobile.

---

### T5.6 — Add React Testing Library Tests for Materials Authoring & Viewer

- **Status:** `[x] Done`
- **Branch:** `feature/phase-4-learning-materials` (`test/web-materials-rtl`)
- **Depends on:** `T5.4`, `T5.5`
- **Target Paths:**
  - `apps/web/features/materials/__tests__/`
- **Little Steps:**
  - [x] Test `MarkdownViewer` renders headings/lists/code and blocks script injection.
  - [x] Test `YoutubeEmbed` renders `youtube-nocookie.com` iframe with accessible `title` and safe invalid-ID fallback.
  - [x] Test Teacher authoring form validation errors and Student viewer loading/empty/error states.
- **Done When:**
  - `pnpm --filter web test` runs all React Testing Library suites and passes cleanly.
