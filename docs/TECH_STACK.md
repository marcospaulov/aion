# Technology Stack

## Planned Stack

| Area                     | Technology                                          | Purpose                                                                                 | Status                                                           |
| ------------------------ | --------------------------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Package manager          | PNPM (`12.21.0`)                                    | Workspace and dependency management                                                     | Installed                                                        |
| Monorepo orchestration   | Turborepo (`2.11.13`)                               | Task pipelines and caching                                                              | Installed                                                        |
| Language / Type checking | TypeScript (`7.0.2`)                                | Static type safety across workspaces                                                    | Installed                                                        |
| Linting & Formatting     | ESLint (`10.15.0`), Prettier (`3.10.1`)             | Code quality and consistent formatting                                                  | Installed                                                        |
| Git workflow & hooks     | Git Flow, Lefthook (`2.2.4`), Commitlint (`21.3.0`) | Branching model and conventional commits                                                | Installed                                                        |
| Frontend                 | Next.js (`16.4.6`), React (`19.3.1`)                | Web application                                                                         | Installed                                                        |
| UI styling               | Tailwind CSS                                        | Utility-first styling                                                                   | Planned (`T1.4`)                                                 |
| UI components            | shadcn/ui                                           | Accessible component foundation                                                         | Planned (`T1.4`)                                                 |
| Backend                  | NestJS (`12.5.1`)                                   | API application                                                                         | Installed                                                        |
| Architecture             | Pragmatic Modular Clean Architecture                | Separation of business rules and infrastructure; expand full layers only when justified | Planned (`T1.3`)                                                 |
| Database                 | PostgreSQL                                          | Relational application data                                                             | Planned (`T2.1`)                                                 |
| Database hosting         | Neon                                                | Managed PostgreSQL                                                                      | Planned (`T2.1`)                                                 |
| ORM                      | Drizzle                                             | Typed database access                                                                   | Planned (`T2.1`)                                                 |
| Authentication           | Clerk                                               | Identity and authentication                                                             | Planned (`T3.1`–`T3.2`)                                          |
| Validation               | `class-validator`                                   | NestJS DTO validation                                                                   | Planned (`T1.3`)                                                 |
| Testing                  | Vitest                                              | Unit and integration tests                                                              | Planned (`T1.6`; `apps/api` currently has starter Jest `30.5.2`) |
| UI testing               | React Testing Library                               | Component behavior tests                                                                | Planned (`T1.6`)                                                 |
| Frontend hosting         | Vercel                                              | Web deployment                                                                          | Planned (`T6.4`)                                                 |

## Selection Principles

- Prefer tools with a useful free or low-cost tier for a portfolio project.
- Keep the initial infrastructure simple.
- Avoid adding a separate database solely to store Markdown.
- Use PostgreSQL `TEXT` for Markdown content and JSONB only when flexible structured data is needed.
- Re-evaluate deployment choices against actual runtime requirements before production.

## Version Policy

Use stable versions compatible with the local development environment at initialization time. Do not record a version in documentation until it has been verified and selected for the repository.

## Environment Variables

Document required environment variables in an `.env.example` file without real credentials.

Secrets must be stored in local environment configuration or deployment secret management and must never be committed.
