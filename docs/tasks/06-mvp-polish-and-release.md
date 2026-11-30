# Milestone 6 — Quality, Accessibility & MVP Release

**Goal:** Audit UI accessibility and responsiveness against `DESIGN.md`, verify the full Manager -> Teacher -> Student journey end-to-end, finalize API hosting, configure staging, and prepare `release/0.1.0`.

**Reference:** [Design Guidelines](../../DESIGN.md), [Architecture](../ARCHITECTURE.md), [MVP Definition](../MVP.md)

> [!IMPORTANT]
> Confirm the **API hosting strategy** decision in [MVP.md](../MVP.md#proposed-mvp-defaults-for-open-decisions) before implementing `T6.3` and `T6.4`.

---

### T6.1 — Run Accessibility & Responsive UI Audit (`DESIGN.md`)

- **Status:** `[x] Done`
- **Branch:** `feature/phase-6-quality-and-deployment`
- **Depends on:** `T5.5`
- **Target Paths:**
  - `apps/web/features/`
  - `apps/web/shared/components/`
  - `packages/ui/src/`
- **Little Steps:**
  - [x] Audit keyboard navigation (`Tab`, `Shift+Tab`, `Escape`) and visible focus outlines across navigation, forms, and dialogs.
  - [x] Verify every interactive button/icon/iframe has an accessible name and form errors are bound near inputs (`aria-describedby` / inline labels).
  - [x] Verify role and status badges convey meaning via text/icons, never color alone.
  - [x] Check mobile (`375px`) and desktop (`1280px+`) layouts for overflow or clipped tables/embeds.
- **Done When:**
  - All identified accessibility and responsive issues are resolved and `pnpm test`, `lint`, and `build` pass.

---

### T6.2 — Implement End-to-End MVP Journey Smoke Suite

- **Status:** `[x] Done`
- **Branch:** `feature/phase-6-quality-and-deployment`
- **Depends on:** `T5.6`
- **Target Paths:**
  - `apps/api/test/mvp-journey.e2e-spec.ts`
- **Little Steps:**
  - [x] Automate the full MVP flow: Manager sets up institution & roles -> creates Course & Class -> assigns Teacher & enrolls Student.
  - [x] Teacher creates ordered Lessons and attaches Markdown, YouTube, and external link Materials.
  - [x] Student lists enrolled classes, reads ordered lessons, and fetches materials.
  - [x] Assert cross-tenant actor and non-enrolled student receive `403`/`404` at every boundary.
- **Done When:**
  - `pnpm --filter api test:e2e` executes the full MVP journey test and passes cleanly.

---

### T6.3 — Evaluate & Document API Hosting Strategy

- **Status:** `[x] Done`
- **Branch:** `feature/phase-6-quality-and-deployment`
- **Depends on:** `T6.2`
- **Target Paths:**
  - `docs/ARCHITECTURE.md`
  - `docs/DEPLOYMENT.md`
- **Little Steps:**
  - [x] Evaluate NestJS runtime, cold-start, and Neon connection pooling behavior on Vercel Serverless vs a persistent Node container host (e.g., Render/Railway/Fly).
  - [x] Document the selected API hosting target, rationale, and production environment variable checklist in `docs/DEPLOYMENT.md` and update `docs/ARCHITECTURE.md`.
- **Done When:**
  - Hosting **TBD** in `ARCHITECTURE.md` and `ROADMAP.md` is resolved and documented cleanly.

---

### T6.4 — Configure Staging Deployment & Automated Migrations

- **Status:** `[x] Done` (configuration & workflow ready; live cloud provisioning awaits external Neon/Clerk/Render/Vercel secrets)
- **Branch:** `feature/phase-6-quality-and-deployment`
- **Depends on:** `T6.3`
- **Target Paths:**
  - `docs/DEPLOYMENT.md`
  - `render.yaml`
  - `.github/workflows/staging-deploy.yml`
- **Little Steps:**
  - [x] Document Neon staging database branch and Clerk staging application key provisioning in `docs/DEPLOYMENT.md`.
  - [x] Configure `apps/web` (Vercel) and `apps/api` (`render.yaml` Docker blueprint + `PORT` fallback) staging deployment and `.github/workflows/staging-deploy.yml`.
  - [x] Automate Drizzle migrations (`db:migrate`) and `/health` + `/health/ready` smoke verification in `.github/workflows/staging-deploy.yml`.
- **Done When:**
  - Staging deployment config, automated migration workflow, and reproducible runbook in `docs/DEPLOYMENT.md` are committed and verified.

---

### T6.5 — Sync Documentation & Prepare `release/0.1.0` Checklist

- **Status:** `[x] Done`
- **Branch:** `feature/phase-6-quality-and-deployment`
- **Depends on:** `T6.1`, `T6.2`, `T6.4`
- **Target Paths:**
  - `docs/ROADMAP.md`
  - `docs/MVP.md`
  - `README.md`
- **Little Steps:**
  - [x] Check off completed Phases 1–6 items in `docs/ROADMAP.md` and `docs/MVP.md` Definition of Done.
  - [x] Update `README.md` Project Status and setup instructions to match the completed MVP.
  - [x] Run full verification (`pnpm lint && pnpm check-types && pnpm test && pnpm test:e2e && pnpm build`) and summarize readiness for a Git Flow `release/0.1.0` branch.
- **Done When:**
  - All documentation accurately reflects the built MVP and full repository checks pass cleanly.
