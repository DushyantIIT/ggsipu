-- GGSIPU university account provisioning and approval
-- Run in Supabase SQL editor or apply through the project migration workflow.

create or replace function public.admin_create_user_profile(
  p_full_name text,
  p_email text,
  p_role text,
  p_department text,
  p_enrollment_no text default null,
  p_programme text default null,
  p_batch text default null,
  p_semester text default null,
  p_section text default null,
  p_designation text default null
) returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  v_admin_id bigint;
  v_new_id bigint;
  v_email text := lower(trim(p_email));
begin
  if not coalesce(private.is_admin(), false) then raise exception 'Administrator access required' using errcode = '42501'; end if;
  select private.current_profile_id() into v_admin_id;
  if nullif(trim(p_full_name), '') is null or v_email = '' or position('@' in v_email) < 2 then raise exception 'A valid full name and email are required'; end if;
  if p_role not in ('student','faculty','cr') then raise exception 'Only student, faculty and class representative profiles can be created here'; end if;
  if nullif(trim(p_department), '') is null then raise exception 'Department is required'; end if;
  insert into public.users (username,role,full_name,email,is_active,is_super_admin,department,enrollment_no,programme,batch,semester,section,designation,status,email_verified,approved_by,approved_at)
  values (v_email,p_role::public.role_enum,trim(p_full_name),v_email,false,false,trim(p_department),nullif(trim(p_enrollment_no),''),nullif(trim(p_programme),''),nullif(trim(p_batch),''),nullif(trim(p_semester),''),nullif(trim(p_section),''),nullif(trim(p_designation),''),'pending',false,v_admin_id,null)
  returning id into v_new_id;
  return v_new_id;
end;
$$;

create or replace function public.admin_set_user_access(p_user_id bigint,p_status text,p_is_active boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_admin_id bigint;v_admin_is_super boolean;v_target_is_super boolean;v_target_role public.role_enum;
begin
  if not coalesce(private.is_admin(),false) then raise exception 'Administrator access required' using errcode='42501'; end if;
  if p_status not in ('pending','approved','rejected') then raise exception 'Invalid account status'; end if;
  if p_status <> 'approved' and p_is_active is true then raise exception 'Only approved accounts can be active'; end if;
  select u.id,u.is_super_admin into v_admin_id,v_admin_is_super from public.users u where u.supabase_uid=auth.uid() and u.status='approved' and u.is_active;
  select u.is_super_admin,u.role into v_target_is_super,v_target_role from public.users u where u.id=p_user_id;
  if not found then raise exception 'Account not found'; end if;
  if (v_target_is_super or v_target_role='admin'::public.role_enum) and not coalesce(v_admin_is_super,false) then
    raise exception 'Only a super administrator can change an administrator account' using errcode='42501';
  end if;
  if p_user_id=v_admin_id and p_is_active is not true then raise exception 'You cannot deactivate your own account'; end if;
  update public.users set status=p_status,is_active=p_is_active,
    approved_by=case when p_status='approved' then v_admin_id else approved_by end,
    approved_at=case when p_status='approved' then now() else approved_at end,
    rejection_reason=case when p_status='rejected' then coalesce(rejection_reason,'Rejected by university administrator') else null end
  where id=p_user_id;
end;
$$;

create or replace function public.claim_my_university_profile(p_department text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := lower(coalesce(auth.jwt()->>'email',''));
  v_count integer;
begin
  if v_uid is null or v_email = '' then raise exception 'A signed-in account is required' using errcode = '42501'; end if;
  select count(*) into v_count from public.users u
  where lower(u.email)=v_email
    and lower(coalesce(u.department,case when u.role='admin'::public.role_enum then 'University Administration' end,''))=lower(trim(p_department))
    and u.status='approved' and u.is_active and (u.supabase_uid is null or u.supabase_uid=v_uid);
  if v_count <> 1 then return false; end if;
  update public.users u set supabase_uid=v_uid,email_verified=true
  where lower(u.email)=v_email
    and lower(coalesce(u.department,case when u.role='admin'::public.role_enum then 'University Administration' end,''))=lower(trim(p_department))
    and u.status='approved' and u.is_active and (u.supabase_uid is null or u.supabase_uid=v_uid);
  return true;
end;
$$;

revoke all on function public.admin_create_user_profile(text,text,text,text,text,text,text,text,text,text) from public,anon;
revoke all on function public.admin_set_user_access(bigint,text,boolean) from public,anon;
revoke all on function public.claim_my_university_profile(text) from public,anon;
grant execute on function public.admin_create_user_profile(text,text,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.admin_set_user_access(bigint,text,boolean) to authenticated;
grant execute on function public.claim_my_university_profile(text) to authenticated;
