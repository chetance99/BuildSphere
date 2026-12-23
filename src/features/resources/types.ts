export interface Resource {
  id: string;
  name: string;
  types: string | null;
  units: string | null;
}

export interface ResourceStockRow {
  id: string;
  site_id: string;
  resource_id: string;
  type: string;
  unit: string;
  quantity: number;
  site_name: string;
  site_active: boolean;
}

export interface SiteOption {
  id: string;
  name: string;
  is_active: boolean;
}

export interface SaveResourceInput {
  id?: string;
  name: string;
  types: string;
  units: string;
}

export interface AddStockInput {
  resourceId: string;
  siteId: string;
  type: string;
  unit: string;
  quantity: number;
}

export interface TransferInput {
  resourceId: string;
  type: string;
  unit: string;
  fromSiteId: string;
  toSiteId: string;
  quantity: number;
}
