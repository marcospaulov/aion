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

```bash
pnpm install
pnpm dev
```

In development, the NestJS API runs at `http://localhost:3000` and the Next.js web application runs at `http://localhost:3001`.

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

The monorepo foundation (PNPM workspace, Turborepo, Next.js and NestJS starter applications, shared ESLint/TypeScript/Jest configs, Git Flow, and Conventional Commits with Lefthook) is initialized. The project is transitioning into MVP implementation tracked in [docs/MVP.md](docs/MVP.md) and [docs/tasks/README.md](docs/tasks/README.md). Features and technical choices marked **TBD** require confirmation before implementation.
