# Agent Guidelines

This file provides shared instructions for AI agents and contributors working on Aion.

## Before Making Changes

1. Read `README.md` and the relevant documents under `docs/`, including `docs/MVP.md` and `docs/tasks/README.md`.
2. Inspect the existing codebase before proposing or applying changes.
3. Follow established conventions unless the task explicitly requires changing them.
4. Identify unresolved decisions before making assumptions that affect architecture or domain behavior.

## General Engineering Rules

- Prefer simple, maintainable solutions over unnecessary abstraction.
- Keep domain logic independent from framework-specific details where practical.
- Do not introduce a new dependency without explaining its purpose and evaluating existing alternatives.
- Keep tenant boundaries enforced in backend application logic and data access.
- Validate all externally supplied data at system boundaries.
- Never expose secrets, credentials, or private environment values.
- Avoid unrelated refactors when implementing a focused feature.
- Update documentation when a change affects domain rules, architecture, configuration, or developer workflows.

## Monorepo Conventions

- Use PNPM for package management.
- Use Turborepo to orchestrate workspace tasks.
- Prefer shared workspace packages for genuinely reusable code.
- Keep application-specific logic inside the relevant application.
- Use the repository's existing scripts rather than inventing parallel commands.

## Testing

- Add or update tests for behavior changes.
- Use Vitest for unit and integration tests where configured.
- Use React Testing Library for user-facing component behavior.
- Do not claim tests passed unless they were actually executed.
- Note: The starter template currently ships with Jest (`@repo/jest-config`) in `apps/api`; migration to Vitest and React Testing Library is planned in `docs/TECH_STACK.md` and tracked in [docs/tasks/01-foundation-and-paths.md](docs/tasks/01-foundation-and-paths.md) (`T1.6`).

## API and Domain

- Keep API contracts explicit and validated.
- Apply authorization on the server; frontend visibility is not an authorization boundary.
- Ensure queries and mutations are scoped to the authenticated user's institution and permissions.
- Avoid leaking whether another tenant's private records exist.

## Git Workflow

- Use descriptive branch names and focused commits.
- Follow the project's established Git Flow or branch conventions once configured.
  - Note: Git Flow (`.gitflow` with `main`, `develop`, `feature/*`, `bugfix/*`, `release/*`, and `hotfix/*`) and Conventional Commits (`commitlint.config.mjs` + `lefthook.yml`) are already configured in this repository.
- Do not merge, push, create a pull request, or alter remote state unless the user requests it.
- Review the final diff and summarize meaningful changes.

## Design and UI

Follow `DESIGN.md` for visual and interaction guidance. Reuse established design tokens and components instead of creating inconsistent variants.
