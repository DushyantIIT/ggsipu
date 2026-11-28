# GGSIPU Digital Campus

A separate university-wide digital platform for Guru Gobind Singh Indraprastha University. This repository is independent of the USHSS project.

## Current implementation

- Responsive public university landing page
- Live homepage news and upcoming events from Supabase
- Common student/staff sign-in using Supabase Auth
- Server-side session refresh and protected portal routes
- Approved university-profile matching before portal access
- Student dashboard: attendance history, timetable, announcements, assignments and study materials
- Faculty/admin workspace: publish announcements and assignments, manage timetable slots, upload learning materials
- Class representatives can upload learning materials
- Private study-material storage with signed download links
- Row Level Security on all 13 existing public tables
- Password hashes are not exposed to API roles

## Stack

- Next.js 15 App Router / React 19 / TypeScript
- Supabase Auth, Postgres and Storage
- @supabase/ssr for cookie-based sessions

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Environment variables

- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

Only the Supabase publishable key belongs in browser-visible configuration. Never add a service-role or secret key to a NEXT_PUBLIC_* variable.

## Account provisioning and launch requirements

1. Add an approved university record to public.users with the user's official email, role, programme, batch, semester and section as appropriate.
2. The user activates an Auth account with the exact same email. A database trigger links the Auth UUID to the approved university record.
3. Configure Supabase Auth's Site URL and redirect allow-list to include the production domain and local development callback /auth/callback.
4. Enable leaked-password protection in Supabase Auth settings.
5. Verify email delivery, password recovery, and the university's student/faculty identity verification process before inviting real users.

The portal deliberately denies access to Auth accounts that do not map to an active, approved university record. Public self-registration alone does not create a university profile.

## Security

The applied database migrations are recorded in the GGSIPU Supabase project. See supabase/README.md for the access model and operational checks.

## Important limitations

Attendance is currently displayed from existing records; student attendance marking and faculty session opening remain disabled until the university confirms its attendance/GPS rules and the associated workflows are fully tested. No real student data should be loaded until the university approves the account-provisioning process and completes an end-to-end pilot.
