import { AppError, toAppError } from "../../core/errors/toAppError";
import { supabase } from "../../core/lib/supabase";
import type { SaveSiteInput, Site } from "./types";

interface RawSite {
  id: string;
  name: string;
  location: string | null;
  is_active: boolean;
  created_at: string;
}

function mapSiteError(error: unknown): AppError {
  const appError = toAppError(error, "Could not save site.");
  if (
    appError.code === "23505" ||
    appError.message.toLowerCase().includes("duplicate key") ||
    appError.message.toLowerCase().includes("unique constraint")
  ) {
    return new AppError("Site already exists", "23505");
  }
  return appError;
}

export async function listSitesWithCounts(): Promise<Site[]> {
  const [sitesResult, labourersResult] = await Promise.all([
    supabase
      .from("sites")
      .select("id, name, location, is_active, created_at")
      .order("name"),
    supabase.from("labourers").select("site_id"),
  ]);

  if (sitesResult.error) throw toAppError(sitesResult.error);
  if (labourersResult.error) throw toAppError(labourersResult.error);

  const counts = new Map<string, number>();
  ((labourersResult.data ?? []) as { site_id: string | null }[]).forEach((row) => {
    if (!row.site_id) return;
    counts.set(row.site_id, (counts.get(row.site_id) ?? 0) + 1);
  });

  return ((sitesResult.data ?? []) as RawSite[]).map((site) => ({
    ...site,
    location: site.location ?? null,
    labourer_count: counts.get(site.id) ?? 0,
  }));
}

export async function saveSite(input: SaveSiteInput): Promise<Site> {
  const name = input.name.trim();
  if (!name) throw new AppError("Site name is required");

  const payload = {
    name,
    location: input.location.trim() ? input.location.trim() : null,
    is_active: input.is_active,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from("sites")
      .update(payload)
      .eq("id", input.id)
      .select("id, name, location, is_active, created_at")
      .single();
    if (error) throw mapSiteError(error);
    return { ...(data as RawSite), labourer_count: 0 };
  }

  const { data, error } = await supabase
    .from("sites")
    .insert(payload)
    .select("id, name, location, is_active, created_at")
    .single();
  if (error) throw mapSiteError(error);
  return { ...(data as RawSite), labourer_count: 0 };
}
