alter table public.appointments
  add column child_birth_date date,
  add column child_sex_at_birth text,
  add constraint child_details_require_name check (
    child_name is not null or (child_birth_date is null and child_sex_at_birth is null)
  ),
  add constraint child_birth_date_valid check (
    child_birth_date between date '0001-01-01' and (requested_at at time zone 'Asia/Manila')::date
  ),
  add constraint child_sex_at_birth_valid check (child_sex_at_birth in ('Female','Male','Intersex'));

-- Optional arguments keep name-only callers and their existing retry receipts valid.
drop function public.request_appointment(uuid,uuid,text);
drop function public.staff_request_appointment(uuid,uuid,text,uuid,text);

create function public.request_appointment(p_slot uuid,p_key uuid,p_child_name text default null,
  p_child_birth_date date default null,p_child_sex_at_birth text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.service_slots; a public.appointments; v_payload jsonb; v_result jsonb;
begin
  perform private.require_approved();
  p_child_name := trim(regexp_replace(p_child_name, '[[:space:]]+', ' ', 'g'));
  if length(p_child_name) not between 1 and 160 then raise exception 'INVALID_CHILD_NAME'; end if;
  v_payload=jsonb_build_object('action','request','slot',p_slot);
  v_payload := v_payload || jsonb_strip_nulls(jsonb_build_object(
    'child_name',p_child_name,'child_birth_date',p_child_birth_date,'child_sex_at_birth',p_child_sex_at_birth));
  v_result=private.replay(p_key,v_payload);
  if v_result is not null then return v_result; end if;
  select * into s from public.service_slots where id=p_slot for update;
  if not found then raise exception 'VALIDATION_ERROR'; end if;
  if not s.is_open or s.starts_at<=now() or not exists(select 1 from public.services where id=s.service_id and is_published and is_bookable)
    then raise exception 'SLOT_CLOSED'; end if;
  if exists(select 1 from public.appointments where patient_id=auth.uid() and slot_id=p_slot
    and lower(coalesce(child_name,''))=lower(coalesce(p_child_name,'')) and status in ('pending','scheduled','checked_in','in_service'))
    then raise exception 'DUPLICATE_REQUEST'; end if;
  if private.reserved(p_slot)>=s.capacity then raise exception 'SLOT_FULL'; end if;
  insert into public.appointments(patient_id,slot_id,original_slot_id,child_name,child_birth_date,child_sex_at_birth,idempotency_key)
    values(auth.uid(),p_slot,p_slot,p_child_name,p_child_birth_date,p_child_sex_at_birth,p_key) returning * into a;
  insert into public.appointment_events(appointment_id,actor_id,action,to_status,new_slot_id) values(a.id,auth.uid(),'request','pending',p_slot);
  perform private.notify(a.patient_id,'request:'||a.id,'appointment_requested','appointment',a.id,false);
  return private.receipt(p_key,v_payload,to_jsonb(a));
end $$;

create function public.staff_request_appointment(p_patient uuid,p_slot uuid,p_reason text,p_key uuid,p_child_name text default null,
  p_child_birth_date date default null,p_child_sex_at_birth text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.service_slots; a public.appointments; payload jsonb; result jsonb;
begin
  perform private.require_admin();
  if p_reason is null or length(trim(p_reason)) not between 1 and 1000 then raise exception 'VALIDATION_ERROR'; end if;
  p_child_name := trim(regexp_replace(p_child_name, '[[:space:]]+', ' ', 'g'));
  if length(p_child_name) not between 1 and 160 then raise exception 'INVALID_CHILD_NAME'; end if;
  payload=jsonb_build_object('action','staff_request','patient',p_patient,'slot',p_slot,'reason',p_reason);
  payload := payload || jsonb_strip_nulls(jsonb_build_object(
    'child_name',p_child_name,'child_birth_date',p_child_birth_date,'child_sex_at_birth',p_child_sex_at_birth));
  result=private.replay(p_key,payload); if result is not null then return result; end if;
  if not exists(select 1 from public.profiles p join auth.users u on u.id=p.id join public.user_roles r on r.user_id=p.id
    where p.id=p_patient and p.review_status='approved' and u.email_confirmed_at is not null and r.role='patient' and r.disabled_at is null) then raise exception 'FORBIDDEN'; end if;
  select * into s from public.service_slots where id=p_slot for update;
  if not found then raise exception 'VALIDATION_ERROR'; end if;
  if not s.is_open or s.starts_at<=now() or not exists(select 1 from public.services where id=s.service_id and is_published and is_bookable) then raise exception 'SLOT_CLOSED'; end if;
  if exists(select 1 from public.appointments where patient_id=p_patient and slot_id=p_slot
    and lower(coalesce(child_name,''))=lower(coalesce(p_child_name,'')) and status in ('pending','scheduled','checked_in','in_service')) then raise exception 'DUPLICATE_REQUEST'; end if;
  if private.reserved(p_slot)>=s.capacity then raise exception 'SLOT_FULL'; end if;
  insert into public.appointments(patient_id,slot_id,original_slot_id,child_name,child_birth_date,child_sex_at_birth,idempotency_key) values(p_patient,p_slot,p_slot,p_child_name,p_child_birth_date,p_child_sex_at_birth,gen_random_uuid()) returning * into a;
  insert into public.appointment_events(appointment_id,actor_id,action,to_status,new_slot_id,reason) values(a.id,auth.uid(),'staff_request','pending',p_slot,trim(p_reason));
  insert into public.audit_logs(actor_id,action,entity_type,entity_id) values(auth.uid(),'staff_request','appointment',a.id);
  perform private.notify(a.patient_id,'request:'||a.id,'appointment_requested','appointment',a.id);
  return private.receipt(p_key,payload,to_jsonb(a));
end $$;

revoke all on function public.request_appointment(uuid,uuid,text,date,text), public.staff_request_appointment(uuid,uuid,text,uuid,text,date,text) from public,anon;
grant execute on function public.request_appointment(uuid,uuid,text,date,text), public.staff_request_appointment(uuid,uuid,text,uuid,text,date,text) to authenticated;
