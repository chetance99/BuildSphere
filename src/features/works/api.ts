import { env } from "../../core/config/env";
import { AppError, toAppError } from "../../core/errors/toAppError";
import { supabase } from "../../core/lib/supabase";
import { sanitizeFileName } from "../../core/utils/files";
import { toISODate } from "../../core/utils/format";
import type {
  BillRow,
  SaveWorkInput,
  WorkAttachment,
  WorkFinanceDbRow,
  WorkItem,
  WorkItemPayload,
  WorkResourceDbRow,
  WorkResourceMaster,
  WorkResourceRow,
} from "./types";

const ATTACHMENT_BUCKET = "work-attachments";
const SIGNED_URL_TTL_SECONDS = 300;

export async function listWorkItems(): Promise<WorkItem[]> {
  const { data, error } = await supabase
    .from("work_items")
    .select("*")
    .order("work_date", { ascending: false });
  if (error) throw toAppError(error);
  return (data ?? []) as WorkItem[];
}

export async function getWorkItem(id: string): Promise<WorkItem> {
  const { data, error } = await supabase
    .from("work_items")
    .select("*")
    .eq("id", id)
    .single();
  if (error) throw toAppError(error);
  return data as WorkItem;
}

export async function deleteWorkItem(id: string): Promise<void> {
  const { error } = await supabase.from("work_items").delete().eq("id", id);
  if (error) throw toAppError(error);
}

export async function getWorkResources(workId: string): Promise<WorkResourceDbRow[]> {
  const { data, error } = await supabase
    .from("work_resources")
    .select(
      "id, resource_type, resource_unit, quantity_used, resource_name, created_at, resource_added_date"
    )
    .eq("work_item_id", workId);
  if (error) throw toAppError(error);
  return (data ?? []) as WorkResourceDbRow[];
}

export async function getWorkFinances(workId: string): Promise<WorkFinanceDbRow[]> {
  const { data, error } = await supabase
    .from("work_finances")
    .select("id, submitted_bill, approved_bill, pending_amount, submitted_date, approved_date")
    .eq("work_item_id", workId);
  if (error) throw toAppError(error);
  return (data ?? []) as WorkFinanceDbRow[];
}

export async function listWorkResourcesMaster(): Promise<WorkResourceMaster[]> {
  const { data, error } = await supabase
    .from("resources")
    .select("id, name, types, units")
    .order("name");
  if (error) throw toAppError(error);
  return (data ?? []) as WorkResourceMaster[];
}

function toNullableNumber(value: string): number | null {
  if (!value.trim()) return null;
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new AppError("Enter a valid number for bill amounts.");
  }
  return num;
}

function buildResourcesPayload(resources: WorkResourceRow[]) {
  const rows: {
    name: string;
    type: string;
    unit: string;
    quantity: number;
    added_date: string;
  }[] = [];

  resources.forEach((row) => {
    if (!row.quantity.trim()) return;
    const quantity = Number(row.quantity);
    if (!Number.isFinite(quantity)) {
      throw new AppError(`Enter a valid quantity for ${row.name || "a resource row"}.`);
    }
    rows.push({
      name: row.name,
      type: row.type,
      unit: row.unit,
      quantity,
      added_date: row.resource_added_date || toISODate(new Date()),
    });
  });
  return rows;
}

function buildFinancesPayload(finances: BillRow[]) {
  const rows: {
    submitted_bill: number | null;
    submitted_date: string | null;
    approved_bill: number | null;
    approved_date: string | null;
    pending_amount: number | null;
  }[] = [];

  finances.forEach((row) => {
    if (!row.submitted_bill.trim() && !row.approved_bill.trim()) return;
    rows.push({
      submitted_bill: toNullableNumber(row.submitted_bill),
      submitted_date: row.submitted_date || null,
      approved_bill: toNullableNumber(row.approved_bill),
      approved_date: row.approved_date || null,
      pending_amount: toNullableNumber(row.pending_amount),
    });
  });
  return rows;
}

export async function saveWorkWithChildren(input: SaveWorkInput): Promise<string> {
  const resourcesPayload = buildResourcesPayload(input.resources);
  const financesPayload = buildFinancesPayload(input.finances);

  let workId = input.workId ?? "";
  if (input.isNew) {
    const { data, error } = await supabase
      .from("work_items")
      .insert(input.item as WorkItemPayload)
      .select("id")
      .single();
    if (error) throw toAppError(error);
    const created = data as { id?: string } | null;
    if (!created?.id) throw new AppError("Work save failed: no work id was returned.");
    workId = created.id;
  } else {
    if (!workId) throw new AppError("Work save failed: missing work id.");
    const { error } = await supabase
      .from("work_items")
      .update(input.item as WorkItemPayload)
      .eq("id", workId);
    if (error) throw toAppError(error);
  }

  const { error: childrenError } = await supabase.rpc("save_work_children", {
    p_work_id: workId,
    p_resources: resourcesPayload,
    p_finances: financesPayload,
  });

  if (childrenError) {
    if (input.isNew) {
      await supabase.from("work_items").delete().eq("id", workId);
    }
    throw toAppError(childrenError);
  }

  return workId;
}

export async function listWorkAttachments(workId: string): Promise<WorkAttachment[]> {
  const { data, error } = await supabase
    .from("work_attachments")
    .select("id, work_item_id, storage_path, file_name, size_bytes, mime_type, created_at")
    .eq("work_item_id", workId)
    .order("created_at", { ascending: false });
  if (error) throw toAppError(error);
  return (data ?? []) as WorkAttachment[];
}

export async function uploadAttachment(
  workId: string,
  file: File,
  onProgress: (percent: number) => void
): Promise<WorkAttachment> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) {
    throw new AppError("You must be signed in to upload files.");
  }

  const randomPart = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const storedName = `${randomPart}-${sanitizeFileName(file.name)}`;
  const storagePath = `${workId}/${storedName}`;
  const uploadUrl = `${env.supabaseUrl}/storage/v1/object/${ATTACHMENT_BUCKET}/${encodeURIComponent(
    workId
  )}/${encodeURIComponent(storedName)}`;

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", uploadUrl);
    xhr.setRequestHeader("Authorization", `Bearer ${session.access_token}`);
    xhr.setRequestHeader("apikey", env.supabaseAnonKey);
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    xhr.setRequestHeader("x-upsert", "false");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      }
    };
    xhr.onerror = () => reject(new AppError("Network error while uploading file."));
    xhr.onabort = () => reject(new AppError("Upload was cancelled."));
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
        return;
      }
      let message = xhr.statusText || `Upload failed (${xhr.status})`;
      try {
        const parsed = JSON.parse(xhr.responseText) as { message?: string; error?: string };
        message = parsed.message || parsed.error || message;
      } catch {
        if (xhr.responseText) message = xhr.responseText;
      }
      reject(new AppError(message));
    };

    xhr.send(file);
  });

  const { data, error } = await supabase
    .from("work_attachments")
    .insert({
      work_item_id: workId,
      storage_path: storagePath,
      file_name: file.name,
      size_bytes: file.size,
      mime_type: file.type,
    })
    .select("id, work_item_id, storage_path, file_name, size_bytes, mime_type, created_at")
    .single();

  if (error) {
    await supabase.storage.from(ATTACHMENT_BUCKET).remove([storagePath]);
    throw toAppError(error);
  }
  return data as WorkAttachment;
}

export async function getAttachmentSignedUrl(storagePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(ATTACHMENT_BUCKET)
    .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS);
  if (error) throw toAppError(error);
  const signedUrl = (data as { signedUrl?: string } | null)?.signedUrl;
  if (!signedUrl) throw new AppError("Could not create a download link for this file.");
  return signedUrl;
}

export async function getAttachmentSignedUrls(
  storagePaths: string[]
): Promise<Record<string, string>> {
  const entries = await Promise.all(
    storagePaths.map(async (path) => {
      try {
        const url = await getAttachmentSignedUrl(path);
        return [path, url] as const;
      } catch {
        return null;
      }
    })
  );
  const result: Record<string, string> = {};
  entries.forEach((entry) => {
    if (entry) result[entry[0]] = entry[1];
  });
  return result;
}

export async function deleteAttachment(attachment: WorkAttachment): Promise<void> {
  const { error: storageError } = await supabase.storage
    .from(ATTACHMENT_BUCKET)
    .remove([attachment.storage_path]);
  if (storageError) throw toAppError(storageError);

  const { error: dbError } = await supabase
    .from("work_attachments")
    .delete()
    .eq("id", attachment.id);
  if (dbError) throw toAppError(dbError);
}
