# Deployment and Operations Guide

This document defines Aion's validated hosting architecture, staging and production deployment procedures, environment variable checklists, database migration workflow, and operational runbooks.

## 1. API Hosting Strategy Evaluation & Decision

Aion runs a Next.js frontend (`apps/web`), a NestJS REST API (`apps/api`) backed by Drizzle ORM + `pg.Pool`, Neon managed PostgreSQL, and Clerk authentication.

### Options Evaluated for `apps/api`

| Criteria                                      | Vercel Serverless Functions                                                                                                                                                      | Persistent Node.js Container Host (Render / Railway / Fly.io)                                                                                                   |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **NestJS Bootstrap & Cold Starts**            | Every cold start re-initializes the full NestJS DI container, validation pipes, and Clerk SDK, adding noticeable tail latency and requiring a custom serverless handler adapter. | Single long-lived NestJS process (`node apps/api/dist/main.js`) with zero per-request DI bootstrap overhead.                                                    |
| **PostgreSQL Connection Pooling (`pg.Pool`)** | Short-lived serverless isolates open/close TCP pools unpredictably; requires HTTP driver changes or strict external pooler tuning to avoid connection exhaustion.                | Persistent `pg.Pool` pairs cleanly with Neon's pooled connection string (`-pooler` hostname) while keeping direct connections available for Drizzle migrations. |
| **Container & Local Parity**                  | Diverges from `apps/api/Dockerfile` and local Docker Compose workflow.                                                                                                           | Deploys the exact multi-stage `apps/api/Dockerfile` (`runner` stage) validated locally.                                                                         |
| **Health Probes & Operational Simplicity**    | No built-in container readiness probe lifecycle.                                                                                                                                 | Native readiness checks against `GET /health/ready` (verifies PostgreSQL connectivity) before routing traffic.                                                  |

### Final Decision

- **Frontend (`apps/web`):** Deploy to **Vercel** (Next.js App Router native hosting, preview deployments per PR, and staging deployment from `develop`).
- **API (`apps/api`):** Deploy as a **persistent Docker container** using `apps/api/Dockerfile` (target `runner`) on a managed container platform — **Render** is the default blueprint target (`render.yaml`), with portable container support for Railway or Fly.io.
- **Database:** **Neon PostgreSQL** with isolated database branches (`staging` branch for `develop`, `main` branch for production).
- **Authentication:** **Clerk** with separate Development/Staging and Production instances.

---

## 2. Environment Variable Checklist

Never commit real credentials. Configure secrets in Vercel, Render (or your container host), and GitHub Actions `staging` environment secrets.

### API (`apps/api`)

| Variable             | Required | Example / Notes                                                                                 |
| -------------------- | -------- | ----------------------------------------------------------------------------------------------- |
| `NODE_ENV`           | Yes      | `production` (used for both staging and production builds)                                      |
| `PORT` or `API_PORT` | Optional | Platform-injected `PORT` is honored automatically when `API_PORT` is unset (defaults to `3000`) |
| `WEB_ORIGIN`         | Yes      | Exact frontend origin for CORS, e.g. `https://aion-staging.vercel.app` (no trailing slash)      |
| `DATABASE_URL`       | Yes      | Neon pooled connection string (`postgresql://...pooler.neon.tech/neondb?sslmode=require`)       |
| `CLERK_SECRET_KEY`   | Yes      | Clerk backend secret key (`sk_test_...` for staging, `sk_live_...` for production)              |

### Web (`apps/web`)

| Variable                                          | Required | Example / Notes                                                                 |
| ------------------------------------------------- | -------- | ------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`                             | Yes      | Deployed API base URL, e.g. `https://aion-api-staging.onrender.com`             |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`               | Yes      | Clerk publishable key (`pk_test_...` for staging, `pk_live_...` for production) |
| `CLERK_SECRET_KEY`                                | Yes      | Clerk server secret key matching the publishable key                            |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`                   | Yes      | `/sign-in`                                                                      |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL`                   | Yes      | `/sign-up`                                                                      |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` | Yes      | `/institutions`                                                                 |
| `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | Yes      | `/institutions`                                                                 |

### GitHub Actions (`staging` environment)

Configure the following in **Repository Settings -> Environments -> `staging`** to enable `.github/workflows/staging-deploy.yml`:

- **Secrets:**
  - `STAGING_DATABASE_URL`: Direct (non-pooled) Neon staging branch connection string for `pnpm db:migrate`
  - `RENDER_STAGING_DEPLOY_HOOK_URL` (optional): Render deploy hook URL to trigger an API redeploy
  - `VERCEL_STAGING_DEPLOY_HOOK_URL` (optional): Vercel deploy hook URL to trigger a Web redeploy
- **Variables:**
  - `STAGING_API_URL`: Public staging API base URL (e.g., `https://aion-api-staging.onrender.com`) for post-deploy health verification

---

## 3. Staging Deployment Procedure

### Step 1 — Provision Neon Staging Branch

1. Create a Neon project and a dedicated `staging` branch from `main`.
2. Copy both:
   - The **pooled** connection string (`-pooler`) for `apps/api` runtime `DATABASE_URL`.
   - The **direct** connection string for running Drizzle SQL migrations (`STAGING_DATABASE_URL`).

### Step 2 — Provision Clerk Staging Application

1. Create a Clerk application (Development/Staging instance).
2. Configure allowed redirect URLs for the staging Vercel domain (`/sign-in`, `/sign-up`, `/institutions`).
3. Copy `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`.

### Step 3 — Deploy `apps/api` (Render Blueprint)

1. Connect the repository in Render using [`render.yaml`](../render.yaml).
2. Set `WEB_ORIGIN`, `DATABASE_URL` (Neon pooled), and `CLERK_SECRET_KEY` in the Render dashboard.
3. Render builds `apps/api/Dockerfile` (`runner` stage), binds `0.0.0.0:$PORT`, and polls `GET /health/ready` before marking the deploy healthy.

### Step 4 — Deploy `apps/web` (Vercel)

1. Import the monorepo in Vercel and set **Root Directory** to `apps/web`.
2. Ensure **Install Command** runs from the monorepo root (`pnpm install --frozen-lockfile`) and **Build Command** builds workspace packages (`pnpm --filter web build` or Turborepo default).
3. Configure the `apps/web` environment variables listed above pointing `NEXT_PUBLIC_API_URL` at the Render staging URL.
4. Set the staging branch to `develop` (and production branch to `main`).

### Step 5 — Run Migrations & Verify Staging

Run `.github/workflows/staging-deploy.yml` via **Actions -> Staging Deploy & Migrations -> Run workflow**, or run locally against staging:

```bash
DATABASE_URL="<neon-staging-direct-url>" pnpm db:migrate
```

Optional: seed demo institutions, courses, classes, lessons, materials, and academic records in a clean staging database:

```bash
DATABASE_URL="<neon-staging-direct-url>" pnpm db:seed
```

---

## 4. Verification & Post-Deploy Smoke Checklist

1. **Liveness check:**
   ```bash
   curl -fsS "$STAGING_API_URL/health"
   # Expected: {"status":"ok","service":"aion-api"}
   ```
2. **Readiness & database check:**
   ```bash
   curl -fsS "$STAGING_API_URL/health/ready"
   # Expected: {"status":"ok","service":"aion-api","database":"up"}
   ```
3. **End-to-end UI smoke test:**
   - Sign in as a **Manager** -> create/open institution -> add Teacher & Student -> create Course & Class -> assign Teacher & enroll Student.
   - Sign in as the **Teacher** -> create ordered Lessons -> attach Markdown, YouTube, and external link Materials -> record an Assessment grade and Attendance session.
   - Sign in as the **Student** -> open enrolled Class -> navigate ordered Lessons -> view sanitized Markdown, YouTube embed, external link, personal grades, and personal attendance.
   - Verify a user from a different institution cannot access the class or records (`403`/`404`).

---

## 5. Operational Procedures

### Pre-Release Quality Gate

Before cutting a Git Flow release branch (`git flow release start 0.1.0`), verify all checks pass cleanly:

```bash
pnpm lint
pnpm check-types
pnpm test
pnpm test:e2e
pnpm build
pnpm exec prettier --check .
```

### Database Migration & Rollback Policy

- All schema changes are committed as versioned SQL migrations under `apps/api/src/shared/database/migrations/` (generated via `pnpm db:generate`).
- Always apply migrations **before** deploying application code that depends on new columns/tables.
- Prefer **expand-and-contract** migrations (additive columns/tables first, destructive drops in a subsequent release) so application rollbacks remain compatible with the active database schema.
- Before applying a risky migration to production, create a point-in-time Neon branch snapshot for rapid restore if needed.

### Troubleshooting

- **`GET /health/ready` returns `503`:** Check `DATABASE_URL` SSL mode (`?sslmode=require`), Neon branch compute status, and Render service logs.
- **CORS errors from `apps/web`:** Verify `WEB_ORIGIN` on `apps/api` matches the exact scheme and host of `apps/web` with no trailing slash.
- **`401 Unauthorized` on API calls:** Confirm `CLERK_SECRET_KEY` on `apps/api` belongs to the exact same Clerk instance as `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` on `apps/web`.
