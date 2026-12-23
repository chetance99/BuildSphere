export const MAX_FILE_MB = 10;
export const MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024;
export const MAX_FILES_PER_WORK = 10;

export const ALLOWED_ATTACHMENT_TYPES: Record<string, string[]> = {
  pdf: ["application/pdf"],
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  png: ["image/png"],
  webp: ["image/webp"],
  doc: ["application/msword"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  xls: ["application/vnd.ms-excel"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
};

export const ALLOWED_FILE_ACCEPT = [
  ...Object.keys(ALLOWED_ATTACHMENT_TYPES).map((ext) => `.${ext}`),
  ...Array.from(
    new Set(Object.values(ALLOWED_ATTACHMENT_TYPES).flat())
  ),
].join(",");

export function getFileExtension(fileName: string): string {
  const index = fileName.lastIndexOf(".");
  if (index <= 0 || index === fileName.length - 1) return "";
  return fileName.slice(index + 1).toLowerCase();
}

export function isImageMimeType(mimeType: string): boolean {
  return mimeType.toLowerCase().startsWith("image/");
}

export function validateAttachmentFile(
  file: File,
  existingNames: string[]
): string | null {
  if (file.size <= 0) return "File is empty";
  if (file.size > MAX_FILE_BYTES) {
    return `File exceeds the ${MAX_FILE_MB} MB limit`;
  }

  const extension = getFileExtension(file.name);
  const allowedMimes = ALLOWED_ATTACHMENT_TYPES[extension];
  if (!allowedMimes) {
    return "Unsupported file type. Allowed: PDF, JPG, PNG, WebP, DOC, DOCX, XLS, XLSX";
  }

  const mimeType = (file.type || "").toLowerCase();
  if (!mimeType || !allowedMimes.includes(mimeType)) {
    return "File content does not match its extension";
  }

  if (existingNames.some((name) => name.toLowerCase() === file.name.toLowerCase())) {
    return "A file with this name already exists";
  }

  return null;
}

export function sanitizeFileName(fileName: string, fallback = "file"): string {
  const cleaned = fileName
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "");
  if (!cleaned) return fallback;
  return cleaned.slice(0, 120);
}

export function sanitizeReportName(name: string): string {
  return sanitizeFileName(name.replace(/\s+/g, "-"), "report");
}
