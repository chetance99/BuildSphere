export const CHART_COLORS = [
  "#0f4866",
  "#6d3aa7",
  "#0ea5a4",
  "#d97706",
  "#dc2626",
  "#2563eb",
  "#db2777",
  "#65a30d",
  "#7c3aed",
  "#0891b2",
];

export function niceMax(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const exponent = Math.floor(Math.log10(value));
  const magnitude = 10 ** exponent;
  const fraction = value / magnitude;
  let niceFraction: number;
  if (fraction <= 1) niceFraction = 1;
  else if (fraction <= 2) niceFraction = 2;
  else if (fraction <= 5) niceFraction = 5;
  else niceFraction = 10;
  return niceFraction * magnitude;
}

export function truncateLabel(text: string, max = 18): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
