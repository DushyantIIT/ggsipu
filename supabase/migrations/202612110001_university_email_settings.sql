-- UITS-only configuration for the university email sender identity.
create table if not exists public.university_email_settings (
  id boolean primary key default true check (id = true),
  sender_email text not null default '',
  reply_to_email text,
  display_name text not null default 'Guru Gobind Singh Indraprastha University',
  updated_at timestamptz not null default now()
);
insert into public.university_email_settings (id, sender_email)
values (true, '')
on conflict (id) do nothing;

alter table public.university_email_settings enable row level security;
revoke all on public.university_email_settings from anon, authenticated;
grant select, insert, update on public.university_email_settings to authenticated;

create or replace function public.admin_get_email_settings()
returns table(sender_email text, reply_to_email text, display_name text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not coalesce(private.is_admin(), false) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.users u
    where u.supabase_uid = auth.uid()
      and u.role = 'admin'::public.role_enum
      and u.is_super_admin = true
      and u.status = 'approved'
      and u.is_active = true
  ) then
    raise exception 'UITS Super Admin access required' using errcode = '42501';
  end if;
  return query
    select s.sender_email, s.reply_to_email, s.display_name
    from public.university_email_settings s where s.id = true;
end;
$$;

create or replace function public.admin_update_email_settings(
  p_sender_email text,
  p_reply_to_email text default null,
  p_display_name text default 'Guru Gobind Singh Indraprastha University'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sender text := lower(trim(coalesce(p_sender_email, '')));
  v_reply text := nullif(lower(trim(coalesce(p_reply_to_email, ''))), '');
begin
  if not coalesce(private.is_admin(), false) then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.users u
    where u.supabase_uid = auth.uid()
      and u.role = 'admin'::public.role_enum
      and u.is_super_admin = true
      and u.status = 'approved'
      and u.is_active = true
  ) then
    raise exception 'UITS Super Admin access required' using errcode = '42501';
  end if;
  if v_sender <> '' and (v_sender !~ '^[^@[:space:]]+@ipu[.]ac[.]in$') then
    raise exception 'Use an authorized @ipu.ac.in sender address, or leave it blank';
  end if;
  if v_reply is not null and v_reply !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then
    raise exception 'Enter a valid reply-to email address';
  end if;
  insert into public.university_email_settings (id, sender_email, reply_to_email, display_name, updated_at)
  values (true, v_sender, v_reply, coalesce(nullif(trim(p_display_name), ''), 'Guru Gobind Singh Indraprastha University'), now())
  on conflict (id) do update set
    sender_email = excluded.sender_email,
    reply_to_email = excluded.reply_to_email,
    display_name = excluded.display_name,
    updated_at = now();
end;
$$;

revoke all on function public.admin_get_email_settings() from public, anon;
revoke all on function public.admin_update_email_settings(text, text, text) from public, anon;
grant execute on function public.admin_get_email_settings() to authenticated;
grant execute on function public.admin_update_email_settings(text, text, text) to authenticated;
