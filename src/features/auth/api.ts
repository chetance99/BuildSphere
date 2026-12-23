import { AppError } from "../../core/errors/toAppError";
import { supabase } from "../../core/lib/supabase";

interface AuthErrorLike {
  message?: string;
  code?: string;
  status?: number;
}

function friendlyAuthMessage(error: AuthErrorLike): string {
  const message = (error.message ?? "").toLowerCase();
  const code = (error.code ?? "").toLowerCase();

  if (
    code === "invalid_credentials" ||
    message.includes("invalid login credentials") ||
    message.includes("invalid credentials")
  ) {
    return "Incorrect email or password. Please try again.";
  }
  if (message.includes("email not confirmed")) {
    return "Please confirm your email address before signing in.";
  }
  if (
    error.status === 429 ||
    code.includes("rate_limit") ||
    message.includes("rate limit") ||
    message.includes("too many")
  ) {
    return "Too many sign-in attempts. Please wait a moment and try again.";
  }
  if (
    message.includes("failed to fetch") ||
    message.includes("network") ||
    message.includes("fetch failed")
  ) {
    return "Cannot reach the server. Check your internet connection and try again.";
  }
  if (error.status === 400) {
    return "Sign-in details were not accepted. Check your email and password.";
  }
  return error.message?.trim() || "Could not sign in. Please try again.";
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    throw new AppError(friendlyAuthMessage(error as AuthErrorLike), error.code);
  }
}
