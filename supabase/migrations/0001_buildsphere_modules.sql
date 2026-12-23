-- BuildSphere modules migration: sites, labourers, attendance, per-site stock,
-- resource transfers, work attachments, atomic RPCs, RLS and private storage.
-- Safe to re-run.

-- Enums (idempotent for re-runs)
do $$ begin
  create type attendance_status as enum ('present','absent','half_day','overtime');
exception
  when duplicate_object then null;
end $$;

-- Sites
create table if not exists sites (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) > 0),
  location text,
  is_active boolean not null default true,
  created_at timestamptz not null default now());

-- Labourers
create table if not exists labourers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  phone text check (phone is null or phone ~ '^[0-9+ -]{7,15}$'),
  trade text,
  daily_wage numeric(10,2) not null default 0 check (daily_wage >= 0),
  site_id uuid references sites(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now());

-- Attendance
create table if not exists attendance (
  id uuid primary key default gen_random_uuid(),
  labourer_id uuid not null references labourers(id) on delete cascade,
  site_id uuid not null references sites(id),
  date date not null,
  status attendance_status not null,
  overtime_hours numeric(4,1) not null default 0 check (overtime_hours between 0 and 16),
  note text,
  marked_by uuid default auth.uid(),
  updated_at timestamptz not null default now(),
  unique (labourer_id, date),
  check (status = 'overtime' or overtime_hours = 0));
create index if not exists attendance_date_site on attendance (date, site_id);

-- Stock per site
create table if not exists site_resources (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites(id) on delete cascade,
  resource_id uuid not null references resources(id) on delete restrict,
  type text not null default '',
  unit text not null default '',
  quantity numeric(14,3) not null default 0 check (quantity >= 0),
  unique (site_id, resource_id, type, unit));

create table if not exists resource_transfers (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references resources(id),
  type text not null default '', unit text not null default '',
  from_site_id uuid not null references sites(id),
  to_site_id uuid not null references sites(id),
  quantity numeric(14,3) not null check (quantity > 0),
  transferred_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  check (from_site_id <> to_site_id));

-- Work attachments (file bytes live in Storage)
create table if not exists work_attachments (
  id uuid primary key default gen_random_uuid(),
  work_item_id uuid not null references work_items(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  mime_type text not null,
  uploaded_by uuid default auth.uid(),
  created_at timestamptz not null default now());

-- Atomic transfer
create or replace function transfer_resource(
  p_resource_id uuid, p_type text, p_unit text,
  p_from_site uuid, p_to_site uuid, p_quantity numeric)
returns void language plpgsql security invoker as $$
declare v_available numeric;
begin
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Quantity must be greater than 0' using errcode = '22023'; end if;
  if p_from_site = p_to_site then
    raise exception 'Choose a different site' using errcode = '22023'; end if;
  select quantity into v_available from site_resources
   where site_id = p_from_site and resource_id = p_resource_id
     and type = p_type and unit = p_unit
   for update;
  if v_available is null or p_quantity > v_available then
    raise exception 'Quantity exceeds assigned stock (%)', coalesce(v_available,0)
      using errcode = '22023'; end if;
  update site_resources set quantity = quantity - p_quantity
   where site_id = p_from_site and resource_id = p_resource_id
     and type = p_type and unit = p_unit;
  insert into site_resources (site_id, resource_id, type, unit, quantity)
   values (p_to_site, p_resource_id, p_type, p_unit, p_quantity)
   on conflict (site_id, resource_id, type, unit)
   do update set quantity = site_resources.quantity + excluded.quantity;
  insert into resource_transfers (resource_id, type, unit, from_site_id, to_site_id, quantity)
   values (p_resource_id, p_type, p_unit, p_from_site, p_to_site, p_quantity);
end $$;

-- Atomic save of a work's resources and bills
create or replace function save_work_children(p_work_id uuid, p_resources jsonb, p_finances jsonb)
returns void language plpgsql security invoker as $$
begin
  delete from work_resources where work_item_id = p_work_id;
  insert into work_resources (work_item_id, resource_name, resource_type, resource_unit,
                              quantity_used, resource_added_date)
  select p_work_id, r->>'name', r->>'type', r->>'unit', (r->>'quantity')::numeric,
         coalesce((r->>'added_date')::date, current_date)
  from jsonb_array_elements(p_resources) r;

  delete from work_finances where work_item_id = p_work_id;
  insert into work_finances (work_item_id, submitted_bill, submitted_date,
                             approved_bill, approved_date, pending_amount)
  select p_work_id,
         nullif(f->>'submitted_bill','')::numeric, nullif(f->>'submitted_date','')::date,
         nullif(f->>'approved_bill','')::numeric,  nullif(f->>'approved_date','')::date,
         nullif(f->>'pending_amount','')::numeric
  from jsonb_array_elements(p_finances) f;
end $$;

-- RLS on every table: signed-in users only
do $$ declare t text; begin
  foreach t in array array['work_items','work_resources','work_finances','resources',
    'sites','labourers','attendance','site_resources','resource_transfers','work_attachments'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "auth_all" on %I', t);
    execute format('create policy "auth_all" on %I for all to authenticated using (true) with check (true)', t);
  end loop; end $$;

-- Transfers are append-only for the app
drop policy if exists "auth_all" on resource_transfers;
drop policy if exists "read" on resource_transfers;
drop policy if exists "insert" on resource_transfers;
create policy "read"   on resource_transfers for select to authenticated using (true);
create policy "insert" on resource_transfers for insert to authenticated with check (true);

-- Private storage bucket: 10 MB, allowed types only
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('work-attachments','work-attachments', false, 10485760, array[
  'application/pdf','image/jpeg','image/png','image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'])
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "wa_read" on storage.objects;
drop policy if exists "wa_insert" on storage.objects;
drop policy if exists "wa_delete" on storage.objects;
create policy "wa_read"   on storage.objects for select to authenticated using (bucket_id = 'work-attachments');
create policy "wa_insert" on storage.objects for insert to authenticated with check (bucket_id = 'work-attachments');
create policy "wa_delete" on storage.objects for delete to authenticated using (bucket_id = 'work-attachments');
