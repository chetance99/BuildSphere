drop policy if exists "wa_read" on storage.objects;
drop policy if exists "wa_insert" on storage.objects;
drop policy if exists "wa_delete" on storage.objects;
-- Empty the bucket first in the dashboard if it holds files
delete from storage.buckets where id = 'work-attachments';

drop function if exists save_work_children(uuid, jsonb, jsonb);
drop function if exists transfer_resource(uuid, text, text, uuid, uuid, numeric);

drop table if exists work_attachments;
drop table if exists resource_transfers;
drop table if exists site_resources;
drop table if exists attendance;
drop table if exists labourers;
drop table if exists sites;
drop type if exists attendance_status;

do $$ declare t text; begin
  foreach t in array array['work_items','work_resources','work_finances','resources'] loop
    execute format('drop policy if exists "auth_all" on %I', t);
    execute format('alter table %I disable row level security', t);
  end loop; end $$;
