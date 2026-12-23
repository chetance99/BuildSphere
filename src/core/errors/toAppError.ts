export class AppError extends Error {
  code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = "AppError";
    this.code = code;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function toAppError(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof Error) {
    return new AppError(error.message || fallback);
  }
  if (isRecord(error)) {
    const message =
      (typeof error.message === "string" && error.message) ||
      (typeof error.error_description === "string" && error.error_description) ||
      (typeof error.msg === "string" && error.msg) ||
      fallback;
    const code = typeof error.code === "string" ? error.code : undefined;
    return new AppError(message, code);
  }
  if (typeof error === "string" && error.trim()) {
    return new AppError(error);
  }
  return new AppError(fallback);
}

export function getErrorMessage(error: unknown, fallback?: string): string {
  return toAppError(error, fallback).message;
}
