-- BuildSphere UI/pagination fixes migration.
-- Adds atomic RPCs used by the frontend so multi-row writes cannot partially fail.
-- Depends on 0001_buildsphere_modules.sql (tables/functions) and the base schema.
-- Safe to re-run.

-- Atomic create/update of a work item together with its resource and bill rows.
create or replace function save_work_with_children(
  p_work_id uuid,
  p_is_new boolean,
  p_item jsonb,
  p_resources jsonb,
  p_finances jsonb
) returns uuid language plpgsql security invoker as $$
declare
  v_work_id uuid;
  v_requested_id uuid := p_work_id;
begin
  if p_item is null or coalesce(length(trim(p_item->>'work_name')), 0) = 0 then
    raise exception 'Work name is required' using errcode = '22023';
  end if;

  if coalesce(p_is_new, false) then
    insert into work_items (work_name, tender_id, cost, applied_difference,
                            final_amount, work_date, validity)
    values (
      trim(p_item->>'work_name'),
      nullif(p_item->>'tender_id','')::bigint,
      nullif(p_item->>'cost','')::numeric,
      nullif(p_item->>'applied_difference','')::numeric,
      nullif(p_item->>'final_amount','')::numeric,
      nullif(p_item->>'work_date','')::date,
      nullif(p_item->>'validity','')::integer)
    returning id into v_work_id;
  else
    if v_requested_id is null then
      raise exception 'Work id is required' using errcode = '22023';
    end if;
    update work_items
       set work_name = trim(p_item->>'work_name'),
           tender_id = nullif(p_item->>'tender_id','')::bigint,
           cost = nullif(p_item->>'cost','')::numeric,
           applied_difference = nullif(p_item->>'applied_difference','')::numeric,
           final_amount = nullif(p_item->>'final_amount','')::numeric,
           work_date = nullif(p_item->>'work_date','')::date,
           validity = nullif(p_item->>'validity','')::integer
     where id = v_requested_id
    returning id into v_work_id;
    if v_work_id is null then
      raise exception 'Work item not found' using errcode = 'P0002';
    end if;
  end if;

  delete from work_resources where work_item_id = v_work_id;
  insert into work_resources (work_item_id, resource_name, resource_type, resource_unit,
                              quantity_used, resource_added_date)
  select v_work_id, r->>'name', r->>'type', r->>'unit', (r->>'quantity')::numeric,
         coalesce(nullif(r->>'added_date','')::date, current_date)
  from jsonb_array_elements(coalesce(p_resources, '[]'::jsonb)) r;

  delete from work_finances where work_item_id = v_work_id;
  insert into work_finances (work_item_id, submitted_bill, submitted_date,
                             approved_bill, approved_date, pending_amount)
  select v_work_id,
         nullif(f->>'submitted_bill','')::numeric,
         nullif(f->>'submitted_date','')::date,
         nullif(f->>'approved_bill','')::numeric,
         nullif(f->>'approved_date','')::date,
         nullif(f->>'pending_amount','')::numeric
  from jsonb_array_elements(coalesce(p_finances, '[]'::jsonb)) f;

  return v_work_id;
end $$;

-- Atomic attendance sheet save for a single date/site:
-- upsert marked rows and delete rows the user cleared.
create or replace function save_attendance_sheet(
  p_date date,
  p_site_id uuid,
  p_rows jsonb,
  p_delete_labourer_ids uuid[]
) returns void language plpgsql security invoker as $$
begin
  if p_date is null or p_site_id is null then
    raise exception 'Date and site are required' using errcode = '22023';
  end if;

  if p_delete_labourer_ids is not null and array_length(p_delete_labourer_ids, 1) > 0 then
    delete from attendance
     where date = p_date
       and site_id = p_site_id
       and labourer_id = any(p_delete_labourer_ids);
  end if;

  insert into attendance (labourer_id, site_id, date, status, overtime_hours, note, updated_at)
  select (r->>'labourer_id')::uuid,
         (r->>'site_id')::uuid,
         (r->>'date')::date,
         (r->>'status')::attendance_status,
         coalesce(nullif(r->>'overtime_hours','')::numeric, 0),
         nullif(r->>'note',''),
         coalesce(nullif(r->>'updated_at','')::timestamptz, now())
  from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) r
  on conflict (labourer_id, date) do update
    set site_id = excluded.site_id,
        status = excluded.status,
        overtime_hours = excluded.overtime_hours,
        note = excluded.note,
        updated_at = excluded.updated_at,
        marked_by = auth.uid();
end $$;

-- Atomic increment of per-site stock.
create or replace function add_resource_stock(
  p_resource_id uuid,
  p_site_id uuid,
  p_type text,
  p_unit text,
  p_quantity numeric
) returns void language plpgsql security invoker as $$
begin
  if p_resource_id is null or p_site_id is null then
    raise exception 'Resource and site are required' using errcode = '22023';
  end if;
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Quantity must be greater than 0' using errcode = '22023';
  end if;

  insert into site_resources (site_id, resource_id, type, unit, quantity)
  values (p_site_id, p_resource_id, coalesce(p_type, ''), coalesce(p_unit, ''), p_quantity)
  on conflict (site_id, resource_id, type, unit)
  do update set quantity = site_resources.quantity + excluded.quantity;
end $$;

grant execute on function save_work_with_children(uuid, boolean, jsonb, jsonb, jsonb) to authenticated;
grant execute on function save_attendance_sheet(date, uuid, jsonb, uuid[]) to authenticated;
grant execute on function add_resource_stock(uuid, uuid, text, text, numeric) to authenticated;
