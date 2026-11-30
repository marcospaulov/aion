# Multi-Tenancy and Authorization

## Tenant Model

Aion is a multi-tenant SaaS application.

Each Institution represents one tenant. Multiple institutions use the same platform, while their academic data remains logically isolated.

The previous Branch layer is removed. There is no Branch entity in the current domain direction.

## Tenant Ownership

Tenant-owned records should carry an institution identifier directly or be reachable through a validated ownership relationship.

Examples include:

- Courses and classes
- Lessons and materials
- Enrollments and teacher assignments
- Grades and attendance

## Authorization Principles

1. Authentication identifies the user.
2. Aion resolves the user's institution membership.
3. The requested action is checked against the membership role and resource ownership.
4. Data access is scoped to the authorized institution.

A client-supplied institution ID must never be trusted by itself as proof of access.

## Institution Manager

The manager has elevated permissions within one institution, including user management, teacher assignment, and institution-level academic oversight.

The manager must not access another institution's records unless they separately hold an authorized membership there.

## Teacher

Teachers can manage teaching resources and assigned classes according to their permissions.

Teacher access should be based on explicit institution membership and class/course assignments where applicable.

## Student

Students can access the learning materials and academic resources assigned to them, and have read-only access to their own grades (for published assessments) and their own attendance records within enrolled classes. Students cannot read other students' grades or attendance records.

## Platform Administrator

A platform administrator has platform-level responsibilities, such as managing tenant institutions. This role is separate from institution-level roles and requires explicit authorization.

## Security Requirements

- Enforce authorization on the server.
- Scope database queries to the tenant.
- Validate resource ownership on reads and writes.
- Prevent insecure direct object reference vulnerabilities.
- Avoid exposing cross-tenant data through errors, logs, or API responses.
- Add tests for cross-tenant access attempts.
- Consider database-level row security only after evaluating operational complexity and the chosen data access pattern.
