import { formatCompactNumber, formatIndianNumber } from "../../utils/format";
import { niceMax } from "./chartUtils";
import { useChartWidth } from "./useChartWidth";

export interface GroupedBarDatum {
  label: string;
  values: number[];
}

export interface GroupedBarSeries {
  name: string;
  color: string;
}

interface GroupedBarChartProps {
  data: GroupedBarDatum[];
  series: GroupedBarSeries[];
  height?: number;
  formatValue?: (value: number) => string;
}

export function GroupedBarChart({
  data,
  series,
  height = 260,
  formatValue = (value) => formatIndianNumber(value),
}: GroupedBarChartProps) {
  const { ref, width } = useChartWidth(560);
  const margin = { top: 16, right: 14, bottom: 40, left: 54 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;

  const maxValue = niceMax(
    data.reduce((max, item) => Math.max(max, ...item.values, 0), 0)
  );
  const ticks = 4;

  if (data.length === 0) return null;

  const groupWidth = plotWidth / data.length;
  const barGap = 2;
  const seriesCount = Math.max(series.length, 1);
  const groupInnerWidth = groupWidth * 0.68;
  const barWidth = Math.max(2, (groupInnerWidth - barGap * (seriesCount - 1)) / seriesCount);

  return (
    <div ref={ref} style={{ width: "100%", overflowX: "auto" }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ display: "block", maxWidth: "none" }}
        role="img"
        aria-label="Grouped bar chart"
      >
        {Array.from({ length: ticks + 1 }, (_, index) => {
          const value = (maxValue / ticks) * index;
          const y = margin.top + plotHeight - (plotHeight * index) / ticks;
          return (
            <g key={index}>
              <line
                x1={margin.left}
                x2={width - margin.right}
                y1={y}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth={1}
              />
              <text
                x={margin.left - 8}
                y={y + 3}
                textAnchor="end"
                fontSize={9}
                fill="#718096"
              >
                {formatCompactNumber(value)}
              </text>
            </g>
          );
        })}

        {data.map((item, groupIndex) => {
          const groupX = margin.left + groupIndex * groupWidth;
          const innerX = groupX + (groupWidth - groupInnerWidth) / 2;
          return (
            <g key={`${item.label}-${groupIndex}`}>
              {series.map((entry, seriesIndex) => {
                const rawValue = item.values[seriesIndex] ?? 0;
                const value = Number.isFinite(rawValue) && rawValue > 0 ? rawValue : 0;
                const barHeight = (value / maxValue) * plotHeight;
                const x = innerX + seriesIndex * (barWidth + barGap);
                const y = margin.top + plotHeight - barHeight;
                return (
                  <rect
                    key={entry.name}
                    x={x}
                    y={y}
                    width={barWidth}
                    height={Math.max(barHeight, 0)}
                    fill={entry.color}
                    rx={1.5}
                  >
                    <title>{`${item.label} · ${entry.name}: ${formatValue(value)}`}</title>
                  </rect>
                );
              })}
              <text
                x={groupX + groupWidth / 2}
                y={height - 14}
                textAnchor="middle"
                fontSize={9}
                fill="#4a5568"
              >
                {item.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "4px" }}>
        {series.map((entry) => (
          <div
            key={entry.name}
            style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "#4a5568" }}
          >
            <span
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "2px",
                background: entry.color,
                display: "inline-block",
              }}
            />
            {entry.name}
          </div>
        ))}
      </div>
    </div>
  );
}
