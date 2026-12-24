import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "../../core/errors/toAppError";
import {
  isImageMimeType,
  MAX_FILES_PER_WORK,
  validateAttachmentFile,
} from "../../core/utils/files";
import {
  deleteAttachment,
  getAttachmentSignedUrl,
  getAttachmentSignedUrls,
  listWorkAttachments,
  listWorkResourcesMaster,
  uploadAttachment,
} from "./api";
import type { WorkAttachment, WorkResourceMaster } from "./types";

export function useResourcesMaster() {
  const [resources, setResources] = useState<WorkResourceMaster[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listWorkResourcesMaster();
      setResources(items);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load the resources master list."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { resources, loading, error, reload };
}

export type QueuedAttachmentStatus = "queued" | "uploading" | "success" | "error" | "invalid";

export interface QueuedAttachment {
  id: string;
  file: File;
  status: QueuedAttachmentStatus;
  progress: number;
  error?: string;
  previewUrl?: string;
}

export interface WorkAttachmentsController {
  workId: string | null;
  existing: WorkAttachment[];
  existingLoading: boolean;
  existingError: string | null;
  reloadExisting: () => void;
  signedUrls: Record<string, string>;
  queue: QueuedAttachment[];
  addFiles: (files: FileList | File[]) => void;
  uploadQueue: (targetWorkId: string) => Promise<number>;
  retryItem: (targetWorkId: string, itemId: string) => Promise<void>;
  removeQueued: (itemId: string) => void;
  removeExisting: (attachment: WorkAttachment) => Promise<void>;
  openExisting: (attachment: WorkAttachment) => Promise<void>;
}

export function useWorkAttachments(workId: string | null): WorkAttachmentsController {
  const [existing, setExisting] = useState<WorkAttachment[]>([]);
  const [existingLoading, setExistingLoading] = useState(false);
  const [existingError, setExistingError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [queue, setQueue] = useState<QueuedAttachment[]>([]);

  const existingRef = useRef<WorkAttachment[]>([]);
  const queueRef = useRef<QueuedAttachment[]>([]);

  const commitExisting = useCallback((next: WorkAttachment[]) => {
    existingRef.current = next;
    setExisting(next);
  }, []);

  const commitQueue = useCallback((next: QueuedAttachment[]) => {
    queueRef.current = next;
    setQueue(next);
  }, []);

  const updateQueueItem = useCallback(
    (itemId: string, patch: Partial<QueuedAttachment>) => {
      commitQueue(
        queueRef.current.map((item) =>
          item.id === itemId ? { ...item, ...patch } : item
        )
      );
    },
    [commitQueue]
  );

  useEffect(() => {
    if (!workId) return;
    let active = true;

    const load = async () => {
      setExistingLoading(true);
      setExistingError(null);
      try {
        const items = await listWorkAttachments(workId);
        if (!active) return;
        const merged = [...items];
        existingRef.current.forEach((current) => {
          if (
            current.work_item_id === workId &&
            !merged.some((item) => item.id === current.id)
          ) {
            merged.unshift(current);
          }
        });
        commitExisting(merged);

        const imagePaths = merged
          .filter((item) => isImageMimeType(item.mime_type))
          .map((item) => item.storage_path);
        if (imagePaths.length > 0) {
          const urls = await getAttachmentSignedUrls(imagePaths);
          if (active && Object.keys(urls).length > 0) {
            setSignedUrls((prev) => ({ ...prev, ...urls }));
          }
        }
      } catch (err) {
        if (active) {
          setExistingError(getErrorMessage(err, "Could not load attachments."));
        }
      } finally {
        if (active) setExistingLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [workId, commitExisting, reloadToken]);

  const reloadExisting = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  useEffect(() => {
    return () => {
      queueRef.current.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  const uploadOne = useCallback(
    async (targetWorkId: string, item: QueuedAttachment): Promise<boolean> => {
      updateQueueItem(item.id, { status: "uploading", progress: 0, error: undefined });
      try {
        const record = await uploadAttachment(targetWorkId, item.file, (percent) => {
          updateQueueItem(item.id, { progress: percent });
        });

        const latest = queueRef.current.find((entry) => entry.id === item.id);
        if (latest?.previewUrl) URL.revokeObjectURL(latest.previewUrl);
        commitQueue(queueRef.current.filter((entry) => entry.id !== item.id));
        commitExisting([record, ...existingRef.current.filter((entry) => entry.id !== record.id)]);

        if (isImageMimeType(record.mime_type)) {
          void getAttachmentSignedUrls([record.storage_path]).then((urls) => {
            if (Object.keys(urls).length > 0) {
              setSignedUrls((prev) => ({ ...prev, ...urls }));
            }
          });
        }
        return true;
      } catch (error) {
        updateQueueItem(item.id, {
          status: "error",
          progress: 0,
          error: getErrorMessage(error, "Upload failed"),
        });
        return false;
      }
    },
    [commitExisting, commitQueue, updateQueueItem]
  );

  const addFiles = useCallback(
    (input: FileList | File[]) => {
      const files = Array.from(input);
      if (files.length === 0) return;

      const namesInUse = [
        ...existingRef.current.map((item) => item.file_name.toLowerCase()),
        ...queueRef.current
          .filter((item) => item.status !== "invalid")
          .map((item) => item.file.name.toLowerCase()),
      ];
      let count = existingRef.current.length +
        queueRef.current.filter((item) => item.status !== "invalid").length;

      const newItems: QueuedAttachment[] = [];
      const validItems: QueuedAttachment[] = [];

      files.forEach((file, index) => {
        const id = `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`;
        if (count >= MAX_FILES_PER_WORK) {
          newItems.push({
            id,
            file,
            status: "invalid",
            progress: 0,
            error: `Maximum ${MAX_FILES_PER_WORK} files per work`,
          });
          return;
        }

        const validationError = validateAttachmentFile(file, namesInUse);
        if (validationError) {
          newItems.push({
            id,
            file,
            status: "invalid",
            progress: 0,
            error: validationError,
          });
          return;
        }

        namesInUse.push(file.name.toLowerCase());
        count += 1;
        const item: QueuedAttachment = {
          id,
          file,
          status: "queued",
          progress: 0,
          previewUrl: isImageMimeType(file.type) ? URL.createObjectURL(file) : undefined,
        };
        newItems.push(item);
        validItems.push(item);
      });

      commitQueue([...queueRef.current, ...newItems]);

      if (workId) {
        validItems.forEach((item) => {
          void uploadOne(workId, item);
        });
      }
    },
    [commitQueue, uploadOne, workId]
  );

  const uploadQueue = useCallback(
    async (targetWorkId: string): Promise<number> => {
      const pending = queueRef.current.filter((item) => item.status === "queued");
      const results = await Promise.all(
        pending.map((item) => uploadOne(targetWorkId, item))
      );
      return results.filter((ok) => !ok).length;
    },
    [uploadOne]
  );

  const retryItem = useCallback(
    async (targetWorkId: string, itemId: string): Promise<void> => {
      const item = queueRef.current.find((entry) => entry.id === itemId);
      if (!item || (item.status !== "error" && item.status !== "queued")) return;
      await uploadOne(targetWorkId, item);
    },
    [uploadOne]
  );

  const removeQueued = useCallback(
    (itemId: string) => {
      const item = queueRef.current.find((entry) => entry.id === itemId);
      if (item?.previewUrl) URL.revokeObjectURL(item.previewUrl);
      commitQueue(queueRef.current.filter((entry) => entry.id !== itemId));
    },
    [commitQueue]
  );

  const removeExisting = useCallback(
    async (attachment: WorkAttachment) => {
      await deleteAttachment(attachment);
      commitExisting(existingRef.current.filter((entry) => entry.id !== attachment.id));
      setSignedUrls((prev) => {
        const next = { ...prev };
        delete next[attachment.storage_path];
        return next;
      });
    },
    [commitExisting]
  );

  const openExisting = useCallback(async (attachment: WorkAttachment) => {
    const url = await getAttachmentSignedUrl(attachment.storage_path);
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  return {
    workId,
    existing,
    existingLoading,
    existingError,
    reloadExisting,
    signedUrls,
    queue,
    addFiles,
    uploadQueue,
    retryItem,
    removeQueued,
    removeExisting,
    openExisting,
  };
}
