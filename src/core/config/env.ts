export interface EnvConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  googleClientId: string;
}

function requireValue(value: string | undefined, name: string): string {
  if (!value || !value.trim()) {
    throw new Error(
      `Missing environment variable ${name}. Copy .env.example to .env and fill in the required values.`
    );
  }
  return value.trim();
}

function readEnv(): EnvConfig {
  return {
    supabaseUrl: requireValue(
      import.meta.env.VITE_SUPABASE_URL as string | undefined,
      "VITE_SUPABASE_URL"
    ),
    supabaseAnonKey: requireValue(
      import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined,
      "VITE_SUPABASE_ANON_KEY"
    ),
    googleClientId:
      (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? "",
  };
}

export const env: EnvConfig = readEnv();
