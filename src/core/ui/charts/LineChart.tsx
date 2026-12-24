import { formatCompactNumber, formatIndianNumber } from "../../utils/format";
import { niceMax } from "./chartUtils";
import { useChartWidth } from "./useChartWidth";

export interface LineChartPoint {
  label: string;
  value: number;
}

interface LineChartProps {
  data: LineChartPoint[];
  color?: string;
  height?: number;
  formatValue?: (value: number) => string;
}

export function LineChart({
  data,
  color = "#0f4866",
  height = 260,
  formatValue = (value) => formatIndianNumber(value),
}: LineChartProps) {
  const { ref, width } = useChartWidth(520);
  const margin = { top: 16, right: 18, bottom: 36, left: 48 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;

  if (data.length === 0) return null;

  const maxValue = niceMax(data.reduce((max, point) => Math.max(max, point.value), 0));
  const ticks = 4;
  const stepX = data.length > 1 ? plotWidth / (data.length - 1) : 0;

  const points = data.map((point, index) => {
    const value = Number.isFinite(point.value) && point.value > 0 ? point.value : 0;
    return {
      ...point,
      x: margin.left + (data.length > 1 ? index * stepX : plotWidth / 2),
      y: margin.top + plotHeight - (value / maxValue) * plotHeight,
      value,
    };
  });

  const linePath = points.map((point) => `${point.x},${point.y}`).join(" ");
  const areaPath = `${margin.left},${margin.top + plotHeight} ${linePath} ${
    points[points.length - 1]?.x ?? margin.left
  },${margin.top + plotHeight}`;

  return (
    <div ref={ref} style={{ width: "100%", overflowX: "auto" }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        style={{ display: "block", maxWidth: "none" }}
        role="img"
        aria-label="Line chart"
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
            <text x={margin.left - 8} y={y + 3} textAnchor="end" fontSize={9} fill="#718096">
              {formatCompactNumber(value)}
            </text>
          </g>
        );
      })}

      <polygon points={areaPath} fill={color} opacity={0.08} />
      <polyline points={linePath} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" />

      {points.map((point, index) => (
        <g key={`${point.label}-${index}`}>
          <circle cx={point.x} cy={point.y} r={3.5} fill="white" stroke={color} strokeWidth={2}>
            <title>{`${point.label}: ${formatValue(point.value)}`}</title>
          </circle>
          <text
            x={point.x}
            y={height - 12}
            textAnchor="middle"
            fontSize={8.5}
            fill="#4a5568"
          >
            {point.label}
          </text>
        </g>
      ))}
      </svg>
    </div>
  );
}
