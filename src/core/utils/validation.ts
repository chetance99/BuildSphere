export type FieldErrors<T extends string = string> = Partial<Record<T, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+ -]{7,15}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export function isValidPhone(value: string): boolean {
  return PHONE_PATTERN.test(value.trim());
}

export function validateRequired(value: string, label: string): string | undefined {
  return value.trim() ? undefined : `${label} is required`;
}

export function validatePositiveNumber(
  value: string | number | null | undefined,
  label: string
): string | undefined {
  if (value === null || value === undefined || String(value).trim() === "") {
    return `${label} is required`;
  }
  const num = Number(value);
  if (!Number.isFinite(num)) return `${label} must be a number`;
  if (num <= 0) return `${label} must be greater than 0`;
  return undefined;
}

export function validateNonNegativeNumber(
  value: string | number | null | undefined,
  label: string
): string | undefined {
  if (value === null || value === undefined || String(value).trim() === "") {
    return `${label} is required`;
  }
  const num = Number(value);
  if (!Number.isFinite(num)) return `${label} must be a number`;
  if (num < 0) return `${label} cannot be negative`;
  return undefined;
}

export function validateSignIn(email: string, password: string): {
  email?: string;
  password?: string;
} {
  const errors: { email?: string; password?: string } = {};
  if (!email.trim()) errors.email = "Email is required";
  else if (!isValidEmail(email)) errors.email = "Enter a valid email address";
  if (!password) errors.password = "Password is required";
  return errors;
}

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some((value) => Boolean(value));
}
