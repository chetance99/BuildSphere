import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import {
  ExternalLink,
  File,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  RotateCcw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { ConfirmDialog } from "../../../core/ui/ConfirmDialog";
import { EmptyState } from "../../../core/ui/EmptyState";
import { ErrorState } from "../../../core/ui/ErrorState";
import { cn } from "../../../core/lib/utils";
import { Button } from "../../../core/ui/primitives/button";
import { Progress } from "../../../core/ui/primitives/progress";
import { Spinner } from "../../../core/ui/primitives/spinner";
import { getErrorMessage } from "../../../core/errors/toAppError";
import { useToast } from "../../../core/ui/toaster/useToast";
import {
  ALLOWED_FILE_ACCEPT,
  MAX_FILE_MB,
  MAX_FILES_PER_WORK,
  isImageMimeType,
} from "../../../core/utils/files";
import { formatBytes } from "../../../core/utils/format";
import type { WorkAttachmentsController } from "../hooks";
import type { WorkAttachment } from "../types";

interface WorkAttachmentsSectionProps {
  attachments: WorkAttachmentsController;
}

function FileTypeIcon({ mimeType }: { mimeType: string }) {
  const lower = mimeType.toLowerCase();
  if (lower.startsWith("image/")) return <ImageIcon className="size-5 text-violet-700" />;
  if (lower === "application/pdf") return <FileText className="size-5 text-red-600" />;
  if (lower.includes("sheet") || lower.includes("excel")) {
    return <FileSpreadsheet className="size-5 text-green-600" />;
  }
  if (lower.includes("word") || lower === "application/msword") {
    return <FileText className="size-5 text-blue-600" />;
  }
  return <File className="size-5 text-muted-foreground" />;
}

function Thumbnail({ url, name, mimeType }: { url?: string; name: string; mimeType: string }) {
  return (
    <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
      {url ? (
        <img src={url} alt={name} className="size-full object-cover" />
      ) : (
        <FileTypeIcon mimeType={mimeType} />
      )}
    </div>
  );
}

export function WorkAttachmentsSection({ attachments }: WorkAttachmentsSectionProps) {
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<WorkAttachment | null>(null);

  const workId = attachments.workId;

  const openFilePicker = () => inputRef.current?.click();

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files.length > 0) {
      attachments.addFiles(event.dataTransfer.files);
    }
  };

  const handleDropzoneKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openFilePicker();
    }
  };

  const handleConfirmRemove = async () => {
    if (!pendingRemove) return;
    try {
      await attachments.removeExisting(pendingRemove);
      toast({ title: "Attachment removed", status: "success" });
    } catch (error) {
      toast({
        title: "Could not remove attachment",
        description: getErrorMessage(error),
        status: "error",
      });
    } finally {
      setPendingRemove(null);
    }
  };

  const handleOpenExisting = async (attachment: WorkAttachment) => {
    try {
      await attachments.openExisting(attachment);
    } catch (error) {
      toast({
        title: "Could not open attachment",
        description: getErrorMessage(error),
        status: "error",
      });
    }
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ALLOWED_FILE_ACCEPT}
        className="hidden"
        onChange={(event) => {
          if (event.target.files) attachments.addFiles(event.target.files);
          event.target.value = "";
        }}
      />

      <div
        role="button"
        tabIndex={0}
        aria-label="Upload attachments"
        onClick={openFilePicker}
        onKeyDown={handleDropzoneKey}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed bg-muted/40 p-6 text-center transition-colors",
          dragging && "border-primary bg-accent"
        )}
      >
        <UploadCloud className="size-7 text-primary" aria-hidden="true" />
        <p className="text-sm font-medium">Drag and drop files here</p>
        <p className="text-xs text-muted-foreground">
          PDF, JPG, PNG, WebP, DOC, DOCX, XLS, XLSX · up to {MAX_FILE_MB} MB each · max{" "}
          {MAX_FILES_PER_WORK} files per work
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={(event) => {
            event.stopPropagation();
            openFilePicker();
          }}
        >
          Browse files
        </Button>
      </div>

      <div className="mt-4">
        {attachments.queue.length > 0 ? (
          <ul className="mb-3 flex flex-col gap-2">
            {attachments.queue.map((item) => (
              <li
                key={item.id}
                className={cn(
                  "flex flex-wrap items-center gap-3 rounded-lg border p-3",
                  (item.status === "invalid" || item.status === "error") &&
                    "border-red-200 bg-red-50"
                )}
              >
                <Thumbnail url={item.previewUrl} name={item.file.name} mimeType={item.file.type} />
                <div className="min-w-36 flex-1">
                  <p className="text-sm font-medium break-all">{item.file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatBytes(item.file.size)}
                    {item.status === "queued"
                      ? " · Waits until the work is saved"
                      : item.status === "uploading"
                      ? ` · Uploading ${item.progress}%`
                      : item.status === "error"
                      ? " · Upload failed"
                      : item.status === "invalid"
                      ? " · Not accepted"
                      : ""}
                  </p>
                  {item.status === "uploading" ? (
                    <Progress value={item.progress} className="mt-2" />
                  ) : null}
                  {item.error ? <p className="mt-1 text-xs text-destructive">{item.error}</p> : null}
                </div>
                <div className="flex items-center gap-1">
                  {item.status === "error" && workId ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void attachments.retryItem(workId, item.id)}
                    >
                      <RotateCcw aria-hidden="true" />
                      Retry
                    </Button>
                  ) : null}
                  {item.status !== "uploading" && item.status !== "success" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      onClick={() => attachments.removeQueued(item.id)}
                    >
                      <Trash2 aria-hidden="true" />
                      Remove
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : null}

        {attachments.existingLoading ? (
          <div className="flex items-center gap-2 py-3 text-sm text-muted-foreground">
            <Spinner />
            Loading attachments...
          </div>
        ) : attachments.existingError ? (
          <ErrorState
            compact
            message={attachments.existingError}
            onRetry={attachments.reloadExisting}
          />
        ) : attachments.existing.length === 0 && attachments.queue.length === 0 ? (
          <EmptyState
            compact
            title="No attachments yet"
            description="Add plans, bills, approvals or site photos to keep everything with this work."
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {attachments.existing.map((attachment) => {
              const previewUrl = isImageMimeType(attachment.mime_type)
                ? attachments.signedUrls[attachment.storage_path]
                : undefined;
              return (
                <li
                  key={attachment.id}
                  className="flex flex-wrap items-center gap-3 rounded-lg border p-3"
                >
                  <Thumbnail
                    url={previewUrl}
                    name={attachment.file_name}
                    mimeType={attachment.mime_type}
                  />
                  <div className="min-w-36 flex-1">
                    <p className="text-sm font-medium break-all">{attachment.file_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatBytes(attachment.size_bytes)} · Uploaded
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void handleOpenExisting(attachment)}
                    >
                      <ExternalLink aria-hidden="true" />
                      Open
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      onClick={() => setPendingRemove(attachment)}
                    >
                      <Trash2 aria-hidden="true" />
                      Remove
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={pendingRemove !== null}
        onOpenChange={(open) => {
          if (!open) setPendingRemove(null);
        }}
        title="Remove attachment?"
        description={
          pendingRemove
            ? `Remove "${pendingRemove.file_name}"? The stored file and its record will both be deleted.`
            : undefined
        }
        confirmLabel="Remove"
        tone="danger"
        onConfirm={handleConfirmRemove}
      />
    </div>
  );
}
