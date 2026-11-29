# Milestone 3 — Clerk Auth, Institutions & Tenant RBAC

**Goal:** Integrate Clerk authentication across `apps/web` and `apps/api`, sync authenticated identities to local `users`, enforce server-side tenant & role authorization (`TenantGuard`, `RolesGuard`), implement `institutions` and `memberships` modules, and prove cross-tenant isolation via automated tests.

**Reference:** [Multi-Tenancy and Authorization](../MULTI_TENANCY.md), [Architecture](../ARCHITECTURE.md), [MVP Open Defaults](../MVP.md#proposed-mvp-defaults-for-open-decisions)

> [!IMPORTANT]
> Confirm the **Roles in MVP** and **Multi-institution membership** defaults in [MVP.md](../MVP.md#proposed-mvp-defaults-for-open-decisions) before implementing `T3.4`–`T3.6`.

---

### T3.1 — Integrate Clerk in `apps/web` (`ClerkProvider`, Middleware, Auth Routes)

- **Status:** `[ ] Todo`
- **Branch:** `feature/web-clerk-auth`
- **Depends on:** `T1.5`
- **Target Paths:**
  - `apps/web/app/layout.tsx`
  - `apps/web/middleware.ts`
  - `apps/web/app/(auth)/sign-in/[[...sign-in]]/page.tsx`
  - `apps/web/app/(auth)/sign-up/[[...sign-up]]/page.tsx`
  - `apps/web/features/auth/`
- **Little Steps:**
  - [ ] Install `@clerk/nextjs` in `apps/web` and wrap the root layout in `ClerkProvider`.
  - [ ] Add `apps/web/middleware.ts` protecting `/(app)/**` routes while keeping `/`, `/sign-in`, and `/sign-up` public.
  - [ ] Create sign-in and sign-up pages under `apps/web/app/(auth)/`.
  - [ ] Update `apps/web/shared/api/client.ts` to attach the Clerk session token and active institution context on API calls.
- **Acceptance/Done When:** Unauthenticated visits to `/(app)/...` redirect to `/sign-in`, and signed-in users reach the authenticated app shell.

---

### T3.2 — Implement Clerk JWT Verification Guard in `apps/api`

- **Status:** `[ ] Todo`
- **Branch:** `feature/api-clerk-guard`
- **Depends on:** `T2.1`, `T3.1`
- **Target Paths:**
  - `apps/api/src/shared/auth/clerk-auth.guard.ts`
  - `apps/api/src/shared/auth/current-user.decorator.ts`
  - `apps/api/src/shared/auth/public.decorator.ts`
  - `apps/api/src/shared/auth/auth.module.ts`
- **Little Steps:**
  - [ ] Install `@clerk/backend` in `apps/api` and implement bearer token verification in `ClerkAuthGuard`.
  - [ ] Add `@Public()` metadata decorator (used on `GET /health`) and register `ClerkAuthGuard` globally.
  - [ ] Add `@CurrentUser()` parameter decorator returning verified `{ clerkUserId, email, fullName }`.
  - [ ] Write unit tests covering missing, malformed, and invalid tokens (`401 Unauthorized`).
- **Done When:**
  - Protected endpoints reject missing/invalid bearer tokens with `401`; `/health` remains public; unit tests pass.

---

### T3.3 — Implement User Identity Resolution and `GET /me`

- **Status:** `[ ] Todo`
- **Branch:** `feature/api-user-resolution`
- **Depends on:** `T2.2`, `T3.2`
- **Target Paths:**
  - `apps/api/src/modules/users/` (lean module: controller, service, repository, `dto/`)
- **Little Steps:**
  - [ ] Implement upsert/lookup of local `users` row by `clerk_user_id` using the authenticated Clerk identity.
  - [ ] Implement `GET /me` returning the internal user profile and their `institution_memberships` (with institution `id`, `name`, `slug`, and `role`).
  - [ ] Add unit tests verifying first-time sign-in creates a single `users` record idempotently.
- **Done When:**
  - `GET /me` returns the local user and memberships for an authenticated token; `pnpm --filter api test` passes.

---

### T3.4 — Implement Server-Side `TenantGuard` and `RolesGuard`

- **Status:** `[ ] Todo`
- **Branch:** `feature/api-tenant-rbac-guards`
- **Depends on:** `T3.3`
- **Target Paths:**
  - `apps/api/src/shared/tenancy/tenant.guard.ts`
  - `apps/api/src/shared/tenancy/roles.guard.ts`
  - `apps/api/src/shared/tenancy/roles.decorator.ts`
  - `apps/api/src/shared/tenancy/tenant-context.decorator.ts`
- **Little Steps:**
  - [ ] Resolve the requested institution (`x-institution-id` header or route param) and verify an active `institution_memberships` row exists for the authenticated internal user in PostgreSQL.
  - [ ] Never trust a client-supplied institution ID without matching database membership (`403 Forbidden`).
  - [ ] Implement `@Roles(...)` and `RolesGuard` checking the resolved membership's `role`.
  - [ ] Expose `@TenantContext()` providing `{ institutionId, userId, role }` to controllers.
  - [ ] Add unit tests covering valid membership, non-member institution access, and insufficient role.
- **Done When:**
  - Guards reject non-members and unauthorized roles on protected routes; all guard tests pass.

---

### T3.5 — Implement `institutions` Module

- **Status:** `[ ] Todo`
- **Branch:** `feature/institutions-module`
- **Depends on:** `T3.4`
- **Target Paths:**
  - `apps/api/src/modules/institutions/` (lean module: controller, service, repository, `dto/`)
  - `apps/web/features/institutions/`
  - `apps/web/app/(app)/institutions/page.tsx`
- **Little Steps:**
  - [ ] Implement `GET /institutions/current` and `PATCH /institutions/current` (Manager-only update of institution name/settings).
  - [ ] Implement `POST /institutions` (transactional creation of an institution + `MANAGER` membership for the creator) if self-serve onboarding is enabled for MVP.
  - [ ] Build the institution switcher / onboarding screen in `apps/web/features/institutions/`.
  - [ ] Add API unit tests and web component tests for institution settings and switcher states.
- **Done When:**
  - Authenticated users can select their institution and Managers can view/update their own institution settings; tests pass.

---

### T3.6 — Implement `memberships` Module and Manager Members UI

- **Status:** `[ ] Todo`
- **Branch:** `feature/memberships-module`
- **Depends on:** `T3.4`
- **Target Paths:**
  - `apps/api/src/modules/memberships/` (expand into `domain/`, `application/`, `infrastructure/`, `presentation/` for role and last-manager invariants)
  - `apps/web/features/memberships/`
  - `apps/web/app/(app)/[institutionSlug]/members/page.tsx`
- **Little Steps:**
  - [ ] Implement `GET /memberships` (list members in current institution), `POST /memberships` (Manager assigns/invites user with `MANAGER | TEACHER | STUDENT` role), `PATCH /memberships/:id` (role update), and `DELETE /memberships/:id` (prevent removing the last Manager).
  - [ ] Enforce strict `institutionId` scoping on every membership query and mutation.
  - [ ] Build the Manager Members page (`apps/web/app/(app)/[institutionSlug]/members/page.tsx`) with role badges, add-member dialog, and confirmation on removal per `DESIGN.md`.
- **Done When:**
  - Manager can list, add, update roles, and remove members inside their own institution; Teachers/Students receive `403` on membership mutations.

---

### T3.7 — Build Dedicated Cross-Tenant Isolation & RBAC Test Suite

- **Status:** `[ ] Todo`
- **Branch:** `test/cross-tenant-isolation`
- **Depends on:** `T3.5`, `T3.6`
- **Target Paths:**
  - `apps/api/test/tenancy-isolation.spec.ts`
- **Little Steps:**
  - [ ] Set up fixtures with Institution A (Manager A, Teacher A, Student A) and Institution B (Manager B, Teacher B, Student B).
  - [ ] Assert every Institution A actor is denied when targeting Institution B via `x-institution-id` or Institution B record IDs.
  - [ ] Assert error payloads never leak whether Institution B records exist.
  - [ ] Assert Student and Teacher actors cannot invoke Manager-only endpoints within their own institution.
- **Done When:**
  - `pnpm --filter api test` executes and passes the full cross-tenant isolation & RBAC matrix.
