# Milestone 2 — Database Layer & Multi-Tenant Foundation

**Goal:** Set up Neon PostgreSQL with Drizzle ORM, define the core identity and tenancy tables (`institutions`, `users`, `institution_memberships`), create SQL migrations, enforce tenant-scoping helpers, and provide an idempotent dev/test seed.

**Reference:** [Domain Model](../DOMAIN.md), [Multi-Tenancy and Authorization](../MULTI_TENANCY.md), [MVP Open Defaults](../MVP.md#proposed-mvp-defaults-for-open-decisions)

> [!NOTE]
> The **Multi-institution membership** default in [MVP.md](../MVP.md#proposed-mvp-defaults-for-open-decisions) is confirmed (`institution_memberships` with unique `(institution_id, user_id)` and `MANAGER`, `TEACHER`, `STUDENT` roles).

---

### T2.1 — Configure Drizzle ORM and Neon PostgreSQL Client

- **Status:** `[x] Done`
- **Branch:** `feature/phase-2-database-and-tenancy`
- **Depends on:** `T1.3`
- **Target Paths:**
  - `apps/api/drizzle.config.ts`
  - `apps/api/src/shared/database/database.module.ts`
  - `apps/api/src/shared/database/database.service.ts`
  - `apps/api/src/shared/database/schema/index.ts`
  - `apps/api/package.json`
- **Little Steps:**
  - [x] Install `drizzle-orm`, `pg` (`node-postgres`, compatible with both local PostgreSQL and Neon), `drizzle-kit`, and `@types/pg` as dev dependencies in `apps/api`.
  - [x] Create `apps/api/drizzle.config.ts` pointing to `src/shared/database/schema/index.ts` and `src/shared/database/migrations/`.
  - [x] Create a global NestJS `DatabaseModule` and `DatabaseService` exposing the typed Drizzle `db` instance.
  - [x] Export `schema/index.ts` as the single schema registry for Drizzle queries and relations.
- **Done When:**
  - `apps/api` builds and boots with `DatabaseModule` wired into `AppModule`.
  - `pnpm --filter api check-types` passes.

---

### T2.2 — Define Core Schema (`institutions`, `users`, `institution_memberships`)

- **Status:** `[x] Done`
- **Branch:** `feature/phase-2-database-and-tenancy`
- **Depends on:** `T2.1`
- **Target Paths:**
  - `apps/api/src/shared/database/schema/institutions.ts`
  - `apps/api/src/shared/database/schema/users.ts`
  - `apps/api/src/shared/database/schema/institution-memberships.ts`
  - `apps/api/src/shared/database/schema/relations.ts`
  - `apps/api/src/shared/database/schema/index.ts`
- **Little Steps:**
  - [x] Define `institutions` table (`id` UUID PK, `name`, `slug` unique, `created_at`, `updated_at`).
  - [x] Define `users` table (`id` UUID PK, `clerk_user_id` unique, `email`, `full_name`, `created_at`, `updated_at`).
  - [x] Define `institution_role` PostgreSQL enum (`MANAGER`, `TEACHER`, `STUDENT`) and `institution_memberships` table (`id` UUID PK, `institution_id` FK, `user_id` FK, `role`, `created_at`, `updated_at`).
  - [x] Add composite unique index on `(institution_id, user_id)` and lookup indexes on `institution_id` and `user_id`.
- **Done When:**
  - Schema types and relations compile cleanly with `pnpm --filter api check-types`.

---

### T2.3 — Generate Initial SQL Migration and Database Scripts

- **Status:** `[~] Implemented (awaiting live DATABASE_URL for db:migrate)`
- **Branch:** `feature/phase-2-database-and-tenancy`
- **Depends on:** `T2.2`
- **Target Paths:**
  - `apps/api/src/shared/database/migrations/`
  - `apps/api/package.json`
  - `package.json`
- **Little Steps:**
  - [x] Add `db:generate`, `db:migrate`, and `db:studio` scripts to `apps/api/package.json` and root `package.json`.
  - [x] Generate the initial migration SQL (`apps/api/src/shared/database/migrations/0000_groovy_solo.sql`) from the Drizzle schema using `drizzle-kit generate` and verify `drizzle-kit check` reports no pending drift.
  - [x] Review generated SQL to confirm foreign keys, `ON DELETE cascade` behaviors, unique constraints, and indexes are accurate.
  - [ ] Run `db:migrate` against a local or Neon development database branch to verify clean execution (pending a reachable `DATABASE_URL`).
- **Done When:**
  - Migration applies cleanly from an empty database and `drizzle-kit` reports no pending schema drift.

---

### T2.4 — Implement Tenant-Scoping Query Helpers and Domain Errors

- **Status:** `[x] Done`
- **Branch:** `feature/phase-2-database-and-tenancy`
- **Depends on:** `T2.2`
- **Target Paths:**
  - `apps/api/src/shared/tenancy/tenant-scope.ts`
  - `apps/api/src/shared/domain/domain-error.ts`
  - `apps/api/src/shared/http/http-exception.filter.ts`
- **Little Steps:**
  - [x] Define shared domain errors and aliases (`NotFoundError`, `ForbiddenError`, `ConflictError`, `ValidationError`) in `apps/api/src/shared/domain/domain-error.ts`.
  - [x] Implement reusable tenant-filtering helpers (`assertValidInstitutionId`, `withInstitutionScope`, `andInstitutionScope`, `assertTenantOwnership`, `filterByInstitutionScope`) in `apps/api/src/shared/tenancy/tenant-scope.ts`.
  - [x] Verify `GlobalHttpExceptionFilter` maps domain errors so cross-tenant misses never leak whether another tenant's record exists.
  - [x] Write unit tests (`tenant-scope.spec.ts` and `http-exception.filter.spec.ts`) for tenant-scope predicate helpers and exception-filter status code mapping.
- **Done When:**
  - Unit tests pass via `pnpm --filter api test`.

---

### T2.5 — Create Idempotent Development & Test Seed Script

- **Status:** `[~] Implemented (unit-tested; awaiting live DATABASE_URL for db:seed)`
- **Branch:** `feature/phase-2-database-and-tenancy`
- **Depends on:** `T2.3`
- **Target Paths:**
  - `apps/api/src/shared/database/seed.ts`
  - `apps/api/src/shared/database/seed.spec.ts`
  - `apps/api/package.json`
- **Little Steps:**
  - [x] Create `apps/api/src/shared/database/seed.ts` that upserts two sample institutions (`alpha-academy` and `beta-institute`).
  - [x] Seed sample users and memberships (`MANAGER`, `TEACHER`, `STUDENT`) in each institution using safe development Clerk placeholder IDs.
  - [x] Add a `db:seed` script in `apps/api/package.json` (and root `package.json`) and document it in `apps/api/README.md`.
  - [x] Verify idempotency in `apps/api/src/shared/database/seed.spec.ts`; live `pnpm --filter api db:seed` execution against PostgreSQL awaits a reachable `DATABASE_URL`.
- **Done When:**
  - Running `pnpm --filter api db:seed` twice succeeds idempotently and populates both test tenants.

---

### T2.6 — Add Database Health Check and Tenant Repository Tests

- **Status:** `[x] Done`
- **Branch:** `feature/phase-2-database-and-tenancy`
- **Depends on:** `T2.4`, `T2.5`
- **Target Paths:**
  - `apps/api/src/shared/http/health.controller.ts`
  - `apps/api/src/shared/http/health.controller.spec.ts`
  - `apps/api/src/shared/database/database.service.spec.ts`
- **Little Steps:**
  - [x] Add a lightweight `SELECT 1` readiness probe in `HealthController` (`GET /health/ready`) returning `503` if DB connectivity fails.
  - [x] Add tests verifying `HealthController` reports healthy when the DB check succeeds and unhealthy (`503`) without leaking secrets on DB failure.
  - [x] Add unit tests (`database.service.spec.ts` and `tenant-scope.spec.ts`) confirming DB lifecycle/readiness checks and tenant-scoped helper queries exclude records from other institutions.
- **Done When:**
  - `pnpm --filter api test` and `pnpm --filter api check-types` pass.
