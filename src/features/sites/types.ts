export interface Site {
  id: string;
  name: string;
  location: string | null;
  is_active: boolean;
  created_at: string;
  labourer_count: number;
}

export interface SaveSiteInput {
  id?: string;
  name: string;
  location: string;
  is_active: boolean;
}
