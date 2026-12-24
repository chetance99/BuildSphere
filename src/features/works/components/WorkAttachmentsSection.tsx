import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { Box, Button, Flex, Spinner, Text } from "@chakra-ui/react";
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

function FileTypeIcon({ mimeType, size = 20 }: { mimeType: string; size?: number }) {
  const lower = mimeType.toLowerCase();
  if (lower.startsWith("image/")) return <ImageIcon size={size} color="#6d3aa7" />;
  if (lower === "application/pdf") return <FileText size={size} color="#dc2626" />;
  if (lower.includes("sheet") || lower.includes("excel")) {
    return <FileSpreadsheet size={size} color="#16a34a" />;
  }
  if (lower.includes("word") || lower === "application/msword") {
    return <FileText size={size} color="#2563eb" />;
  }
  return <File size={size} color="#718096" />;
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
    <Box>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ALLOWED_FILE_ACCEPT}
        style={{ display: "none" }}
        onChange={(event) => {
          if (event.target.files) attachments.addFiles(event.target.files);
          event.target.value = "";
        }}
      />

      <Box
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
        border="2px dashed"
        borderColor={dragging ? "#6d3aa7" : "gray.300"}
        bg={dragging ? "#f5f0ff" : "gray.50"}
        rounded="md"
        p={6}
        textAlign="center"
        cursor="pointer"
        transition="all 0.15s ease"
      >
        <Flex direction="column" align="center" gap={2}>
          <UploadCloud size={28} color="#6d3aa7" />
          <Text fontSize="sm" fontWeight="600" color="gray.700">
            Drag and drop files here
          </Text>
          <Text fontSize="xs" color="gray.500">
            PDF, JPG, PNG, WebP, DOC, DOCX, XLS, XLSX · up to {MAX_FILE_MB} MB each · max{" "}
            {MAX_FILES_PER_WORK} files per work
          </Text>
          <Button
            size="sm"
            variant="outline"
            onClick={(event) => {
              event.stopPropagation();
              openFilePicker();
            }}
          >
            Browse files
          </Button>
        </Flex>
      </Box>

      <Box mt={4}>
        {attachments.queue.length > 0 ? (
          <Box display="flex" flexDirection="column" gap={2} mb={3}>
            {attachments.queue.map((item) => (
              <Box
                key={item.id}
                border="1px solid"
                borderColor={item.status === "invalid" || item.status === "error" ? "#fecaca" : "gray.200"}
                bg={item.status === "invalid" || item.status === "error" ? "#fff5f5" : "white"}
                rounded="md"
                p={3}
              >
                <Flex align="center" gap={3} wrap="wrap">
                  <Flex
                    w="42px"
                    h="42px"
                    flexShrink={0}
                    align="center"
                    justify="center"
                    bg="gray.100"
                    rounded="md"
                    overflow="hidden"
                  >
                    {item.previewUrl ? (
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <FileTypeIcon mimeType={item.file.type} />
                    )}
                  </Flex>
                  <Box flex="1" minW="140px">
                    <Text fontSize="sm" fontWeight="600" color="gray.800" wordBreak="break-all">
                      {item.file.name}
                    </Text>
                    <Text fontSize="xs" color="gray.500">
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
                    </Text>
                    {item.status === "uploading" ? (
                      <Box h="6px" bg="gray.200" rounded="full" mt={2} overflow="hidden">
                        <Box
                          h="100%"
                          w={`${item.progress}%`}
                          bg="linear-gradient(90deg, #0f4866 0%, #6d3aa7 100%)"
                          transition="width 0.15s ease"
                        />
                      </Box>
                    ) : null}
                    {item.error ? (
                      <Text fontSize="xs" color="red.600" mt={1}>
                        {item.error}
                      </Text>
                    ) : null}
                  </Box>
                  <Flex gap={1} align="center">
                    {item.status === "error" && workId ? (
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => void attachments.retryItem(workId, item.id)}
                      >
                        <RotateCcw size={13} />
                        Retry
                      </Button>
                    ) : null}
                    {item.status !== "uploading" && item.status !== "success" ? (
                      <Button
                        size="xs"
                        variant="ghost"
                        colorPalette="red"
                        onClick={() => attachments.removeQueued(item.id)}
                      >
                        <Trash2 size={14} />
                        Remove
                      </Button>
                    ) : null}
                  </Flex>
                </Flex>
              </Box>
            ))}
          </Box>
        ) : null}

        {attachments.existingLoading ? (
          <Flex align="center" gap={2} py={3} color="gray.500" fontSize="sm">
            <Spinner size="sm" />
            Loading attachments...
          </Flex>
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
          <Box display="flex" flexDirection="column" gap={2}>
            {attachments.existing.map((attachment) => {
              const previewUrl = isImageMimeType(attachment.mime_type)
                ? attachments.signedUrls[attachment.storage_path]
                : undefined;
              return (
                <Box
                  key={attachment.id}
                  border="1px solid"
                  borderColor="gray.200"
                  rounded="md"
                  p={3}
                  bg="white"
                >
                  <Flex align="center" gap={3} wrap="wrap">
                    <Flex
                      w="42px"
                      h="42px"
                      flexShrink={0}
                      align="center"
                      justify="center"
                      bg="gray.100"
                      rounded="md"
                      overflow="hidden"
                    >
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt={attachment.file_name}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      ) : (
                        <FileTypeIcon mimeType={attachment.mime_type} />
                      )}
                    </Flex>
                    <Box flex="1" minW="140px">
                      <Text fontSize="sm" fontWeight="600" color="gray.800" wordBreak="break-all">
                        {attachment.file_name}
                      </Text>
                      <Text fontSize="xs" color="gray.500">
                        {formatBytes(attachment.size_bytes)} · Uploaded
                      </Text>
                    </Box>
                    <Flex gap={1} align="center">
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => void handleOpenExisting(attachment)}
                      >
                        <ExternalLink size={13} />
                        Open
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        colorPalette="red"
                        onClick={() => setPendingRemove(attachment)}
                      >
                        <Trash2 size={14} />
                        Remove
                      </Button>
                    </Flex>
                  </Flex>
                </Box>
              );
            })}
          </Box>
        )}
      </Box>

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
    </Box>
  );
}
