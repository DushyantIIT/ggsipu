# GGSIPU ERP Institutional Architecture

## Scope decision

The first release covers GGSIPU's own university schools, centres, departments, faculty and students. Affiliated colleges are a later rollout. The data model is institution-aware from the beginning so the later rollout does not require a second database or a redesign.

## Existing platform baseline

The repository already contains a Next.js 15 / React 19 / TypeScript application, Supabase SSR authentication, protected portal routes, student-facing academic views, faculty/admin workspaces, private study-material storage and RLS-backed public tables. The existing account model is based on `public.users`, with `supabase_uid`, `department`, role, approval and academic fields. Preserve and extend this implementation; do not replace it with a parallel auth or profile system.

The current repository README and Supabase documentation state that there are 13 public tables and existing RLS policies. The live Supabase MCP inspection attempted during this planning pass failed with a database password-authentication error. Therefore no live schema changes or database writes have been made. Reconnect/repair Supabase MCP access and inspect the live schema before preparing migrations.

## Institutional model

Use a single institution registry:

- University: GGSIPU (the initial active institution).
- Future affiliated college: a separate institution record, introduced during Stage 2.
- Schools/centres: units belonging to the university institution.
- Departments: units belonging to a school/centre (or directly to the university where appropriate).
- Programs and academic structures: scoped to the institution and owning academic unit.

Do not create a second database per school or college. Every institution-owned academic or administrative record should have an institution scope, directly or through a validated parent relationship.

## Target access hierarchy

1. University superadmin: university-wide administration.
2. Department administrator: only the assigned department(s).
3. Faculty: own profile and assigned courses, timetable, classes and students.
4. Student: own profile and permitted academic records.
5. Future college administrator: only their affiliated-college institution and its units.
6. Future college faculty/student: scope restricted to their college.

Authorization must be enforced server-side and in PostgreSQL RLS. UI hiding is not authorization. Do not trust user-editable Supabase `user_metadata` for role or institution access. Use the existing approved profile linkage and protected role source; add explicit institution/department assignments with constraints and RLS.

## Proposed schema evolution (design only; not yet applied)

First inspect existing columns and foreign keys to avoid duplicate concepts. Likely additions or normalized structures:

- `institutions`: institution identity, type, code, status; GGSIPU university row first.
- `institution_memberships`: profile-to-institution membership and status.
- `schools`: institution_id, code, name, status.
- `departments`: institution_id, school_id nullable where needed, code, name, status.
- `user_role_assignments`: profile_id, role, institution_id, department_id nullable, active period/status.
- Add institution_id to existing academic tables where it cannot be derived safely through parent relationships.

Before adding any of these, map current `users.department`, timetable, assignment, announcement, study-material, and attendance relationships. Migrate current department strings into stable department records with a reversible mapping. Keep the existing role enum and profile model compatible until all consumers have been migrated.

## Module rollout

### Release 1: institutional foundation
- institution, school/centre and department registry
- account provisioning and role assignment
- academic session, programme, batch, semester and section configuration
- admin audit trail and scoped reporting

### Release 2: core academic operations
- faculty/course allocation
- timetable
- attendance session and review workflows
- study materials and assignments
- internal assessment and examination records

### Release 3: student services
- student dashboard and academic history
- applications and document requests
- fee statements/payment integration (only after approved provider and reconciliation design)
- grievances and notifications

### Release 4: university-wide operations
- admissions, examination office, finance, HR, library, hostel, research, placements and alumni
- each module gets a named data owner, workflow states, audit events and access matrix before implementation

### Stage 2: affiliated colleges
- onboard college institution records
- configure college administrators and scoped memberships
- enable college-specific academic structures and reporting
- introduce university-level aggregate reporting with explicit permissions
- do not expose university-department records to college users by default

## Non-functional requirements

- RLS on every exposed table; least-privilege grants.
- Explicit tenant/institution predicates for every institution-scoped query and mutation.
- Audit sensitive actions: role changes, approvals, marks, attendance corrections, fee changes and exports.
- Use server-side validation and transactional RPCs for multi-record workflows.
- Keep secrets and service-role credentials server-only.
- Index institution_id and common scope/filter foreign keys.
- Add automated tests for cross-department and cross-institution isolation.
- Use synthetic data in development; no real student data until university approval and an end-to-end pilot.
- Performance/load tests should use agreed peak concurrency and realistic query patterns, not just a nominal user count.

## Immediate next engineering sequence

1. Restore Supabase MCP/database connectivity and confirm the project ref.
2. Export/read the live public schema, constraints, RLS policies and existing migrations.
3. Produce a current-to-target schema mapping and access-control matrix.
4. Draft a reversible migration for institution/school/department identifiers.
5. Implement on a feature branch, run database security advisors and isolation tests.
6. Merge/deploy only after migration and application verification.

## Explicit non-actions in this planning commit

This document does not change the live Supabase database, create accounts, modify authentication, deploy Vercel, or change the production branch.
