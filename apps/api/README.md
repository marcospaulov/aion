# Aion API (NestJS)

## Getting Started

From the monorepo root, install dependencies with `pnpm install`, then run:

```bash
pnpm turbo run dev --filter=api...
```

Turborepo builds shared packages before starting the development servers and watches the shared `@repo/api` package for changes.

By default, the API runs at [localhost:3000](http://localhost:3000) and exposes `GET /health` and `GET /health/ready` via [health.controller.ts](./src/shared/http/health.controller.ts). You can use an API client like [Insomnia](https://insomnia.rest/) or [Postman](https://www.postman.com/) to test it.

## Database Commands

Run Drizzle ORM commands from the monorepo root (or inside `apps/api`):

```bash
pnpm --filter api db:generate   # Generate SQL migrations from schema
pnpm --filter api db:migrate    # Apply migrations to DATABASE_URL
pnpm --filter api db:seed       # Run idempotent dev/test seed script
pnpm --filter api db:studio     # Open Drizzle Studio
```

To build or test only the API, run these commands from the monorepo root. Turborepo builds the required shared packages first:

```bash
pnpm turbo run build --filter=api
pnpm turbo run test test:e2e --filter=api
```

## Learn More

- [Official Documentation](https://docs.nestjs.com) - A progressive Node.js framework for building efficient, reliable and scalable server-side applications.
- [Official NestJS Courses](https://courses.nestjs.com) - Learn everything you need to master NestJS and tackle modern backend applications at any scale.
- [GitHub Repo](https://github.com/nestjs/nest)
