-- One-time credentials for newly provisioned university accounts.
alter table public.users
  add column if not exists must_change_password boolean not null default true;

-- Existing accounts are not forced into a reset by this rollout.
update public.users set must_change_password = false
where supabase_uid is not null;

comment on column public.users.must_change_password is
  'When true, the account must change its Supabase Auth password before accessing role portals.';
