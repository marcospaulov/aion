# MVP Step-by-Step Task Backlog

This directory breaks the [Aion MVP](../MVP.md) into small, sequential, independently verifiable tasks. Each task is sized to fit cleanly into a single focused Git Flow branch and commit series.

## How to Work Through This Backlog

1. **Pick the next unblocked task** in milestone order (`T1.1` -> `T6.5`).
2. **Branch from `develop`** using the task's suggested branch name (`feature/*` or `chore/*`, aligned with `.gitflow`) and follow Conventional Commits (`feat(...)`, `chore(...)`, `docs(...)`, `test(...)`).
3. **Complete the Little Steps** in order without bundling unrelated refactors.
4. **Verify "Done When"** by actually executing the listed checks (`pnpm lint`, `pnpm check-types`, `pnpm test`, `pnpm build`, or targeted tests).
5. **Confirm open defaults** listed in [MVP Definition](../MVP.md#proposed-mvp-defaults-for-open-decisions) before starting the milestone that locks in the corresponding model or hosting choice.
6. **Mark the task done** (`[x]`) in the milestone file when verified.

## Milestones Overview

| Milestone                                 | File                                                         | Tasks             | Goal                                                                                                                                    | Roadmap Mapping                                            |
| ----------------------------------------- | ------------------------------------------------------------ | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| 1. Foundation, Cleanup & New Paths        | [01-foundation-and-paths.md](01-foundation-and-paths.md)     | `T1.1`–`T1.7` (7) | Remove starter boilerplate, establish target Clean Architecture & feature paths, Tailwind + shadcn/ui, Vitest + RTL, `.env.example`, CI | [Phase 1](../ROADMAP.md#phase-1--repository-foundation)    |
| 2. Database & Multi-Tenant Foundation     | [02-database-and-tenancy.md](02-database-and-tenancy.md)     | `T2.1`–`T2.6` (6) | Neon + Drizzle ORM setup, `institutions`/`users`/`institution_memberships` schema, migrations, tenant-scoping helpers, seed             | [Phase 2](../ROADMAP.md#phase-2--identity-and-institution) |
| 3. Clerk Auth, Institutions & Tenant RBAC | [03-auth-and-rbac.md](03-auth-and-rbac.md)                   | `T3.1`–`T3.7` (7) | Clerk auth in web & API, user resolution, `TenantGuard` & `RolesGuard`, `institutions` & `memberships` modules, cross-tenant test suite | [Phase 2](../ROADMAP.md#phase-2--identity-and-institution) |
| 4. Academic Structure                     | [04-academic-structure.md](04-academic-structure.md)         | `T4.1`–`T4.7` (7) | `courses`, `classes`, teacher assignments, student enrollments, ordered `lessons`, Manager/Teacher/Student UI                           | [Phase 3](../ROADMAP.md#phase-3--academic-structure)       |
| 5. Learning Materials                     | [05-learning-materials.md](05-learning-materials.md)         | `T5.1`–`T5.6` (6) | `materials` schema & API, sanitized Markdown & YouTube embeds, Teacher authoring UI, Student lesson viewer, RTL tests                   | [Phase 4](../ROADMAP.md#phase-4--learning-materials)       |
| 6. MVP Polish, Verification & Release     | [06-mvp-polish-and-release.md](06-mvp-polish-and-release.md) | `T6.1`–`T6.5` (5) | `DESIGN.md` accessibility audit, end-to-end MVP smoke suite, API hosting decision, staging deployment, `release/0.1.0` prep             | [Phase 6](../ROADMAP.md#phase-6--quality-and-deployment)   |

> [!NOTE]
> Phase 5 (Grades and Attendance) in [ROADMAP.md](../ROADMAP.md#phase-5--academic-records) is intentionally deferred to Post-MVP so the core learning and tenant-isolation loop ships reliably first.
