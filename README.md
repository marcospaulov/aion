# Aion

Aion is a multi-tenant educational platform that helps educational institutions organize academic activities and provide a structured digital learning environment.

The platform brings institution managers, teachers, and students together to manage courses, classes, lessons, learning materials, grades, and attendance.

## Vision

Build a flexible, accessible digital learning environment that simplifies academic management while giving teachers the freedom to organize and deliver educational content.

## Core Principles

- **Institution-level tenancy:** Each institution is an independent tenant.
- **Data isolation:** Users can only access data they are authorized to access within their institution.
- **Teacher autonomy:** Teachers can organize their educational content and lesson structure.
- **Clear permissions:** Access is based on role and institutional membership.
- **Incremental delivery:** Start with a reliable core and expand based on validated needs.

## Main Capabilities

- Institution and membership management
- User registration and role assignment
- Course and class management
- Lesson and learning-material organization
- Markdown-based learning content
- YouTube video embedding
- Grade and attendance management

## Technology Overview

The planned stack is:

- PNPM Workspaces and Turborepo for the monorepo
- Next.js for the web application
- NestJS for the API
- PostgreSQL hosted on Neon
- Drizzle ORM
- Clerk for authentication
- Tailwind CSS and shadcn/ui
- Vitest and React Testing Library

See [TECH_STACK.md](docs/TECH_STACK.md) and [ARCHITECTURE.md](docs/ARCHITECTURE.md) for details.

## Getting Started

### Requirements

- Node.js `>=26.13.1`
- PNPM `12.21.0`

### Setup & Development

Copy `.env.example` to `.env` (or configure `apps/api/.env` and `apps/web/.env`) and provide your PostgreSQL and Clerk credentials when ready, then run:

```bash
pnpm install
pnpm dev
```

In development, the NestJS API runs at `http://localhost:3000` and the Next.js web application runs at `http://localhost:3001`.

### Docker Development (Auto-Reload)

You can also run PostgreSQL, the API, and the web application in Docker with live auto-reload (bind-mounted source directories, automatic Drizzle migrations on `api` startup, and automatic Compose rebuilds when dependencies change). By default `api` connects to the `postgres` Compose service (`aion_postgres_data` volume); set `DOCKER_DATABASE_URL` in `.env` if you want the container to target an external Neon database instead:

- `pnpm docker:dev` — build and start `postgres`, `api`, and `web` containers with auto-reload (`./scripts/docker-dev.sh`)
- `pnpm docker:rebuild` — rebuild container images from scratch (`--no-cache`) and start
- `pnpm docker:logs` — follow container logs
- `pnpm docker:down` — stop and remove development containers

### Workspace Commands

Run all commands from the monorepo root:

- `pnpm dev` — start development servers for all apps and packages
- `pnpm build` — build all apps and packages
- `pnpm lint` — lint all workspaces
- `pnpm check-types` — run TypeScript type checking across workspaces
- `pnpm test` — run unit/integration tests across workspaces
- `pnpm test:e2e` — run end-to-end tests across workspaces
- `pnpm format` — format TypeScript, TSX, and Markdown files with Prettier
- `pnpm db:generate` — generate Drizzle SQL migrations from `apps/api` schema
- `pnpm db:migrate` — apply Drizzle SQL migrations to `DATABASE_URL`
- `pnpm db:seed` — run idempotent dev/test database seed script
- `pnpm db:studio` — launch Drizzle Studio for `apps/api`

Git hooks are managed with Lefthook (`lefthook.yml`): `commit-msg` validates Conventional Commits via Commitlint, and `pre-push` runs the full CI verification sequence (`lint`, `check-types`, `test`, `test:e2e`, `build`, `prettier --check .`).

## Repository Documentation

- [Product Definition](docs/PRODUCT.md)
- [Domain Model](docs/DOMAIN.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Technology Stack](docs/TECH_STACK.md)
- [Multi-Tenancy and Authorization](docs/MULTI_TENANCY.md)
- [Roadmap](docs/ROADMAP.md)
- [MVP Definition](docs/MVP.md)
- [Step-by-Step Task Backlog](docs/tasks/README.md)
- [Agent Guidelines](AGENTS.md)
- [Design System Guidelines](DESIGN.md)

## Project Status

Phase 1 (Repository Foundation / Milestone 1), Phase 2 (Identity and Institution / Milestones 2 & 3), Phase 3 (Academic Structure / Milestone 4), Phase 4 (Learning Materials / Milestone 5), and Phase 5 (Academic Records: `assessments`, `grades`, `attendance_sessions`, and `attendance_records` schemas + migration `0003`, tenant-scoped NestJS `grades` and `attendance` modules with RBAC and cross-tenant isolation tests, Teacher/Manager gradebook & roll-call UI, Student read-only personal grades & attendance views, and RTL test suites) are implemented on `feature/phase-5-academic-records`. Live `pnpm db:migrate` and `pnpm db:seed` await a reachable PostgreSQL `DATABASE_URL` (or `pnpm docker:dev`). The project is ready for Phase 6 / Milestone 6 (MVP Polish, Verification & Release), tracked in [docs/ROADMAP.md](docs/ROADMAP.md), [docs/MVP.md](docs/MVP.md), and [docs/tasks/README.md](docs/tasks/README.md). Features and technical choices marked **TBD** require confirmation before implementation.
