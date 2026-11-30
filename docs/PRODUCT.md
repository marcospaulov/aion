# Product Definition

## Overview

Aion is a multi-tenant educational platform for institutions that need a digital environment to organize courses, classes, lessons, and learning materials.

It aims to reduce administrative friction and give teachers a flexible way to structure educational content.

## Problem

Educational activities and learning resources can become fragmented across manual processes and disconnected tools. This makes it harder for institutions to coordinate academic work and for students to find lesson materials.

## Product Goals

- Provide a central place for an institution's academic activities.
- Help managers oversee institution-level information and users.
- Allow teachers to create and organize courses, lessons, and materials.
- Give students a clear way to access learning content.
- Keep each institution's data isolated from other institutions.

## User Roles

### Institution Manager

A manager, such as a director, oversees their institution's environment. Expected capabilities include:

- Manage institution information
- Register and manage institution users
- Assign roles
- Create or manage courses and classes
- Assign teachers to classes
- View institution-level course statistics

The manager's authority is limited to their own institution.

### Teacher

Teachers are responsible for their teaching activities. Expected capabilities include:

- Create and organize courses or teaching structures
- Create classes and lessons within their permissions
- Author and manage learning materials
- Embed supported external learning resources
- Record grades and attendance, subject to confirmed rules

### Student

Students access the learning environment and educational materials assigned to them.

**TBD:** Whether students can view their own grades, attendance, announcements, or submit assignments in the initial release.

### Platform Administrator

A platform-level administrator manages the Aion SaaS platform and institutions globally. This role is distinct from an institution manager and must not be available through ordinary institution-level permissions.

## Initial Scope

- Institution tenant
- Institution membership and roles
- Course and class organization
- Lessons and materials
- Markdown content
- YouTube video materials
- Grades and attendance foundations

## Out of Scope for Initial Definition

The following are not confirmed for the first release:

- Payments and subscription billing
- Live video classes
- Messaging or chat
- Assignment submission and grading workflows
- Advanced analytics
- Public course marketplace

## Success Criteria

Initial success should be evaluated by whether a manager can configure an institution, a teacher can organize learning content, and a student can access the appropriate materials without crossing tenant boundaries.

Quantitative metrics are **TBD**.
