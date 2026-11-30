# MVP Definition

This document defines Aion's Minimum Viable Product (MVP) scope, provisional design defaults, target repository paths, and end-to-end verification criteria.

For full product context, see [PRODUCT.md](PRODUCT.md), [DOMAIN.md](DOMAIN.md), [MULTI_TENANCY.md](MULTI_TENANCY.md), and [ROADMAP.md](ROADMAP.md). For actionable implementation steps, see [tasks/README.md](tasks/README.md).

## MVP Objective

Deliver a verifiable, tenant-isolated vertical slice matching [PRODUCT.md](PRODUCT.md) Success Criteria:

1. An **Institution Manager** configures an institution, registers/manages members with roles, creates courses and classes, assigns teachers, and enrolls students.
2. A **Teacher** organizes ordered lessons inside assigned classes and authors Markdown, YouTube video, and external link materials.
3. A **Student** accesses only their enrolled classes and views lessons and learning materials cleanly across desktop and mobile without ever crossing tenant boundaries.

## MVP Scope Boundaries

| Area                | In Scope (MVP — Milestones 01–06)                                                                                                         | Deferred to Post-MVP                                                                             |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Identity & Tenancy  | Clerk auth, internal `users` sync, `institutions`, `institution_memberships` (`MANAGER`, `TEACHER`, `STUDENT`), server-side `TenantGuard` | Full Platform Admin web UI (MVP bootstraps via seed/CLI script)                                  |
| Academic Structure  | `courses`, `classes`, `class_teachers`, `class_enrollments`, ordered `lessons`                                                            | Academic terms/calendars, prerequisites, course templates marketplace                            |
| Learning Materials  | `MARKDOWN` (PostgreSQL `TEXT`, sanitized render), `YOUTUBE` (`youtube-nocookie.com` embed), `EXTERNAL_LINK` (`https://` allowlist)        | File/PDF uploads, live video classes, rich quiz builder                                          |
| Academic Records    | —                                                                                                                                         | Grades & Assessments ([ROADMAP.md](ROADMAP.md) Phase 5), Attendance tracking (Phase 5)           |
| Collaboration & Ops | Role-aware dashboard, cross-tenant isolation & E2E journey tests, CI pipeline, staging deployment                                         | Messaging/chat, announcements, assignment submissions, billing/subscriptions, advanced analytics |

## Proposed MVP Defaults for Open Decisions

> [!NOTE]
> The items below correspond to Open Decisions in [ROADMAP.md](ROADMAP.md). They are **proposed MVP defaults** to unblock implementation and remain open for confirmation before building each affected milestone.

1. **Multi-institution membership (Confirmed):** Database schema supports many-to-many memberships (`institution_memberships` with unique `(institution_id, user_id)`). Web routes scope tenant context under `/[institutionSlug]/...`, allowing natural switching between institutions.
2. **Course vs. Class (Confirmed):** `Course` represents the subject or curriculum blueprint (`title`, `code`, `description`); `Class` represents a concrete cohort offering of a `Course` (`courseId`, `name`, `term`) where Teachers are assigned, Students are enrolled, and Lessons live. `MANAGER` owns Courses/Classes CRUD and teacher assignments; `TEACHER` reads institution Courses, views assigned Classes, and manages student enrollments and Lessons within assigned Classes.
3. **Institution roles in MVP (Confirmed):** `MANAGER`, `TEACHER`, and `STUDENT` at the institution level. Platform Administrator capabilities are handled via seed/admin scripts rather than a dedicated web portal in MVP.
4. **Student visibility of grades and attendance (Confirmed):** Implemented in Phase 5 — students have read-only access to their own grades (for published assessments) and attendance records within enrolled classes.
5. **API hosting strategy (Confirmed):** Evaluated and finalized in Milestone 06 (`T6.3`–`T6.4`) — persistent Docker container host (Render blueprint via `render.yaml`, portable to Railway/Fly.io) for `apps/api` and Vercel for `apps/web`, documented in [DEPLOYMENT.md](DEPLOYMENT.md).

## Target Repository Paths for MVP

```text
.github/
└── workflows/
    └── ci.yml

apps/api/src/
├── shared/
│   ├── config/                    # Validated environment loader
│   ├── database/                  # Drizzle client, schema/, migrations/, seed.ts
│   ├── auth/                      # Clerk JWT verification guard, @CurrentUser(), @Public()
│   ├── tenancy/                   # TenantGuard, RolesGuard, @Roles(), @TenantContext(), query helpers
│   ├── domain/                    # Shared domain errors and invariants
│   └── http/                      # Health controller, global validation/exception filters
└── modules/
    ├── users/                     # Clerk identity sync and GET /me (lean module)
    ├── institutions/              # Lean module (controller, service, repository, dto/)
    ├── memberships/               # Expandable Clean Architecture layers (invariants & roles)
    ├── courses/                   # Lean module (controller, service, repository, dto/)
    ├── classes/                   # Expandable Clean Architecture layers (roster orchestration)
    ├── lessons/                   # Lean module (controller, service, repository, dto/)
    └── materials/                 # Expandable Clean Architecture layers (content validation)

apps/web/
├── app/
│   ├── (auth)/
│   │   ├── sign-in/[[...sign-in]]/
│   │   └── sign-up/[[...sign-up]]/
│   └── (app)/
│       ├── institutions/          # Onboarding & institution switcher
│       └── [institutionSlug]/
│           ├── dashboard/
│           ├── members/
│           ├── courses/
│           └── classes/[classId]/lessons/[lessonId]/
├── features/
│   ├── auth/
│   ├── dashboard/
│   ├── institutions/
│   ├── memberships/
│   ├── courses/
│   ├── classes/
│   ├── lessons/
│   └── materials/
└── shared/
    ├── api/                       # Typed API client with Bearer token + x-institution-id
    ├── components/                # App shell, navigation, loading/empty/error states
    ├── lib/                       # Utilities and formatters
    └── types/                     # Shared frontend types

packages/
├── api/                           # Cleaned shared contracts/enums (replacing starter links)
└── ui/                            # Tailwind + shadcn/ui components and DESIGN.md tokens
```

## End-to-End MVP Verification Journeys

1. **Manager Journey:** Signs in, creates or opens an institution, adds Teacher and Student memberships, creates a Course and Class, assigns the Teacher, and enrolls the Student.
2. **Teacher Journey:** Opens the assigned Class, creates ordered Lessons, and adds Markdown, YouTube, and external link Materials.
3. **Student Journey:** Opens the enrolled Class, navigates ordered Lessons, and views sanitized Markdown, responsive YouTube embeds, and external links.
4. **Tenant Isolation Negative Journey:** Any actor from Institution A attempting to read or mutate Institution B records by ID or forged `x-institution-id` header is rejected (`403`/`404`) without leaking whether the target record exists.

## MVP Definition of Done

- [x] Starter `links` boilerplate removed; `GET /health` operational.
- [x] All 6 milestones in [tasks/README.md](tasks/README.md) implemented and verified locally (ready for merge to `develop` and `release/0.1.0`).
- [x] Server-side tenant scoping and role checks enforced on every non-public endpoint.
- [x] Cross-tenant isolation integration suite and E2E Manager -> Teacher -> Student journey test passing.
- [x] Web UI complies with [../DESIGN.md](../DESIGN.md) accessibility, validation, and responsive guidelines.
- [x] CI (`pnpm lint`, `pnpm check-types`, `pnpm test`, `pnpm test:e2e`, `pnpm build`) green and staging deployment documented in [DEPLOYMENT.md](DEPLOYMENT.md).
