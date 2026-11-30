# Roadmap

This roadmap is an initial sequence for project development, not a committed delivery schedule.

For the actionable MVP scope and incremental implementation steps, see [MVP Definition](MVP.md) and [Step-by-Step Task Backlog](tasks/README.md).

## Phase 1 — Repository Foundation

- [x] Initialize PNPM workspace
- [x] Configure Turborepo
- [x] Create Next.js web application
- [x] Create NestJS API application
- [x] Configure shared TypeScript and linting
- [x] Add environment variable examples
- [x] Add CI checks and basic tests
- [x] Establish branch and commit conventions

## Phase 2 — Identity and Institution

> **Status:** Complete (Milestone 2 & Milestone 3 implemented on `feature/phase-2-database-and-tenancy`; live `pnpm db:migrate` and `pnpm db:seed` ready to run against a reachable `DATABASE_URL`).

- [x] Integrate Clerk authentication
- [x] Create institution domain and persistence
- [x] Implement institution membership
- [x] Define institution roles
- [x] Enforce tenant authorization
- [x] Add cross-tenant isolation tests

## Phase 3 — Academic Structure

> **Status:** Complete (Milestone 4 implemented on `feature/phase-3-academic-structure`; SQL migration `0001_cheerful_franklin_richards.sql` ready to apply via `pnpm db:migrate`).

- [x] Define course and class relationships
- [x] Implement teacher assignment
- [x] Implement student enrollment
- [x] Implement lesson organization
- [x] Validate the final domain model

## Phase 4 — Learning Materials

> **Status:** Complete (Milestone 5 implemented on `feature/phase-4-learning-materials`; SQL migration `0002_dashing_risque.sql` ready to apply via `pnpm db:migrate`).

- [x] Implement Markdown materials
- [x] Implement YouTube video materials
- [x] Build lesson material navigation
- [x] Add student access to assigned materials

## Phase 5 — Academic Records

> **Status:** Complete (implemented on `feature/phase-5-academic-records`; SQL migration `0003_odd_gateway.sql` ready to apply via `pnpm db:migrate`).

- [x] Define assessment and grading rules
- [x] Implement grade records
- [x] Define attendance sessions and statuses
- [x] Implement attendance management
- [x] Confirm student visibility rules

## Phase 6 — Quality and Deployment

> **Status:** Complete (Milestone 6 implemented on `feature/phase-6-quality-and-deployment`; UI accessibility & responsive audit completed, full Manager -> Teacher -> Student E2E journey smoke suite added, persistent Docker API hosting validated via `render.yaml` + `.github/workflows/staging-deploy.yml`, and operational runbooks documented in [DEPLOYMENT.md](DEPLOYMENT.md). Live staging deploy awaits external Neon/Clerk/Render/Vercel secrets).

- [x] Complete essential unit and integration tests
- [x] Review accessibility and responsive behavior
- [x] Configure staging deployment
- [x] Validate hosting requirements for the API
- [x] Document deployment and operational procedures

## Open Decisions

- ~~Can one user belong to multiple institutions?~~ **Confirmed:** Yes — many-to-many via `institution_memberships` with unique `(institution_id, user_id)`.
- ~~What is the precise distinction between Course and Class?~~ **Confirmed:** `Course` is the subject/curriculum blueprint (`title`, `code`, `description`); `Class` is a concrete cohort offering of a `Course` (`courseId`, `name`, `term`) where teachers are assigned, students are enrolled, and ordered lessons live.
- ~~Can students view their own grades and attendance?~~ **Confirmed:** Yes — students have read-only access to their own grades (for published assessments) and attendance records within enrolled classes (`GET /classes/:classId/grades/me` and `GET /classes/:classId/attendance/me`).
- ~~What grading scales and assessment types are required?~~ **Confirmed:** Class assessments with numeric points (`0`–`maxScore`), optional weight (default `1`), and types (`EXAM`, `ASSIGNMENT`, `QUIZ`, `PROJECT`, `PARTICIPATION`), with one grade record per enrolled student per assessment and weighted average percentage calculation.
- ~~What attendance statuses and session model are needed?~~ **Confirmed:** Standalone class attendance sessions (`sessionDate`, `title`, optional `lessonId`, optional `notes`) with statuses `PRESENT`, `ABSENT`, `LATE`, and `EXCUSED`.
- ~~What is the final API hosting strategy?~~ **Confirmed:** Persistent Node.js Docker container (`apps/api/Dockerfile`, `runner` stage) on Render (`render.yaml`, portable to Railway/Fly.io) paired with Neon pooled PostgreSQL, while `apps/web` deploys to Vercel (documented in [DEPLOYMENT.md](DEPLOYMENT.md)).
- What are the final brand and design tokens?
