import { toCsv, type CsvValue } from "../../../core/utils/csv";
import { getResourcesForWorks, getWorkResources } from "../api";
import type { AggregatedResource, WorkItem, WorkResourceDbRow } from "../types";

export const WORK_REPORT_HEADERS = [
  "Work Name",
  "Tender ID",
  "Cost",
  "Final Amount",
  "Resource",
  "Type",
  "Quantity",
  "Unit",
];

export function aggregateResources(resources: WorkResourceDbRow[]): AggregatedResource[] {
  const map = new Map<string, AggregatedResource>();
  resources.forEach((resource) => {
    const name = resource.resource_name || "-";
    const type = resource.resource_type || "-";
    const unit = resource.resource_unit || "-";
    const key = `${name}|${type}|${unit}`;
    const quantity = Number(resource.quantity_used ?? 0);
    const existing = map.get(key);
    if (existing) {
      existing.quantity += quantity;
    } else {
      map.set(key, {
        resource_name: name,
        resource_type: type,
        resource_unit: unit,
        quantity,
      });
    }
  });
  return Array.from(map.values());
}

export function buildWorkCsvRows(
  work: WorkItem,
  resources: WorkResourceDbRow[]
): CsvValue[][] {
  const aggregated = aggregateResources(resources);
  const workColumns: CsvValue[] = [
    work.work_name,
    work.tender_id ?? "-",
    work.cost ?? "-",
    work.final_amount ?? "-",
  ];

  if (aggregated.length === 0) {
    return [[...workColumns, "-", "-", "-", "-"]];
  }

  return aggregated.map((resource, index) => [
    ...(index === 0 ? workColumns : ["", "", "", ""]),
    resource.resource_name,
    resource.resource_type,
    resource.quantity,
    resource.resource_unit,
  ]);
}

export async function buildWorkReportCsv(work: WorkItem): Promise<string> {
  const resources = await getWorkResources(work.id);
  const rows: CsvValue[][] = [WORK_REPORT_HEADERS, ...buildWorkCsvRows(work, resources)];
  return toCsv(rows);
}

export async function buildAllWorksReportCsv(works: WorkItem[]): Promise<string> {
  const rows: CsvValue[][] = [WORK_REPORT_HEADERS];
  const allResources = await getResourcesForWorks(works.map((work) => work.id));
  const resourcesByWork = new Map<string, WorkResourceDbRow[]>();
  allResources.forEach((resource) => {
    const workId = resource.work_item_id;
    if (!workId) return;
    const existing = resourcesByWork.get(workId);
    if (existing) existing.push(resource);
    else resourcesByWork.set(workId, [resource]);
  });

  for (const work of works) {
    rows.push(...buildWorkCsvRows(work, resourcesByWork.get(work.id) ?? []));
  }
  return toCsv(rows);
}
