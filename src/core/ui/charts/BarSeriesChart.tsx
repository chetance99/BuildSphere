import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { formatCompactNumber, formatIndianNumber } from "../../utils/format";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "../primitives/chart";
import { ChartData } from "./ChartData";
import { TooltipRow } from "./TooltipRow";

export interface BarDatum {
  label: string;
  values: number[];
}

export interface BarSeries {
  name: string;
  color: string;
}

interface BarSeriesChartProps {
  data: BarDatum[];
  series: BarSeries[];
  /** Stack the series into one bar per label instead of placing them side by side. */
  stacked?: boolean;
  formatValue?: (value: number) => string;
}

export function BarSeriesChart({
  data,
  series,
  stacked = false,
  formatValue = (value) => formatIndianNumber(value),
}: BarSeriesChartProps) {
  if (data.length === 0) return null;

  const keys = series.map((_, index) => `s${index}`);
  const config: ChartConfig = Object.fromEntries(
    series.map((entry, index) => [keys[index], { label: entry.name, color: entry.color }])
  );
  const rows = data.map((item) => ({
    label: item.label,
    ...Object.fromEntries(keys.map((key, index) => [key, item.values[index] ?? 0])),
  }));

  return (
    <div>
      <ChartContainer config={config} className="aspect-auto h-64 w-full">
        <BarChart data={rows} barGap={2} margin={{ left: 0, right: 4, top: 8 }} accessibilityLayer>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={8} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={42}
            allowDecimals={false}
            tickFormatter={(value: number) => formatCompactNumber(value)}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value, key) => (
                  <TooltipRow
                    color={`var(--color-${key})`}
                    name={String(config[String(key)]?.label ?? key)}
                    value={formatValue(Number(value))}
                  />
                )}
              />
            }
          />
          <ChartLegend content={<ChartLegendContent className="flex-wrap" />} />
          {keys.map((key, index) => (
            <Bar
              key={key}
              dataKey={key}
              stackId={stacked ? "stack" : undefined}
              fill={`var(--color-${key})`}
              stroke="var(--card)"
              strokeWidth={stacked ? 1 : 0}
              maxBarSize={24}
              radius={!stacked || index === keys.length - 1 ? [4, 4, 0, 0] : 0}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ChartContainer>
      <ChartData
        columns={["Period", ...series.map((entry) => entry.name)]}
        rows={data.map((item) => [
          item.label,
          ...series.map((_, index) => formatValue(item.values[index] ?? 0)),
        ])}
      />
    </div>
  );
}
