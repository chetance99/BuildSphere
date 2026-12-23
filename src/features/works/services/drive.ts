import { env } from "../../../core/config/env";
import { AppError, toAppError } from "../../../core/errors/toAppError";

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (options?: { prompt?: string }) => void;
}

interface GoogleAccounts {
  oauth2?: {
    initTokenClient: (config: {
      client_id: string;
      scope: string;
      callback: (response: GoogleTokenResponse) => void;
    }) => GoogleTokenClient;
  };
}

interface GoogleGlobal {
  accounts?: GoogleAccounts;
}

interface DriveFile {
  id: string;
  name?: string;
}

interface DriveListResponse {
  files?: DriveFile[];
}

interface DriveErrorResponse {
  error?: { message?: string };
}

const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";

function parseDriveError(value: unknown, fallback: string): string {
  if (typeof value === "object" && value !== null) {
    const record = value as DriveErrorResponse;
    if (typeof record.error?.message === "string" && record.error.message) {
      return record.error.message;
    }
  }
  return fallback;
}

/**
 * Uploads a CSV Blob to Google Drive, overwriting an existing file with the same name.
 * Returns the uploaded file's name on success.
 */
export async function uploadToDrive(csvBlob: Blob, fileName: string): Promise<string> {
  if (!env.googleClientId) {
    throw new AppError(
      "Google Drive sync is not configured. Set VITE_GOOGLE_CLIENT_ID to enable it."
    );
  }

  const googleAuth = (globalThis as unknown as { google?: GoogleGlobal }).google?.accounts?.oauth2;
  if (!googleAuth) {
    throw new AppError(
      "Google sign-in is not available yet. Check your connection and try again."
    );
  }

  return new Promise<string>((resolve, reject) => {
    const tokenClient = googleAuth.initTokenClient({
      client_id: env.googleClientId,
      scope: DRIVE_SCOPE,
      callback: (tokenResponse) => {
        if (tokenResponse.error) {
          reject(new AppError(`Google sign-in failed: ${tokenResponse.error}`));
          return;
        }
        const accessToken = tokenResponse.access_token;
        if (!accessToken) {
          reject(new AppError("Google did not return an access token."));
          return;
        }

        void (async () => {
          try {
            const searchUrl = `https://www.googleapis.com/drive/v3/files?q=name%3D%22${encodeURIComponent(
              fileName
            )}%22+and+trashed%3Dfalse&fields=files(id%2Cname)`;
            const searchRes = await fetch(searchUrl, {
              headers: { Authorization: `Bearer ${accessToken}` },
            });
            if (!searchRes.ok) {
              let payload: unknown = null;
              try {
                payload = await searchRes.json();
              } catch {
                payload = null;
              }
              reject(new AppError(parseDriveError(payload, "Could not search Google Drive")));
              return;
            }
            const searchData = (await searchRes.json()) as DriveListResponse;
            const existingFile = searchData.files?.[0];

            const metadata = { name: fileName, mimeType: "text/csv" };
            const form = new FormData();
            form.append(
              "metadata",
              new Blob([JSON.stringify(metadata)], { type: "application/json" })
            );
            form.append("file", csvBlob);

            const uploadUrl = existingFile
              ? `https://www.googleapis.com/upload/drive/v3/files/${existingFile.id}?uploadType=multipart`
              : "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart";
            const method = existingFile ? "PATCH" : "POST";

            const uploadRes = await fetch(uploadUrl, {
              method,
              headers: { Authorization: `Bearer ${accessToken}` },
              body: form,
            });

            if (!uploadRes.ok) {
              let payload: unknown = null;
              try {
                payload = await uploadRes.json();
              } catch {
                payload = null;
              }
              reject(new AppError(parseDriveError(payload, "Drive upload failed")));
              return;
            }

            resolve(fileName);
          } catch (error) {
            reject(toAppError(error, "Drive upload failed"));
          }
        })();
      },
    });

    tokenClient.requestAccessToken({ prompt: "" });
  });
}
