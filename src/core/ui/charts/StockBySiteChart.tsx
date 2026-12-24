import { formatIndianNumber } from "../../utils/format";
import { CHART_COLORS, truncateLabel } from "./chartUtils";
import { useChartWidth } from "./useChartWidth";

export interface StockChartResource {
  resource: string;
  total: number;
  bySite: { site: string; quantity: number }[];
}

interface StockBySiteChartProps {
  data: StockChartResource[];
}

export function StockBySiteChart({ data }: StockBySiteChartProps) {
  const siteNames: string[] = [];
  data.forEach((resource) => {
    resource.bySite.forEach((entry) => {
      if (!siteNames.includes(entry.site)) siteNames.push(entry.site);
    });
  });

  const siteColor = new Map<string, string>();
  siteNames.forEach((site, index) => {
    siteColor.set(site, CHART_COLORS[index % CHART_COLORS.length]);
  });

  const { ref, width } = useChartWidth(520);
  const maxTotal = Math.max(...data.map((item) => item.total), 1);
  const rowHeight = 46;
  const labelWidth = 150;
  const valueWidth = 60;
  const chartWidth = width - labelWidth - valueWidth - 12;
  const height = data.length * rowHeight + 16;

  return (
    <div ref={ref} style={{ width: "100%", overflowX: "auto" }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ display: "block", maxWidth: "none" }}
        role="img"
        aria-label="Stock by site chart"
      >
        {data.map((resource, rowIndex) => {
          const y = rowIndex * rowHeight + 12;
          let x = labelWidth;
          return (
            <g key={resource.resource}>
              <text
                x={labelWidth - 10}
                y={y + 16}
                textAnchor="end"
                fontSize={11}
                fill="#2d3748"
              >
                {truncateLabel(resource.resource, 20)}
              </text>
              <rect
                x={labelWidth}
                y={y}
                width={chartWidth}
                height={18}
                rx={3}
                fill="#f1f5f9"
              />
              {resource.bySite.map((entry) => {
                const segmentWidth = (entry.quantity / maxTotal) * chartWidth;
                const color = siteColor.get(entry.site) ?? CHART_COLORS[0];
                const rect = (
                  <rect
                    key={`${resource.resource}-${entry.site}`}
                    x={x}
                    y={y}
                    width={Math.max(segmentWidth, 0)}
                    height={18}
                    fill={color}
                  >
                    <title>{`${resource.resource} · ${entry.site}: ${formatIndianNumber(
                      entry.quantity
                    )}`}</title>
                  </rect>
                );
                x += segmentWidth;
                return rect;
              })}
              <text
                x={width - 4}
                y={y + 13}
                textAnchor="end"
                fontSize={10}
                fill="#4a5568"
              >
                {formatIndianNumber(resource.total)}
              </text>
            </g>
          );
        })}
      </svg>

      {siteNames.length > 0 ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "4px" }}>
          {siteNames.map((site) => (
            <div
              key={site}
              style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "#4a5568" }}
            >
              <span
                style={{
                  width: "10px",
                  height: "10px",
                  borderRadius: "2px",
                  background: siteColor.get(site),
                  display: "inline-block",
                }}
              />
              {site}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
