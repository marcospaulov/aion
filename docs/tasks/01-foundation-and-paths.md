# Milestone 1 — Foundation, Cleanup & New Paths

**Goal:** Replace starter template boilerplate (`links`) with Aion's target Clean Architecture and feature-oriented paths, configure Tailwind CSS + shadcn/ui, migrate testing to Vitest + React Testing Library, document environment variables, and enable CI checks.

**Reference:** [Architecture](../ARCHITECTURE.md), [Technology Stack](../TECH_STACK.md), [Design Guidelines](../../DESIGN.md)

---

### T1.1 — Remove Starter `links` Boilerplate and Add `GET /health`

- **Status:** `[x] Done`
- **Branch:** `chore/remove-starter-links` (completed on `feature/phase-1-foundation`)
- **Depends on:** None
- **Target Paths:**
  - `apps/api/src/links/` (remove)
  - `packages/api/src/links/` (remove)
  - `packages/api/src/entry.ts`
  - `apps/api/src/app.module.ts`
  - `apps/api/src/shared/http/health.controller.ts`
  - `apps/web/app/page.tsx`
- **Little Steps:**
  - [x] Remove starter `apps/api/src/links/` module and `packages/api/src/links/` DTOs/entities, cleaning `packages/api/src/entry.ts` (keeping `@repo/api` ready for shared domain enums/contracts) and `apps/api/src/app.module.ts`.
  - [x] Create `apps/api/src/shared/http/health.controller.ts` exposing `GET /health` returning `{ status: 'ok', service: 'aion-api' }`.
  - [x] Replace the Turborepo starter demo markup in `apps/web/app/page.tsx` with a minimal Aion placeholder page.
  - [x] Update starter unit/e2e tests in `apps/api/` so they verify `GET /health`.
- **Done When:**
  - No references to `links` remain in `apps/` or `packages/`.
  - `pnpm build`, `pnpm lint`, `pnpm check-types`, and `pnpm test` pass cleanly.

---

### T1.2 — Add `.env.example` Templates and Typed Config Loader

- **Status:** `[x] Done`
- **Branch:** `chore/env-config-templates` (completed on `feature/phase-1-foundation`)
- **Depends on:** `T1.1`
- **Target Paths:**
  - `.env.example`
  - `apps/api/.env.example`
  - `apps/web/.env.example`
  - `apps/api/src/shared/config/env.ts`
  - `apps/api/src/shared/config/config.module.ts`
- **Little Steps:**
  - [x] Create `.env.example` files at the root, `apps/api/`, and `apps/web/` documenting `API_PORT`, `WEB_ORIGIN`, `DATABASE_URL`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_API_URL` without real secrets.
  - [x] Add a typed environment loader in `apps/api/src/shared/config/env.ts` that parses and validates required variables at startup with clear error messages.
  - [x] Register the config module in `apps/api/src/app.module.ts` (allowing safe test defaults).
  - [x] Write a unit test verifying valid env parsing succeeds and missing required variables fail loudly.
- **Done When:**
  - `apps/api` fails fast with an explicit error when required env keys are missing outside test mode.
  - `pnpm check-types` and `pnpm test` pass.

---

### T1.3 — Establish Backend Modular Clean Architecture Paths & Global `ValidationPipe`

- **Status:** `[x] Done`
- **Branch:** `feature/api-clean-architecture-paths` (completed on `feature/phase-1-foundation`)
- **Depends on:** `T1.2`
- **Target Paths:**
  - `apps/api/src/shared/` (`config/`, `database/`, `auth/`, `tenancy/`, `domain/`, `http/`)
  - `apps/api/src/modules/`
  - `apps/api/src/main.ts`
  - `apps/api/package.json`
- **Little Steps:**
  - [x] Install `class-validator` and `class-transformer` in `apps/api` (per [TECH_STACK.md](../TECH_STACK.md)).
  - [x] Create `apps/api/src/shared/` and `apps/api/src/modules/` directory layout matching [ARCHITECTURE.md](../ARCHITECTURE.md) (pragmatic modular Clean Architecture: lean modules by default, expanding full layers only when justified).
  - [x] Enable global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`) and CORS for `WEB_ORIGIN` in `apps/api/src/main.ts`.
  - [x] Add a global HTTP exception filter mapping domain errors consistently without leaking internal stack traces.
- **Done When:**
  - Unknown request body fields are rejected with `400 Bad Request` in an API validation test.
  - `pnpm lint`, `pnpm check-types`, and `pnpm build` pass.

---

### T1.4 — Configure Tailwind CSS and shadcn/ui with `DESIGN.md` Tokens

- **Status:** `[x] Done`
- **Branch:** `feature/tailwind-shadcn-tokens` (completed on `feature/phase-1-foundation`)
- **Depends on:** `T1.1`
- **Target Paths:**
  - `apps/web/app/globals.css`
  - `apps/web/components.json`
  - `packages/ui/src/`
  - `packages/ui/package.json`
  - `apps/web/package.json`
- **Little Steps:**
  - [x] Install and configure Tailwind CSS in `apps/web` and align `@repo/ui` styling exports.
  - [x] Initialize `shadcn/ui` and generate foundational components (`Button`, `Input`, `Label`, `Card`, `Badge`, `Dialog`) in `packages/ui/src/` (or `apps/web/shared/components/ui/`).
  - [x] Define initial CSS custom properties (color, surface, text, border, semantic status, radius, typography scale) in `apps/web/app/globals.css` aligned with [DESIGN.md](../../DESIGN.md).
  - [x] Verify visible focus styles and accessible contrast on a sample component.
- **Done When:**
  - Tailwind utility classes and shadcn/ui components render properly in `apps/web`.
  - `pnpm --filter web build`, `pnpm lint`, and `pnpm check-types` pass.

---

### T1.5 — Create Frontend Feature-Oriented Paths and Typed API Client

- **Status:** `[x] Done`
- **Branch:** `feature/web-feature-paths` (completed on `feature/phase-1-foundation`)
- **Depends on:** `T1.4`
- **Target Paths:**
  - `apps/web/app/(auth)/`
  - `apps/web/app/(app)/[institutionSlug]/`
  - `apps/web/features/` (`auth/`, `institutions/`, `memberships/`, `courses/`, `classes/`, `lessons/`, `materials/`)
  - `apps/web/shared/api/client.ts`
  - `apps/web/shared/components/`
  - `apps/web/shared/lib/`
  - `apps/web/shared/types/`
- **Little Steps:**
  - [x] Scaffold route groups `apps/web/app/(auth)/` and `apps/web/app/(app)/[institutionSlug]/` with a placeholder `dashboard/page.tsx`.
  - [x] Create feature directories under `apps/web/features/` matching [ARCHITECTURE.md](../ARCHITECTURE.md).
  - [x] Implement a typed `apiFetch` client in `apps/web/shared/api/client.ts` supporting `Authorization` + `x-institution-id` headers, JSON parsing, and normalized API error objects.
  - [x] Add reusable `LoadingState`, `EmptyState`, `ErrorState`, and `PageHeader` components in `apps/web/shared/components/`.
- **Done When:**
  - Route groups, API client, and shared UI state components compile cleanly with `pnpm --filter web check-types` and `pnpm --filter web build`.

---

### T1.6 — Configure Vitest and React Testing Library Across Workspace

- **Status:** `[x] Done`
- **Branch:** `chore/vitest-rtl-setup` (completed on `feature/phase-1-foundation`)
- **Depends on:** `T1.3`, `T1.5`
- **Target Paths:**
  - `apps/api/vitest.config.ts`
  - `apps/api/package.json`
  - `apps/web/vitest.config.ts`
  - `apps/web/vitest.setup.ts`
  - `apps/web/package.json`
  - `turbo.json`
  - `packages/jest-config/` (retire once migrated)
- **Little Steps:**
  - [x] Install `vitest` (and SWC transform for NestJS decorator metadata) in `apps/api`, replacing `jest` scripts with `vitest run` / `vitest`.
  - [x] Install `vitest`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/jest-dom`, and `jsdom` in `apps/web`, adding a `test` script.
  - [x] Port the `apps/api` `HealthController` test to Vitest and add a sample React Testing Library test for a shared state component in `apps/web`.
  - [x] Retire unused `@repo/jest-config` once all workspace packages run on Vitest, verifying `turbo.json` `test` executes across both apps.
- **Done When:**
  - `pnpm test` runs Vitest suites in both `apps/api` and `apps/web` and passes with 0 skipped tests.

---

### T1.7 — Add GitHub Actions CI Pipeline

- **Status:** `[x] Done`
- **Branch:** `chore/github-actions-ci` (completed on `feature/phase-1-foundation`)
- **Depends on:** `T1.6`
- **Target Paths:**
  - `.github/workflows/ci.yml`
- **Little Steps:**
  - [x] Create `.github/workflows/ci.yml` triggered on pull requests and pushes to `develop` and `main`.
  - [x] Configure Node.js (`26.x`) and PNPM (`12.21.0`) caching.
  - [x] Run `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm check-types`, `pnpm test`, `pnpm build`, and `pnpm exec prettier --check .`.
- **Done When:**
  - CI workflow YAML is valid and all pipeline verification commands pass locally in sequence.
