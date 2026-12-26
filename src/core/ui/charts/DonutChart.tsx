import { Cell, Label, Pie, PieChart } from "recharts";
import { formatIndianNumber } from "../../utils/format";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "../primitives/chart";
import { TooltipRow } from "./TooltipRow";

export interface DonutDatum {
  label: string;
  value: number;
  color: string;
}

/** A donut with its total in the middle and a legend that lists every value. */
export function DonutChart({ data }: { data: DonutDatum[] }) {
  const total = data.reduce((sum, item) => sum + Math.max(item.value, 0), 0);
  const config: ChartConfig = Object.fromEntries(
    data.map((item) => [item.label, { label: item.label, color: item.color }])
  );

  return (
    <div className="flex flex-col items-center justify-center gap-6 py-2 sm:flex-row">
      <ChartContainer config={config} className="aspect-square h-48">
        <PieChart accessibilityLayer>
          <ChartTooltip
            content={
              <ChartTooltipContent
                hideLabel
                formatter={(value, name, item) => (
                  <TooltipRow
                    color={(item.payload as DonutDatum).color}
                    name={String(name)}
                    value={formatIndianNumber(Number(value))}
                  />
                )}
              />
            }
          />
          <Pie
            data={data.filter((item) => item.value > 0)}
            dataKey="value"
            nameKey="label"
            innerRadius={58}
            outerRadius={84}
            stroke="var(--card)"
            strokeWidth={2}
            isAnimationActive={false}
          >
            {data
              .filter((item) => item.value > 0)
              .map((item) => (
                <Cell key={item.label} fill={item.color} />
              ))}
            <Label
              position="center"
              content={({ viewBox }) => {
                if (!viewBox || !("cx" in viewBox)) return null;
                const { cx, cy } = viewBox;
                return (
                  <text x={cx} y={cy} textAnchor="middle">
                    <tspan x={cx} y={cy} className="fill-foreground text-2xl font-semibold">
                      {formatIndianNumber(total)}
                    </tspan>
                    <tspan x={cx} y={(cy ?? 0) + 18} className="fill-muted-foreground text-xs">
                      Total
                    </tspan>
                  </text>
                );
              }}
            />
          </Pie>
        </PieChart>
      </ChartContainer>

      <ul className="flex w-full flex-col gap-2 sm:w-44">
        {data.map((item) => (
          <li key={item.label} className="flex items-center justify-between gap-4 text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span
                className="size-2.5 shrink-0 rounded-[2px]"
                style={{ background: item.color }}
              />
              {item.label}
            </span>
            <span className="font-semibold tabular-nums">{item.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
