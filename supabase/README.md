# Supabase security and operations

This folder documents the database configuration applied directly to the dedicated GGSIPU Supabase project.

## Applied database changes

- Added a private helper schema with narrowly scoped privileged lookup functions for the authenticated user's university profile and role.
- Linked Supabase Auth users to a single active, approved public.users record by exact email match. Existing matching Auth users were linked during migration.
- Added a unique partial index for users.supabase_uid.
- Enabled and verified row-level policies on all 13 existing public tables.
- Revoked broad API table privileges and granted only the operations needed by each feature.
- The API cannot select the legacy users.password_hash column.
- Students can read their own profile and attendance, class timetable, relevant announcements, assignments and learning materials.
- Faculty access is scoped to their own timetable and attendance sessions; faculty/admin can publish learning content.
- Class representatives can upload materials but cannot remove other users' materials.
- Public visitors can read approved public news, events and active faculty-directory entries and submit contact messages; contact messages are admin-only for reading.
- Created a private study-materials Storage bucket with role-aware upload and deletion policies.

## Auth setup still required in Supabase Dashboard

- Set Site URL to the production website origin.
- Add https://ggsipu-rho.vercel.app/auth/callback and http://localhost:3000/auth/callback to the redirect URL allow-list.
- Enable leaked-password protection.
- Confirm email/SMTP delivery and password reset email configuration.

## Security model notes

Authorization uses the server-verified Supabase Auth UUID mapped to public.users.supabase_uid; it does not trust user-editable Auth metadata. The database profile role is the source of role authorization. The legacy password_hash column remains in the existing schema but is not accessible to anon or authenticated API roles.

## Operational requirements

- University administrators must preload/approve user rows in public.users before students can activate accounts.
- Student records must have unique official email addresses for automatic linking.
- Test with separate student, faculty, CR and admin accounts before enabling production access.
- Attendance marking/session opening has intentionally not been exposed because the schema contains GPS and anti-abuse fields whose institutional rules need validation first.
