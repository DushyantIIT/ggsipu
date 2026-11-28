# GGSIPU Digital Campus

A separate university-wide digital platform for Guru Gobind Singh Indraprastha University. This repository is independent of the USHSS project.

## Current milestone

- Responsive university landing page
- Shared student portal entry point
- Mobile navigation
- Placeholder sections for academics, schools, admissions and notices

## Stack

- Next.js App Router
- React + TypeScript
- CSS
- Lucide icons

## Local development

```bash
npm install
npm run dev
```

## Important

The student sign-in screen is currently a front-end preview. Do not enter real student credentials. Authentication, role-based access, university identity verification and database connectivity must be implemented and security-tested before launch.

## Planned architecture

- Public university website
- Common student portal for university schools and affiliated institutes
- Separate role-based areas for students, faculty and administrators
- Supabase-backed data and authentication, after schema and access policies are designed
- Responsive web experience with a path to a companion mobile app
