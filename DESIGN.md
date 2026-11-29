# Aion Design Guidelines

This document defines the initial design direction for Aion. It is a foundation, not a finalized design system. Exact tokens and component APIs should be established during implementation.

## Product Experience

Aion should feel:

- Clear and approachable for students
- Efficient and professional for teachers
- Structured and trustworthy for institution managers
- Consistent across administrative and learning experiences

## UX Principles

1. **Clarity over decoration:** Make academic information easy to scan.
2. **Role-aware experiences:** Present relevant actions for each role.
3. **Consistent navigation:** Keep the information architecture predictable.
4. **Accessible by default:** Support keyboard navigation, visible focus, readable contrast, and semantic markup.
5. **Responsive layouts:** Support desktop and smaller screens, especially student-facing content.
6. **Useful feedback:** Provide clear loading, empty, success, and error states.

## Visual Direction

- Use a clean, modern, restrained interface.
- Establish a clear typographic hierarchy.
- Use spacing consistently rather than relying on borders everywhere.
- Use color to communicate meaning, not as the only way to convey status.
- Keep dashboards information-dense but not visually crowded.

## Component Guidelines

Prefer shared components for recurring patterns such as:

- Buttons and form controls
- Navigation and page headers
- Cards and data tables
- Dialogs and confirmation flows
- Empty states and notifications
- Badges for roles and statuses

Use shadcn/ui components where appropriate, adapting them through shared design tokens.

## Design Tokens

The following categories should be defined in the codebase and documented when finalized:

- Color: brand, surface, text, border, semantic status
- Typography: font family, scale, weight, line height
- Spacing: consistent spacing scale
- Radius: component corner styles
- Elevation: shadows and layering
- Breakpoints: responsive layout thresholds

**TBD:** Final brand palette, typography, and token values (initial favicon and logo assets are mapped under Brand Assets below).

## Brand Assets

Source brand assets live in `docs/design/brands/` and are mapped to the frontend (`apps/web`) as follows:

- `docs/design/brands/favicon.ico` -> `apps/web/app/favicon.ico` (App Router default favicon)
- `docs/design/brands/apple-touch-icon.png` -> `apps/web/app/apple-icon.png` (App Router Apple touch icon)
- `docs/design/brands/favicon-16x16.png` & `favicon-32x32.png` -> `apps/web/public/brand/` (referenced in `apps/web/app/layout.tsx`)
- `docs/design/brands/android-chrome-192x192.png` & `android-chrome-512x512.png` -> `apps/web/public/brand/` (referenced in `apps/web/app/manifest.ts`)
- `docs/design/brands/android-chrome-512x512.png` -> `apps/web/public/brand/logo.png` (canonical UI logo rendered by `apps/web/shared/components/brand-logo.tsx`)

## Interaction and Accessibility

- Every interactive element must have an accessible name.
- Forms must show validation messages near the relevant fields.
- Destructive actions require clear context and confirmation when appropriate.
- Preserve focus behavior when opening and closing dialogs.
- Do not rely on color alone to communicate grades, attendance, or status.
