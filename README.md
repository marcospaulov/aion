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

You can also run both applications in Docker with live auto-reload (bind-mounted source directories plus automatic Compose rebuilds when dependencies change):

- `pnpm docker:dev` — build and start `api` and `web` containers with auto-reload (`./scripts/docker-dev.sh`)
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

Phase 1 (Repository Foundation / Milestone 1: clean `GET /health`, `.env.example` templates and typed config loader, NestJS modular Clean Architecture paths with global `ValidationPipe` and exception filter, Tailwind CSS v4 + shadcn/ui tokens, Next.js feature paths and typed API client, Vitest + React Testing Library, and GitHub Actions CI) is complete. The project is now ready for Phase 2 / Milestone 2 (Neon + Drizzle database and multi-tenant foundation) tracked in [docs/MVP.md](docs/MVP.md) and [docs/tasks/README.md](docs/tasks/README.md). Features and technical choices marked **TBD** require confirmation before implementation.
