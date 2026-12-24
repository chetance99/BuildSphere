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
import { isBillRowEmpty, isResourceRowEmpty } from "./validation";

const ATTACHMENT_BUCKET = "work-attachments";
const SIGNED_URL_TTL_SECONDS = 300;

export async function listWorkItems(): Promise<WorkItem[]> {
  const { data, error } = await supabase
    .from("work_items")
    .select("*")
    .order("work_date", { ascending: false, nullsFirst: false })
    .order("id", { ascending: false });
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

export async function getResourcesForWorks(
  workIds: string[]
): Promise<WorkResourceDbRow[]> {
  if (workIds.length === 0) return [];
  const { data, error } = await supabase
    .from("work_resources")
    .select(
      "id, work_item_id, resource_type, resource_unit, quantity_used, resource_name, created_at, resource_added_date"
    )
    .in("work_item_id", workIds);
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

function parseNumber(value: string, label: string, fallback?: null): number | null {
  if (!value.trim()) {
    if (fallback === null) return null;
    throw new AppError(`${label} is required.`);
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new AppError(`Enter a valid number for ${label.toLowerCase()}.`);
  }
  return num;
}

export function buildResourcesPayload(resources: WorkResourceRow[]) {
  const rows: {
    name: string;
    type: string;
    unit: string;
    quantity: number;
    added_date: string;
  }[] = [];

  resources.forEach((row) => {
    if (isResourceRowEmpty(row)) return;
    const name = row.name.trim();
    if (!name) {
      throw new AppError("Select a resource for every resource row.");
    }
    const quantity = parseNumber(row.quantity, "Quantity");
    if (quantity === null || quantity <= 0) {
      throw new AppError(`Enter a quantity greater than 0 for ${name}.`);
    }
    rows.push({
      name,
      type: row.type.trim(),
      unit: row.unit.trim(),
      quantity,
      added_date: row.resource_added_date || toISODate(new Date()),
    });
  });
  return rows;
}

export function buildFinancesPayload(finances: BillRow[]) {
  const rows: {
    submitted_bill: number;
    submitted_date: string | null;
    approved_bill: number | null;
    approved_date: string | null;
    pending_amount: number;
  }[] = [];

  finances.forEach((row) => {
    if (isBillRowEmpty(row)) return;
    const submitted = parseNumber(row.submitted_bill, "Submitted bill");
    if (submitted === null || submitted < 0) {
      throw new AppError("Submitted bill must be 0 or greater.");
    }
    const approved = parseNumber(row.approved_bill, "Approved bill", null);
    if (approved !== null && approved < 0) {
      throw new AppError("Approved bill must be 0 or greater.");
    }
    const effectiveApproved = approved ?? 0;
    if (effectiveApproved > submitted) {
      throw new AppError("Approved bill cannot exceed submitted bill.");
    }
    if (
      row.submitted_date &&
      row.approved_date &&
      row.approved_date < row.submitted_date
    ) {
      throw new AppError("Approved date cannot be before submitted date.");
    }
    rows.push({
      submitted_bill: submitted,
      submitted_date: row.submitted_date || null,
      approved_bill: approved,
      approved_date: row.approved_date || null,
      pending_amount: submitted - effectiveApproved,
    });
  });
  return rows;
}

export async function saveWorkWithChildren(input: SaveWorkInput): Promise<string> {
  const resourcesPayload = buildResourcesPayload(input.resources);
  const financesPayload = buildFinancesPayload(input.finances);

  if (!input.isNew && !input.workId) {
    throw new AppError("Work save failed: missing work id.");
  }

  const { data, error } = await supabase.rpc("save_work_with_children", {
    p_work_id: input.isNew ? null : input.workId,
    p_is_new: input.isNew,
    p_item: input.item as WorkItemPayload,
    p_resources: resourcesPayload,
    p_finances: financesPayload,
  });

  if (error) throw toAppError(error);
  const savedId = typeof data === "string" ? data : (data as { id?: string } | null)?.id;
  if (!savedId) throw new AppError("Work save failed: no work id was returned.");

  return savedId;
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
