# Domain Model

This document describes the currently understood domain. Entity details and cardinalities should be validated during implementation.

## Core Concepts

### Institution

The tenant boundary of the platform. An institution owns its academic data and memberships.

### Institution Membership

Connects a user to an institution and defines their role within that institution.

A membership-based model is recommended so a user can potentially belong to more than one institution with different roles.

### User

A person who authenticates with Aion. Authentication identity is managed through Clerk; application-specific membership and permissions are stored in Aion's database.

### Course

A subject or organized learning program within an institution.

### Class

A group of students taking a course or learning program, with one or more assigned teachers.

The exact distinction between a course and a class should be confirmed during domain modeling.

### Lesson

A unit of teaching content within a course or class. Teachers should be able to organize lessons according to their teaching needs.

### Material

A learning resource attached to a lesson. Initial material types may include:

- Markdown content
- YouTube video
- External link

Markdown can be stored as text in PostgreSQL. Structured content metadata may use JSONB if required.

### Grade

A student's academic result associated with an assessment or grading context.

**TBD:** Assessment entity, grading scales, weighting, and grade visibility.

### Attendance

A record of a student's attendance for a class session or lesson.

**TBD:** Attendance statuses, session model, and editing rules.

## Conceptual Relationships

```text
Institution
├── Memberships ── User
├── Courses
│   └── Classes
│       ├── Teachers (through class assignments)
│       ├── Students (through enrollment)
│       └── Lessons
│           └── Materials
├── Grades
└── Attendance
```

This is a conceptual map, not a finalized database schema.

## Removed Concept

The previous hierarchy included branches or campuses under an institution. The current direction removes the Branch entity.

An institution is the tenant and primary ownership boundary.

## Modeling Guidelines

- Every tenant-owned record must have a clear institution ownership path.
- Use explicit membership, enrollment, and assignment relationships where appropriate.
- Avoid storing role information only in the authentication provider.
- Prefer relational modeling for core academic entities.
- Use JSONB only for genuinely flexible or variable structured data.
