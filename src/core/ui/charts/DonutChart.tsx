import { formatIndianNumber } from "../../utils/format";

export interface DonutDatum {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  data: DonutDatum[];
  size?: number;
}

export function DonutChart({ data, size = 190 }: DonutChartProps) {
  const total = data.reduce((sum, item) => sum + (item.value > 0 ? item.value : 0), 0);
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role="img"
      aria-label="Donut chart"
    >
      <circle
        cx={100}
        cy={100}
        r={radius}
        fill="none"
        stroke="#edf2f7"
        strokeWidth={26}
      />
      {total > 0
        ? data.map((item) => {
            const value = item.value > 0 ? item.value : 0;
            if (value === 0) return null;
            const fraction = value / total;
            const dash = fraction * circumference;
            const segment = (
              <circle
                key={item.label}
                cx={100}
                cy={100}
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth={26}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 100 100)"
              >
                <title>{`${item.label}: ${formatIndianNumber(value)}`}</title>
              </circle>
            );
            offset += dash;
            return segment;
          })
        : null}
      <text x={100} y={96} textAnchor="middle" fontSize={22} fontWeight={700} fill="#1a202c">
        {formatIndianNumber(total)}
      </text>
      <text x={100} y={115} textAnchor="middle" fontSize={10} fill="#718096">
        Total
      </text>
    </svg>
  );
}
