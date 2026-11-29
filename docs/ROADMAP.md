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

> **Status:** Initialized — Milestone 2 (Database & Multi-Tenant Foundation: Drizzle ORM + `pg`, core tenancy schema & initial SQL migration, tenant-scoping helpers, idempotent seed, and `GET /health/ready`) is implemented on `feature/phase-2-database-and-tenancy`. Milestone 3 (Clerk authentication, `institutions` & `memberships` modules, `TenantGuard` & `RolesGuard`, and cross-tenant integration tests) is next.

- [ ] Integrate Clerk authentication
- [ ] Create institution domain and persistence
- [ ] Implement institution membership
- [x] Define institution roles
- [ ] Enforce tenant authorization
- [ ] Add cross-tenant isolation tests

## Phase 3 — Academic Structure

- [ ] Define course and class relationships
- [ ] Implement teacher assignment
- [ ] Implement student enrollment
- [ ] Implement lesson organization
- [ ] Validate the final domain model

## Phase 4 — Learning Materials

- [ ] Implement Markdown materials
- [ ] Implement YouTube video materials
- [ ] Build lesson material navigation
- [ ] Add student access to assigned materials

## Phase 5 — Academic Records

- [ ] Define assessment and grading rules
- [ ] Implement grade records
- [ ] Define attendance sessions and statuses
- [ ] Implement attendance management
- [ ] Confirm student visibility rules

## Phase 6 — Quality and Deployment

- [ ] Complete essential unit and integration tests
- [ ] Review accessibility and responsive behavior
- [ ] Configure staging deployment
- [ ] Validate hosting requirements for the API
- [ ] Document deployment and operational procedures

## Open Decisions

- ~~Can one user belong to multiple institutions?~~ **Confirmed:** Yes — many-to-many via `institution_memberships` with unique `(institution_id, user_id)`.
- What is the precise distinction between Course and Class?
- Can students view their own grades and attendance?
- What grading scales and assessment types are required?
- What attendance statuses and session model are needed?
- What is the final API hosting strategy?
- What are the final brand and design tokens?
