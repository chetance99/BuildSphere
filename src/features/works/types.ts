export {
  getWorkExpiryDate,
  getWorkStatus,
  WORK_STATUS_COLORS,
  WORK_STATUS_LABELS,
  type WorkStatus,
} from "../../core/utils/workStatus";

export interface WorkItem {
  id: string;
  work_name: string;
  tender_id: number | null;
  cost: number | null;
  applied_difference: number | null;
  final_amount: number | null;
  work_date: string | null;
  validity: number | null;
}

export interface WorkItemPayload {
  work_name: string;
  tender_id: number | null;
  cost: number | null;
  applied_difference: number | null;
  final_amount: number | null;
  work_date: string | null;
  validity: number | null;
}

export interface WorkResourceDbRow {
  id?: string;
  work_item_id?: string;
  resource_name: string | null;
  resource_type: string | null;
  resource_unit: string | null;
  quantity_used: number | null;
  resource_added_date?: string | null;
  created_at?: string | null;
}

export interface AggregatedResource {
  resource_name: string;
  resource_type: string;
  resource_unit: string;
  quantity: number;
}

export interface WorkResourceRow {
  id?: string;
  name: string;
  type: string;
  unit: string;
  quantity: string;
  resource_added_date: string;
}

export interface WorkFinanceDbRow {
  id?: string;
  submitted_bill: number | null;
  submitted_date: string | null;
  approved_bill: number | null;
  approved_date: string | null;
  pending_amount: number | null;
}

export interface BillRow {
  id?: string;
  submitted_bill: string;
  submitted_date: string;
  approved_bill: string;
  approved_date: string;
  pending_amount: string;
}

export interface WorkResourceMaster {
  id: string;
  name: string;
  types: string | null;
  units: string | null;
}

export interface WorkAttachment {
  id: string;
  work_item_id: string;
  storage_path: string;
  file_name: string;
  size_bytes: number;
  mime_type: string;
  created_at: string;
}

export interface SaveWorkInput {
  isNew: boolean;
  workId?: string;
  item: WorkItemPayload;
  resources: WorkResourceRow[];
  finances: BillRow[];
}
