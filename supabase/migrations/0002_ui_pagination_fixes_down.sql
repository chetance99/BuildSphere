-- Rollback for 0002_ui_pagination_fixes.sql.
drop function if exists save_work_with_children(uuid, boolean, jsonb, jsonb, jsonb);
drop function if exists save_attendance_sheet(date, uuid, jsonb, uuid[]);
drop function if exists add_resource_stock(uuid, uuid, text, text, numeric);
