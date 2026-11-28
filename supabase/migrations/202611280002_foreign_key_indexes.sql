-- Add indexes to cover frequently referenced foreign-key columns.
-- This reduces parent-row update/delete lookup costs as university records grow.
create index if not exists idx_announcements_created_by_fk on public.announcements(created_by);
create index if not exists idx_assignments_created_by_fk on public.assignments(created_by);
create index if not exists idx_attendance_sessions_faculty_fk on public.attendance_sessions(faculty_id);
create index if not exists idx_audit_log_user_fk on public.audit_log(user_id);
create index if not exists idx_study_materials_created_by_fk on public.study_materials(created_by);
create index if not exists idx_timetable_slots_faculty_fk on public.timetable_slots(faculty_id);
create index if not exists idx_users_approved_by_fk on public.users(approved_by);
