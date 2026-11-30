# Milestone 4 — Courses, Classes, Assignments, Enrollments & Lessons

**Goal:** Implement the tenant-scoped academic hierarchy (`courses`, `classes`, `class_teachers`, `class_enrollments`, `lessons`) across PostgreSQL/Drizzle, pragmatic modular NestJS services, isolation tests, and role-aware web UI.

**Reference:** [Domain Model](../DOMAIN.md), [Product Definition](../PRODUCT.md), [MVP Open Defaults](../MVP.md#proposed-mvp-defaults-for-open-decisions)

> [!NOTE]
> **Confirmed:** Course = subject/curriculum blueprint (`title`, `code`, `description`); Class = concrete cohort offering of a Course (`courseId`, `name`, `term`) with assigned teachers, enrolled students, and ordered lessons. `MANAGER` manages courses/classes CRUD and teacher assignments; `TEACHER` reads courses, views assigned classes, and manages student enrollments and lessons on assigned classes.

---

### T4.1 — Add Drizzle Schema & Migration for Academic Structure

- **Status:** `[x] Done`
- **Branch:** `feature/phase-3-academic-structure` (`feature/academic-structure-schema`)
- **Depends on:** `T2.3`
- **Target Paths:**
  - `apps/api/src/shared/database/schema/courses.ts`
  - `apps/api/src/shared/database/schema/classes.ts`
  - `apps/api/src/shared/database/schema/class-teachers.ts`
  - `apps/api/src/shared/database/schema/class-enrollments.ts`
  - `apps/api/src/shared/database/schema/lessons.ts`
  - `apps/api/src/shared/database/schema/index.ts`
  - `apps/api/src/shared/database/migrations/`
- **Little Steps:**
  - [x] Define `courses` (`id`, `institution_id` FK, `title`, `code`, `description`, timestamps).
  - [x] Define `classes` (`id`, `institution_id` FK, `course_id` FK, `name`, `term`, `description`, timestamps).
  - [x] Define `class_teachers` and `class_enrollments` with `institution_id`, `class_id`, `user_id`, and unique `(class_id, user_id)` indexes.
  - [x] Define `lessons` (`id`, `institution_id` FK, `class_id` FK, `title`, `summary`, `position` integer, `is_published` boolean, timestamps).
  - [x] Generate and verify SQL migration.
- **Done When:**
  - Migration applies cleanly and `pnpm --filter api check-types` passes.

---

### T4.2 — Implement `courses` Backend Module

- **Status:** `[x] Done`
- **Branch:** `feature/phase-3-academic-structure` (`feature/courses-module`)
- **Depends on:** `T3.4`, `T4.1`
- **Target Paths:**
  - `apps/api/src/modules/courses/` (lean module: controller, service, repository, `dto/`)
- **Little Steps:**
  - [x] Implement Drizzle Course repository strictly scoped by `institutionId`.
  - [x] Implement `POST /courses`, `GET /courses`, `GET /courses/:id`, `PATCH /courses/:id`, and `DELETE /courses/:id` (`MANAGER` CRUD, `TEACHER` read).
  - [x] Add unit and tenant-isolation tests for Course CRUD.
- **Done When:**
  - Course CRUD and tenant-scoping tests pass under `pnpm --filter api test`.

---

### T4.3 — Implement `classes` Backend Module

- **Status:** `[x] Done`
- **Branch:** `feature/phase-3-academic-structure` (`feature/classes-module`)
- **Depends on:** `T4.2`
- **Target Paths:**
  - `apps/api/src/modules/classes/` (expand into `domain/`, `application/`, `infrastructure/`, `presentation/` as roster orchestration grows)
- **Little Steps:**
  - [x] Implement Drizzle Class repository verifying `courseId` belongs to the same `institutionId`.
  - [x] Implement `POST /classes`, `GET /classes`, `GET /classes/:id`, `PATCH /classes/:id`, `DELETE /classes/:id`.
  - [x] Filter `GET /classes` for `STUDENT` to enrolled classes and for `TEACHER` to assigned classes.
  - [x] Add unit tests for cross-tenant `courseId` rejection and role filtering.
- **Done When:**
  - Classes cannot link to a Course from another institution and tests pass.

---

### T4.4 — Implement Teacher Assignment & Student Enrollment Endpoints

- **Status:** `[x] Done`
- **Branch:** `feature/phase-3-academic-structure` (`feature/class-roster-endpoints`)
- **Depends on:** `T4.3`
- **Target Paths:**
  - `apps/api/src/modules/classes/` (teacher assignment & enrollment use cases and endpoints)
- **Little Steps:**
  - [x] Implement `POST /classes/:id/teachers`, `DELETE /classes/:id/teachers/:userId`, and `GET /classes/:id/teachers` (`MANAGER` only).
  - [x] Implement `POST /classes/:id/enrollments`, `DELETE /classes/:id/enrollments/:userId`, and `GET /classes/:id/enrollments` (`MANAGER` or assigned `TEACHER`).
  - [x] Verify target users hold active membership in the same institution with the appropriate role (`TEACHER` / `STUDENT`) before assigning/enrolling.
  - [x] Add unit and integration tests for same-institution validation and duplicate assignment handling.
- **Done When:**
  - Assigning/enrolling users from another institution or without the right membership fails cleanly; tests pass.

---

### T4.5 — Implement `lessons` Backend Module and Ordering

- **Status:** `[x] Done`
- **Branch:** `feature/phase-3-academic-structure` (`feature/lessons-module`)
- **Depends on:** `T4.4`
- **Target Paths:**
  - `apps/api/src/modules/lessons/` (lean module: controller, service, repository, `dto/`)
- **Little Steps:**
  - [x] Implement `GET /classes/:classId/lessons`, `POST /classes/:classId/lessons`, `PATCH /lessons/:id`, `DELETE /lessons/:id`, and `PATCH /classes/:classId/lessons/reorder`.
  - [x] Enforce write access for `MANAGER` or Teachers assigned to `classId`.
  - [x] Enforce read access for `MANAGER`, assigned Teachers, or Students enrolled in `classId` (showing published lessons to Students).
  - [x] Add cross-tenant and non-enrolled student denial tests.
- **Done When:**
  - Non-assigned teachers and non-enrolled students are denied; lesson ordering updates atomically; tests pass.

---

### T4.6 — Build Manager & Teacher Academic Structure UI

- **Status:** `[x] Done`
- **Branch:** `feature/phase-3-academic-structure` (`feature/web-academic-ui`)
- **Depends on:** `T4.5`, `T1.5`
- **Target Paths:**
  - `apps/web/features/courses/`
  - `apps/web/features/classes/`
  - `apps/web/features/lessons/`
  - `apps/web/app/(app)/[institutionSlug]/courses/`
  - `apps/web/app/(app)/[institutionSlug]/classes/`
- **Little Steps:**
  - [x] Build Courses list/create/edit views in `apps/web/features/courses/`.
  - [x] Build Classes list/detail views with Teacher assignment and Student enrollment roster controls in `apps/web/features/classes/`.
  - [x] Build Teacher lesson organizer (create, edit, reorder, publish toggle, delete with confirmation) in `apps/web/features/lessons/`.
  - [x] Ensure loading, empty, success, and inline validation states follow `DESIGN.md`.
- **Done When:**
  - Managers and Teachers can complete course/class/roster/lesson workflows in the web UI; `pnpm --filter web check-types` and `build` pass.

---

### T4.7 — Build Role-Aware Student Dashboard & Class/Lesson Navigation

- **Status:** `[x] Done`
- **Branch:** `feature/phase-3-academic-structure` (`feature/web-role-aware-dashboard`)
- **Depends on:** `T4.6`
- **Target Paths:**
  - `apps/web/features/dashboard/`
  - `apps/web/app/(app)/[institutionSlug]/dashboard/page.tsx`
  - `apps/web/app/(app)/[institutionSlug]/classes/[classId]/lessons/page.tsx`
- **Little Steps:**
  - [x] Build the role-aware dashboard adapting widgets and navigation links for `MANAGER`, `TEACHER`, and `STUDENT`.
  - [x] Build the Student enrolled-classes list and ordered class lesson navigation sidebar/list.
  - [x] Add React Testing Library tests verifying role-specific navigation and empty states.
- **Done When:**
  - `pnpm --filter web test`, `lint`, `check-types`, and `build` pass.
