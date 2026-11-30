# Architecture

## Architectural Goals

- Maintain clear separation between frontend, API, and domain logic.
- Support multiple institutions with strict data isolation.
- Keep the codebase approachable for incremental development.
- Enable shared tooling and consistent scripts in a monorepo.

## Monorepo

The repository uses PNPM Workspaces and Turborepo.

### Current Initialized Layout

```text
.
├── .github/workflows/ci.yml       # Lint, typecheck, test, build, and format CI
├── apps/
│   ├── web/                       # Next.js application (port 3001, Tailwind v4, feature paths)
│   └── api/                       # NestJS application (port 3000, shared/ & modules/ layout)
├── packages/
│   ├── api/                       # Shared API contracts & enums (@repo/api)
│   ├── ui/                        # Shared Tailwind + shadcn/ui components (@repo/ui)
│   ├── eslint-config/             # Shared ESLint and Prettier configs
│   └── typescript-config/         # Shared tsconfig presets
├── docs/                          # Product, architecture, MVP, and task docs
├── AGENTS.md
├── DESIGN.md
├── README.md
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

### Target Application Paths (MVP Growth)

As MVP milestones progress (tracked in [MVP.md](MVP.md) and [tasks/01-foundation-and-paths.md](tasks/01-foundation-and-paths.md)), new domain modules and feature paths should follow this layout:

```text
apps/api/src/
├── shared/
│   ├── config/                    # Typed environment configuration
│   ├── database/                  # Drizzle client, schema index, migrations, seeds
│   ├── auth/                      # Clerk token verification guard and @CurrentUser()
│   ├── tenancy/                   # TenantGuard, RolesGuard, @TenantContext(), query helpers
│   ├── domain/                    # Shared domain error types and value helpers
│   └── http/                      # Health controller, exception filters, global pipes
└── modules/
    ├── users/                     # Lean module (controller, service, repository, dto/)
    ├── institutions/              # Lean module (controller, service, repository, dto/)
    ├── memberships/               # Expandable layers (domain/, application/, infrastructure/, presentation/)
    ├── courses/                   # Lean module (controller, service, repository, dto/)
    ├── classes/                   # Expandable layers (domain/, application/, infrastructure/, presentation/)
    ├── lessons/                   # Lean module (controller, service, repository, dto/)
    └── materials/                 # Expandable layers (domain/, application/, infrastructure/, presentation/)

apps/web/
├── app/
│   ├── (auth)/
│   │   ├── sign-in/
│   │   └── sign-up/
│   └── (app)/
│       └── [institutionSlug]/
│           ├── dashboard/
│           ├── members/
│           ├── courses/
│           ├── classes/
│           └── lessons/
├── features/
│   ├── auth/                      # components/, hooks/, api/, schemas/, __tests__/
│   ├── institutions/
│   ├── memberships/
│   ├── courses/
│   ├── classes/
│   ├── lessons/
│   └── materials/
└── shared/
    ├── api/                       # Typed API client wrapper and request helpers
    ├── components/                # App shell, navigation, shared layout states
    ├── lib/                       # Utilities and formatters
    └── types/                     # Frontend shared types
```

### Shared Packages Evolution

Keep shared packages small and create them only when there is real reuse:

- Replaced the starter `links` code in `packages/api` (`@repo/api`) with clean shared API contracts (which can evolve to `@repo/contracts` if broader schema sharing is needed across `apps/web` and `apps/api`).
- Evolved `packages/ui` (`@repo/ui`) with Tailwind CSS v4 and shadcn/ui components backed by shared design tokens from `DESIGN.md`.
- Retired `packages/jest-config` (`@repo/jest-config`) after migrating the workspace to Vitest and React Testing Library (`T1.6`).

## Frontend

The web application uses Next.js and a feature-oriented structure.

A feature may contain its UI, hooks, schemas, API access, and tests. Shared application infrastructure should remain separate from domain-specific features.

## Backend

The API uses NestJS with **Pragmatic Modular Clean Architecture**, introducing explicit Clean Architecture layers only where they provide meaningful separation.

Recommended conceptual layers:

- **Domain:** business rules and core concepts
- **Application:** use cases and orchestration
- **Infrastructure:** database, authentication integration, and external services
- **Presentation:** NestJS controllers, DTOs, and API boundary

### When to Expand Layers

- **Lean default (`users`, `institutions`, `courses`, `lessons`):** Start with flat module files (`*.controller.ts`, `*.service.ts`, `*.repository.ts`, `dto/`) while still keeping controllers free of direct Drizzle queries and business logic testable without HTTP coupling.
- **Full 4-layer split (`memberships`, `classes`, `materials`):** Introduce `domain/`, `application/`, `infrastructure/`, and `presentation/` folders when a module accumulates non-trivial invariants (e.g., last-manager protection, YouTube/URL validation), multi-entity orchestration, or multiple adapters.

Never create empty layer folders or pass-through wrappers that do not solve a concrete complexity.

## Data Access

PostgreSQL is the primary relational database. Drizzle is the planned ORM/query layer.

Tenant scoping must be applied consistently to tenant-owned queries and mutations.

## Authentication and Authorization

Clerk is planned for authentication. Aion remains responsible for application authorization, institution memberships, and tenant-specific roles.

The API must verify the authenticated identity and resolve the relevant institution membership before accessing protected tenant data.

## Deployment

- **Frontend (`apps/web`):** Deployed on **Vercel** with branch-based staging (`develop`) and production (`main`) environments.
- **API (`apps/api`):** Deployed as a persistent Node.js Docker container (`apps/api/Dockerfile`, `runner` target) on **Render** (`render.yaml`, portable to Railway/Fly.io) to avoid NestJS serverless cold starts and preserve stable `pg.Pool` connections against Neon's pooled PostgreSQL endpoint.
- **Database & Migrations:** **Neon PostgreSQL** with isolated staging/production branches and Drizzle SQL migrations executed via `.github/workflows/staging-deploy.yml` or `pnpm db:migrate`.

See [DEPLOYMENT.md](DEPLOYMENT.md) for the hosting evaluation, environment variable checklist, staging setup, and operational runbooks.
