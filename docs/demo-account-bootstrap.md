# One-time GGSIPU demo account bootstrap

This endpoint provisions four demo identities through Supabase Auth Admin and creates/updates their matching `public.users` profiles. It is disabled unless a private bootstrap secret, service-role key, demo department, and all four passwords are configured as server-only environment variables.

## Accounts

| Role | Login identifier | Auth email |
|---|---|---|
| Superadmin | `superadmin` | `superadmin@ggsipu.example.com` |
| Department Admin | `deptadmin` | `deptadmin@ggsipu.example.com` |
| Faculty | `faculty.demo` | `faculty.demo@ggsipu.example.com` |
| Student | `04121661723` | `student.demo@ggsipu.example.com` |

The `.example.com` addresses are reserved placeholders and cannot receive mail. These accounts are for controlled testing only.

## Required Vercel environment variables

Set these as **server-only** variables (never prefix them with `NEXT_PUBLIC_`):

- `SUPABASE_SERVICE_ROLE_KEY`: GGSIPU project's service-role key.
- `GGSIPU_DEMO_BOOTSTRAP_SECRET`: a long random one-time secret.
- `GGSIPU_DEMO_DEPARTMENT`: the exact department name to assign to Department Admin, Faculty, and Student.
- `GGSIPU_DEMO_SUPERADMIN_PASSWORD`
- `GGSIPU_DEMO_DEPTADMIN_PASSWORD`
- `GGSIPU_DEMO_FACULTY_PASSWORD`
- `GGSIPU_DEMO_STUDENT_PASSWORD`

Use the passwords shown in the approved conversation, or rotate them before setting the variables. Do not commit passwords, service-role keys, or the bootstrap secret.

## Run once

Send a POST request to `/api/bootstrap-demo-accounts` with header `x-ggsipu-bootstrap-secret: <one-time-secret>`. The response reports usernames only, never passwords. After successful provisioning, immediately remove `GGSIPU_DEMO_BOOTSTRAP_SECRET` from Vercel and redeploy so this route is disabled. Then rotate or remove the demo credentials when testing is complete.

All four profiles are activated for testing. Superadmin receives university-wide flag; the other three receive the configured demo department. Review and remove these accounts before production use.
