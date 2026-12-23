import { AppError, toAppError } from "../../core/errors/toAppError";
import { supabase } from "../../core/lib/supabase";
import type {
  AddStockInput,
  Resource,
  ResourceStockRow,
  SaveResourceInput,
  SiteOption,
  TransferInput,
} from "./types";

interface RawStockRow {
  id: string;
  site_id: string;
  resource_id: string;
  type: string;
  unit: string;
  quantity: number;
  sites: { name: string; is_active: boolean } | { name: string; is_active: boolean }[] | null;
}

function mapDuplicateError(error: unknown): AppError {
  const appError = toAppError(error);
  if (
    appError.code === "23505" ||
    appError.message.toLowerCase().includes("duplicate key") ||
    appError.message.toLowerCase().includes("unique constraint")
  ) {
    return new AppError("Resource already exists", "23505");
  }
  return appError;
}

export async function listResources(): Promise<Resource[]> {
  const { data, error } = await supabase
    .from("resources")
    .select("id, name, types, units")
    .order("name");
  if (error) throw toAppError(error);
  return (data ?? []) as Resource[];
}

export async function getResource(id: string): Promise<Resource> {
  const { data, error } = await supabase
    .from("resources")
    .select("id, name, types, units")
    .eq("id", id)
    .single();
  if (error) throw toAppError(error);
  return data as Resource;
}

export async function isResourceReferenced(resourceName: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("work_resources")
    .select("id")
    .eq("resource_name", resourceName)
    .limit(1);
  if (error) throw toAppError(error);
  return (data ?? []).length > 0;
}

export async function saveResource(input: SaveResourceInput): Promise<Resource> {
  const payload = { name: input.name, types: input.types, units: input.units };
  if (input.id) {
    const { data, error } = await supabase
      .from("resources")
      .update(payload)
      .eq("id", input.id)
      .select("id, name, types, units")
      .single();
    if (error) throw mapDuplicateError(error);
    return data as Resource;
  }

  const { data, error } = await supabase
    .from("resources")
    .insert(payload)
    .select("id, name, types, units")
    .single();
  if (error) throw mapDuplicateError(error);
  return data as Resource;
}

export async function deleteResource(resource: Resource): Promise<void> {
  const { data: usedInWorks, error: workCheckError } = await supabase
    .from("work_resources")
    .select("id")
    .eq("resource_name", resource.name)
    .limit(1);
  if (workCheckError) throw toAppError(workCheckError);
  if ((usedInWorks ?? []).length > 0) {
    throw new AppError("This resource is already used and cannot be deleted.");
  }

  const { data: stockRows, error: stockCheckError } = await supabase
    .from("site_resources")
    .select("id")
    .eq("resource_id", resource.id)
    .limit(1);
  if (stockCheckError) throw toAppError(stockCheckError);
  if ((stockRows ?? []).length > 0) {
    throw new AppError(
      "This resource has stock assigned to a site and cannot be deleted."
    );
  }

  const { error } = await supabase.from("resources").delete().eq("id", resource.id);
  if (error) throw toAppError(error);
}

export async function getResourceStock(resourceId: string): Promise<ResourceStockRow[]> {
  const { data, error } = await supabase
    .from("site_resources")
    .select("id, site_id, resource_id, type, unit, quantity, sites(name, is_active)")
    .eq("resource_id", resourceId);
  if (error) throw toAppError(error);

  const rows = ((data ?? []) as unknown as RawStockRow[]).map((row) => {
    const site = Array.isArray(row.sites) ? row.sites[0] : row.sites;
    return {
      id: row.id,
      site_id: row.site_id,
      resource_id: row.resource_id,
      type: row.type ?? "",
      unit: row.unit ?? "",
      quantity: Number(row.quantity ?? 0),
      site_name: site?.name ?? "Unknown site",
      site_active: site?.is_active ?? false,
    };
  });

  return rows.sort((a, b) => {
    const siteCompare = a.site_name.localeCompare(b.site_name);
    if (siteCompare !== 0) return siteCompare;
    const typeCompare = a.type.localeCompare(b.type);
    if (typeCompare !== 0) return typeCompare;
    return a.unit.localeCompare(b.unit);
  });
}

export async function listSiteOptions(): Promise<SiteOption[]> {
  const { data, error } = await supabase
    .from("sites")
    .select("id, name, is_active")
    .order("name");
  if (error) throw toAppError(error);
  return (data ?? []) as SiteOption[];
}

export async function addStock(input: AddStockInput): Promise<void> {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    throw new AppError("Quantity must be greater than 0");
  }

  const { data: existing, error: existingError } = await supabase
    .from("site_resources")
    .select("id, quantity")
    .eq("site_id", input.siteId)
    .eq("resource_id", input.resourceId)
    .eq("type", input.type)
    .eq("unit", input.unit)
    .maybeSingle();
  if (existingError) throw toAppError(existingError);

  if (existing) {
    const current = existing as { id: string; quantity: number };
    const nextQuantity = Number(current.quantity ?? 0) + input.quantity;
    const { error } = await supabase
      .from("site_resources")
      .update({ quantity: nextQuantity })
      .eq("id", current.id);
    if (error) throw toAppError(error);
    return;
  }

  const { error } = await supabase.from("site_resources").insert({
    site_id: input.siteId,
    resource_id: input.resourceId,
    type: input.type,
    unit: input.unit,
    quantity: input.quantity,
  });
  if (error) throw toAppError(error);
}

export async function transferResource(input: TransferInput): Promise<void> {
  const { error } = await supabase.rpc("transfer_resource", {
    p_resource_id: input.resourceId,
    p_type: input.type,
    p_unit: input.unit,
    p_from_site: input.fromSiteId,
    p_to_site: input.toSiteId,
    p_quantity: input.quantity,
  });
  if (error) throw toAppError(error);
}
