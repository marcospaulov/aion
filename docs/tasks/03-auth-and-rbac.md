# Milestone 3 — Clerk Auth, Institutions & Tenant RBAC

**Goal:** Integrate Clerk authentication across `apps/web` and `apps/api`, sync authenticated identities to local `users`, enforce server-side tenant & role authorization (`TenantGuard`, `RolesGuard`), implement `institutions` and `memberships` modules, and prove cross-tenant isolation via automated tests.

**Reference:** [Multi-Tenancy and Authorization](../MULTI_TENANCY.md), [Architecture](../ARCHITECTURE.md), [MVP Open Defaults](../MVP.md#proposed-mvp-defaults-for-open-decisions)

> [!NOTE]
> The **Roles in MVP** (`MANAGER`, `TEACHER`, `STUDENT`), **Multi-institution membership**, and self-serve institution creation (`POST /institutions`) defaults in [MVP.md](../MVP.md#proposed-mvp-defaults-for-open-decisions) are confirmed.

---

### T3.1 — Integrate Clerk in `apps/web` (`ClerkProvider`, Proxy/Middleware, Auth Routes)

- **Status:** `[x] Done`
- **Branch:** `feature/phase-2-database-and-tenancy`
- **Depends on:** `T1.5`
- **Target Paths:**
  - `apps/web/app/layout.tsx`
  - `apps/web/proxy.ts`
  - `apps/web/app/(auth)/sign-in/[[...sign-in]]/page.tsx`
  - `apps/web/app/(auth)/sign-up/[[...sign-up]]/page.tsx`
  - `apps/web/features/auth/`
  - `apps/web/shared/api/client.ts`
- **Little Steps:**
  - [x] Install `@clerk/nextjs` in `apps/web` and wrap the root layout in `AionAuthProvider` (`ClerkProvider` when publishable key is configured).
  - [x] Add Next.js 16 `apps/web/proxy.ts` protecting `/institutions` and `/:institutionSlug/(dashboard|members|courses|classes|lessons)` routes while keeping `/`, `/sign-in`, and `/sign-up` public.
  - [x] Create Clerk `<SignIn />` and `<SignUp />` pages under `apps/web/app/(auth)/` wrapped in `<Suspense>`.
  - [x] Update `apps/web/shared/api/client.ts` (`createAuthenticatedApiClient`) and `useAuthenticatedApi` to attach the Clerk session token and active institution context on API calls.
- **Acceptance/Done When:** Unauthenticated visits to protected app routes redirect to `/sign-in` when Clerk keys are configured, and signed-in users reach the authenticated app shell.

---

### T3.2 — Implement Clerk JWT Verification Guard in `apps/api`

- **Status:** `[x] Done`
- **Branch:** `feature/phase-2-database-and-tenancy`
- **Depends on:** `T2.1`, `T3.1`
- **Target Paths:**
  - `apps/api/src/shared/auth/clerk-auth.guard.ts`
  - `apps/api/src/shared/auth/clerk-token-verifier.service.ts`
  - `apps/api/src/shared/auth/current-user.decorator.ts`
  - `apps/api/src/shared/auth/public.decorator.ts`
  - `apps/api/src/shared/auth/auth.module.ts`
  - `apps/api/src/shared/auth/clerk-auth.guard.spec.ts`
- **Little Steps:**
  - [x] Install `@clerk/backend` in `apps/api` and implement bearer token verification in `ClerkTokenVerifier` and `ClerkAuthGuard`.
  - [x] Add `@Public()` metadata decorator (used on `HealthController`) and register `ClerkAuthGuard` globally via `APP_GUARD`.
  - [x] Add `@CurrentUser()` parameter decorator returning verified `{ clerkUserId, email, fullName }`.
  - [x] Write unit tests covering missing, malformed, and invalid tokens (`401 Unauthorized`).
- **Done When:**
  - Protected endpoints reject missing/invalid bearer tokens with `401`; `/health` remains public; unit tests pass.

---

### T3.3 — Implement User Identity Resolution and `GET /me`

- **Status:** `[x] Done`
- **Branch:** `feature/phase-2-database-and-tenancy`
- **Depends on:** `T2.2`, `T3.2`
- **Target Paths:**
  - `apps/api/src/modules/users/` (`users.controller.ts`, `users.service.ts`, `users.repository.ts`, `users.module.ts`, `users.service.spec.ts`)
- **Little Steps:**
  - [x] Implement upsert/lookup (and pending invite claiming) of local `users` row by `clerk_user_id` using the authenticated Clerk identity.
  - [x] Implement `GET /me` returning the internal user profile and their `institution_memberships` (with institution `id`, `name`, `slug`, and `role`).
  - [x] Add unit tests verifying first-time sign-in creates/resolves a `users` record idempotently.
- **Done When:**
  - `GET /me` returns the local user and memberships for an authenticated token; `pnpm --filter api test` passes.

---

### T3.4 — Implement Server-Side `TenantGuard` and `RolesGuard`

- **Status:** `[x] Done`
- **Branch:** `feature/phase-2-database-and-tenancy`
- **Depends on:** `T3.3`
- **Target Paths:**
  - `apps/api/src/shared/tenancy/tenant.guard.ts`
  - `apps/api/src/shared/tenancy/roles.guard.ts`
  - `apps/api/src/shared/tenancy/roles.decorator.ts`
  - `apps/api/src/shared/tenancy/tenant-context.decorator.ts`
  - `apps/api/src/shared/tenancy/tenant-membership.resolver.ts`
  - `apps/api/src/shared/tenancy/tenancy.module.ts`
- **Little Steps:**
  - [x] Resolve the requested institution (`x-institution-id` header or route param) and verify an active `institution_memberships` row exists for the authenticated internal user in PostgreSQL.
  - [x] Never trust a client-supplied institution ID without matching database membership (`403 Forbidden`).
  - [x] Implement `@Roles(...)` and `RolesGuard` checking the resolved membership's `role`.
  - [x] Expose `@TenantContext()` providing `{ institutionId, userId, clerkUserId, role }` to controllers.
  - [x] Add unit tests (`tenant.guard.spec.ts`, `roles.guard.spec.ts`) covering valid membership, non-member institution access, and insufficient role.
- **Done When:**
  - Guards reject non-members and unauthorized roles on protected routes; all guard tests pass.

---

### T3.5 — Implement `institutions` Module

- **Status:** `[x] Done`
- **Branch:** `feature/phase-2-database-and-tenancy`
- **Depends on:** `T3.4`
- **Target Paths:**
  - `apps/api/src/modules/institutions/` (lean module: controller, service, repository, `dto/`, `institutions.service.spec.ts`)
  - `apps/web/features/institutions/`
  - `apps/web/app/(app)/institutions/page.tsx`
- **Little Steps:**
  - [x] Implement `GET /institutions/current` and `PATCH /institutions/current` (Manager-only update of institution name/slug).
  - [x] Implement `POST /institutions` (transactional creation of an institution + `MANAGER` membership for the creator).
  - [x] Build the institution switcher / onboarding screen and settings card in `apps/web/features/institutions/`.
  - [x] Add API unit tests (`institutions.service.spec.ts`) and web RTL component tests (`institution-switcher.test.tsx`).
- **Done When:**
  - Authenticated users can select/create institutions and Managers can view/update their own institution settings; tests pass.

---

### T3.6 — Implement `memberships` Module and Manager Members UI

- **Status:** `[x] Done`
- **Branch:** `feature/phase-2-database-and-tenancy`
- **Depends on:** `T3.4`
- **Target Paths:**
  - `apps/api/src/modules/memberships/` (`domain/`, `application/`, `infrastructure/`, `presentation/`, `memberships.module.ts`)
  - `apps/web/features/memberships/`
  - `apps/web/app/(app)/[institutionSlug]/members/page.tsx`
- **Little Steps:**
  - [x] Implement `GET /memberships` (list members in current institution), `POST /memberships` (Manager assigns/invites user with `MANAGER | TEACHER | STUDENT` role), `PATCH /memberships/:id` (role update), and `DELETE /memberships/:id` (prevent removing/demoting the last Manager).
  - [x] Enforce strict `institutionId` scoping on every membership query and mutation.
  - [x] Build the Manager Members page (`apps/web/app/(app)/[institutionSlug]/members/page.tsx`) with role badges, add-member dialog, and confirmation dialog on removal per `DESIGN.md`, plus RTL tests (`members-manager.test.tsx`).
- **Done When:**
  - Manager can list, add, update roles, and remove members inside their own institution; Teachers/Students receive `403` on membership mutations.

---

### T3.7 — Build Dedicated Cross-Tenant Isolation & RBAC Test Suite

- **Status:** `[x] Done`
- **Branch:** `feature/phase-2-database-and-tenancy`
- **Depends on:** `T3.5`, `T3.6`
- **Target Paths:**
  - `apps/api/test/tenancy-isolation.spec.ts`
  - `apps/api/vitest.config.ts`
- **Little Steps:**
  - [x] Set up fixtures with Institution A (Manager A, Teacher A, Student A) and Institution B (Manager B, Teacher B, Student B).
  - [x] Assert every Institution A actor is denied when targeting Institution B via `x-institution-id` or Institution B record IDs.
  - [x] Assert error payloads never leak whether Institution B records exist.
  - [x] Assert Student and Teacher actors cannot invoke Manager-only endpoints within their own institution.
- **Done When:**
  - `pnpm --filter api test` executes and passes the full cross-tenant isolation & RBAC matrix.
