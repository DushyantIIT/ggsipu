-- GGSIPU attendance session lifecycle and secure attendance marking.
-- Attendance writes are performed through SECURITY DEFINER RPCs with explicit role,
-- ownership, timetable-group, date, capacity, and duplicate checks.

create or replace function public.start_attendance_session(
  p_slot_id bigint,p_latitude double precision,p_longitude double precision,
  p_accuracy double precision default null,p_session_cap integer default 1024
) returns bigint language plpgsql security definer set search_path = ''
as $$
declare
  v_profile_id bigint; v_role text; v_slot public.timetable_slots%rowtype; v_session_id bigint;
begin
  if not coalesce(private.is_faculty_or_admin(),false) then raise exception 'Only faculty or administrators can start attendance' using errcode='42501'; end if;
  v_profile_id:=private.current_profile_id(); v_role:=private.current_role();
  if p_latitude is null or p_longitude is null or p_latitude not between -90 and 90 or p_longitude not between -180 and 180 then raise exception 'A valid faculty location is required to start attendance'; end if;
  if p_accuracy is not null and (p_accuracy<0 or p_accuracy>500) then raise exception 'Faculty location accuracy must be 500 metres or better'; end if;
  if coalesce(p_session_cap,1024)<1 or coalesce(p_session_cap,1024)>1024 then raise exception 'Session capacity must be between 1 and 1024'; end if;
  select * into v_slot from public.timetable_slots where id=p_slot_id;
  if not found then raise exception 'Timetable slot not found'; end if;
  if v_role='faculty' and v_slot.faculty_id is distinct from v_profile_id then raise exception 'You can only start attendance for your own timetable slots' using errcode='42501'; end if;
  insert into public.attendance_sessions(slot_id,faculty_id,date,is_open,anchor_lat,anchor_lon,anchor_accuracy,anchor_source,session_cap)
  values(p_slot_id,v_profile_id,(now() at time zone 'Asia/Kolkata')::date,true,p_latitude,p_longitude,p_accuracy,'teacher',coalesce(p_session_cap,1024))
  returning id into v_session_id;
  return v_session_id;
exception when unique_violation then raise exception 'An attendance session already exists for this timetable slot today';
end;
$$;

create or replace function public.close_attendance_session(p_session_id bigint)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_owner bigint;
begin
  if not coalesce(private.is_faculty_or_admin(),false) then raise exception 'Faculty or administrator access required' using errcode='42501'; end if;
  select faculty_id into v_owner from public.attendance_sessions where id=p_session_id for update;
  if not found then raise exception 'Attendance session not found'; end if;
  if v_owner is distinct from private.current_profile_id() and not coalesce(private.is_admin(),false) then raise exception 'You can only close your own attendance sessions' using errcode='42501'; end if;
  update public.attendance_sessions set is_open=false,closed_at=now() where id=p_session_id and is_open=true;
  return found;
end;
$$;

create or replace function public.mark_session_attendance(
  p_session_id bigint,p_latitude double precision default null,p_longitude double precision default null,p_device_uuid text default null
) returns bigint language plpgsql security definer set search_path = ''
as $$
declare
  v_student_id bigint; v_student public.users%rowtype; v_session public.attendance_sessions%rowtype;
  v_slot public.timetable_slots%rowtype; v_distance double precision; v_score double precision:=0;
  v_review text:='approved'; v_flags text:=null; v_zone integer:=0; v_record_id bigint; v_count integer;
begin
  if private.current_role() is distinct from 'student' then raise exception 'Only approved student accounts can mark attendance' using errcode='42501'; end if;
  v_student_id:=private.current_profile_id();
  select * into v_student from public.users where id=v_student_id;
  select * into v_session from public.attendance_sessions where id=p_session_id for update;
  if not found then raise exception 'Attendance session not found'; end if;
  if not v_session.is_open or v_session.date<>(now() at time zone 'Asia/Kolkata')::date then raise exception 'This attendance session is closed or expired'; end if;
  select * into v_slot from public.timetable_slots where id=v_session.slot_id;
  if not found then raise exception 'The class timetable slot no longer exists'; end if;
  if (v_slot.programme is not null and v_slot.programme is distinct from v_student.programme)
    or (v_slot.batch is not null and v_slot.batch is distinct from v_student.batch)
    or (v_slot.semester is not null and v_slot.semester is distinct from v_student.semester)
    or (v_slot.section is not null and v_slot.section is distinct from v_student.section)
    or (v_slot.department is not null and v_slot.department is distinct from v_student.department) then
    raise exception 'This attendance session is not assigned to your academic group' using errcode='42501';
  end if;
  if (p_latitude is null)<>(p_longitude is null) then raise exception 'Both location coordinates must be supplied together'; end if;
  if p_latitude is not null and (p_latitude not between -90 and 90 or p_longitude not between -180 and 180) then raise exception 'Invalid location coordinates'; end if;
  select count(*) into v_count from public.attendance_records where session_id=p_session_id;
  if v_count>=coalesce(v_session.session_cap,1024) then raise exception 'This attendance session has reached its capacity'; end if;
  if p_latitude is null then v_score:=0.75;v_review:='manual_review';v_flags:='GPS_UNAVAILABLE';
  elsif v_session.anchor_lat is not null and v_session.anchor_lon is not null then
    v_distance:=2*6371000*asin(sqrt(least(1,greatest(0,
      power(sin(radians(p_latitude-v_session.anchor_lat)/2),2)
      +cos(radians(v_session.anchor_lat))*cos(radians(p_latitude))*power(sin(radians(p_longitude-v_session.anchor_lon)/2),2)
    ))));
    if v_distance<=150 then v_zone:=1;
    elsif v_distance<=500 then v_zone:=2;v_score:=0.5;v_review:='pending';v_flags:='OUTSIDE_PREFERRED_RADIUS';
    else v_zone:=3;v_score:=1;v_review:='pending';v_flags:='OUTSIDE_ATTENDANCE_RADIUS'; end if;
  else v_score:=0.5;v_review:='manual_review';v_flags:='SESSION_LOCATION_UNAVAILABLE'; end if;
  insert into public.attendance_records(session_id,student_id,status,latitude,longitude,device_uuid,gps_zone,gps_distance,suspicion_score,flags,review_status,time_delta_seconds)
  values(p_session_id,v_student_id,'present'::public.attendance_status,p_latitude,p_longitude,nullif(left(coalesce(p_device_uuid,''),100),''),v_zone,v_distance,v_score,v_flags,v_review,greatest(0,floor(extract(epoch from(now()-v_session.opened_at)))::integer))
  returning id into v_record_id;
  return v_record_id;
exception when unique_violation then raise exception 'You have already marked attendance for this session';
end;
$$;

revoke all on function public.start_attendance_session(bigint,double precision,double precision,double precision,integer) from public,anon;
revoke all on function public.close_attendance_session(bigint) from public,anon;
revoke all on function public.mark_session_attendance(bigint,double precision,double precision,text) from public,anon;
grant execute on function public.start_attendance_session(bigint,double precision,double precision,double precision,integer) to authenticated;
grant execute on function public.close_attendance_session(bigint) to authenticated;
grant execute on function public.mark_session_attendance(bigint,double precision,double precision,text) to authenticated;
