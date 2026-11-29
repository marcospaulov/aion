# Milestone 2 — Database Layer & Multi-Tenant Foundation

**Goal:** Set up Neon PostgreSQL with Drizzle ORM, define the core identity and tenancy tables (`institutions`, `users`, `institution_memberships`), create SQL migrations, enforce tenant-scoping helpers, and provide an idempotent dev/test seed.

**Reference:** [Domain Model](../DOMAIN.md), [Multi-Tenancy and Authorization](../MULTI_TENANCY.md), [MVP Open Defaults](../MVP.md#proposed-mvp-defaults-for-open-decisions)

> [!IMPORTANT]
> Confirm the **Multi-institution membership** default in [MVP.md](../MVP.md#proposed-mvp-defaults-for-open-decisions) before implementing `T2.2`.

---

### T2.1 — Configure Drizzle ORM and Neon PostgreSQL Client

- **Status:** `[ ] Todo`
- **Branch:** `feat/drizzle-neon-setup`
- **Depends on:** `T1.3`
- **Target Paths:**
  - `apps/api/drizzle.config.ts`
  - `apps/api/src/shared/database/database.module.ts`
  - `apps/api/src/shared/database/database.service.ts`
  - `apps/api/src/shared/database/schema/index.ts`
  - `apps/api/package.json`
- **Little Steps:**
  - [ ] Install `drizzle-orm`, `@neondatabase/serverless` (or `pg` / `postgres` driver compatible with local Postgres + Neon), and `drizzle-kit` as dev dependency in `apps/api`.
  - [ ] Create `apps/api/drizzle.config.ts` pointing to `src/shared/database/schema/index.ts` and `src/shared/database/migrations/`.
  - [ ] Create a global NestJS `DatabaseModule` and `DatabaseService` exposing the typed Drizzle `db` instance.
  - [ ] Export `schema/index.ts` as the single schema registry for Drizzle queries and relations.
- **Done When:**
  - `apps/api` builds and boots with `DatabaseModule` wired into `AppModule`.
  - `pnpm --filter api check-types` passes.

---

### T2.2 — Define Core Schema (`institutions`, `users`, `institution_memberships`)

- **Status:** `[ ] Todo`
- **Branch:** `feat/core-tenancy-schema`
- **Depends on:** `T2.1`
- **Target Paths:**
  - `apps/api/src/shared/database/schema/institutions.ts`
  - `apps/api/src/shared/database/schema/users.ts`
  - `apps/api/src/shared/database/schema/institution-memberships.ts`
  - `apps/api/src/shared/database/schema/index.ts`
- **Little Steps:**
  - [ ] Define `institutions` table (`id` UUID PK, `name`, `slug` unique, `created_at`, `updated_at`).
  - [ ] Define `users` table (`id` UUID PK, `clerk_user_id` unique, `email`, `full_name`, `created_at`, `updated_at`).
  - [ ] Define `institution_role` PostgreSQL enum (`MANAGER`, `TEACHER`, `STUDENT`) and `institution_memberships` table (`id` UUID PK, `institution_id` FK, `user_id` FK, `role`, `created_at`, `updated_at`).
  - [ ] Add composite unique index on `(institution_id, user_id)` and lookup indexes on `institution_id` and `user_id`.
- **Done When:**
  - Schema types and relations compile cleanly with `pnpm --filter api check-types`.

---

### T2.3 — Generate Initial SQL Migration and Database Scripts

- **Status:** `[ ] Todo`
- **Branch:** `chore/initial-db-migrations`
- **Depends on:** `T2.2`
- **Target Paths:**
  - `apps/api/src/shared/database/migrations/`
  - `apps/api/package.json`
  - `package.json`
- **Little Steps:**
  - [ ] Add `db:generate`, `db:migrate`, and `db:studio` scripts to `apps/api/package.json`.
  - [ ] Generate the initial migration SQL from the Drizzle schema using `drizzle-kit generate`.
  - [ ] Review generated SQL to confirm foreign keys, `ON DELETE` behaviors, unique constraints, and indexes are accurate.
  - [ ] Run `db:migrate` against a local or Neon development database branch to verify clean execution.
- **Done When:**
  - Migration applies cleanly from an empty database and `drizzle-kit` reports no pending schema drift.

---

### T2.4 — Implement Tenant-Scoping Query Helpers and Domain Errors

- **Status:** `[ ] Todo`
- **Branch:** `feat/tenant-scoping-helpers`
- **Depends on:** `T2.2`
- **Target Paths:**
  - `apps/api/src/shared/tenancy/tenant-scope.ts`
  - `apps/api/src/shared/domain/errors.ts`
  - `apps/api/src/shared/http/domain-exception.filter.ts`
- **Little Steps:**
  - [ ] Define shared domain errors (`NotFoundError`, `ForbiddenError`, `ConflictError`, `ValidationError`) in `apps/api/src/shared/domain/errors.ts`.
  - [ ] Implement reusable tenant-filtering helpers (e.g., `withInstitutionScope(table.institutionId, institutionId)`) in `apps/api/src/shared/tenancy/tenant-scope.ts`.
  - [ ] Map domain errors in the HTTP exception filter so cross-tenant misses never leak whether another tenant's record exists.
  - [ ] Write unit tests for tenant-scope predicate helpers and exception-filter status code mapping.
- **Done When:**
  - Unit tests pass via `pnpm --filter api test`.

---

### T2.5 — Create Idempotent Development & Test Seed Script

- **Status:** `[ ] Todo`
- **Branch:** `feat/db-seed-script`
- **Depends on:** `T2.3`
- **Target Paths:**
  - `apps/api/src/shared/database/seed.ts`
  - `apps/api/package.json`
- **Little Steps:**
  - [ ] Create `apps/api/src/shared/database/seed.ts` that upserts two sample institutions (e.g., `alpha-academy` and `beta-institute`).
  - [ ] Seed sample users and memberships (`MANAGER`, `TEACHER`, `STUDENT`) in each institution using safe development Clerk placeholder IDs.
  - [ ] Add a `db:seed` script in `apps/api/package.json` and document it in `apps/api/README.md`.
  - [ ] Ensure running `db:seed` twice produces zero duplicate rows or errors.
- **Done When:**
  - Running `pnpm --filter api db:seed` twice succeeds idempotently and populates both test tenants.

---

### T2.6 — Add Database Health Check and Tenant Repository Tests

- **Status:** `[ ] Todo`
- **Branch:** `test/db-health-and-tenancy`
- **Depends on:** `T2.4`, `T2.5`
- **Target Paths:**
  - `apps/api/src/shared/http/health.controller.ts`
  - `apps/api/src/shared/database/database.service.spec.ts`
- **Little Steps:**
  - [ ] Add a lightweight `SELECT 1` readiness probe in `HealthController` (e.g., `GET /health/ready`) returning `503` if DB connectivity fails.
  - [ ] Add tests verifying `HealthController` reports healthy when the DB check succeeds and unhealthy on DB failure.
  - [ ] Add integration/unit tests confirming tenant-scoped helper queries exclude records from other institutions.
- **Done When:**
  - `pnpm --filter api test` and `pnpm --filter api check-types` pass.
