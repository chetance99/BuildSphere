import { Bar, BarChart, XAxis, YAxis } from "recharts";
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

export interface StockChartResource {
  resource: string;
  total: number;
  bySite: { site: string; quantity: number }[];
}

// Categorical hues in a fixed, colour-blind-checked order.
const SITE_COLORS = [
  "#257de0",
  "#f47230",
  "#00b894",
  "#f2a600",
  "#ee7fac",
  "#008a17",
  "#6a4ce2",
  "#ec4647",
];
const OTHER_COLOR = "#94a3b8";

const truncate = (value: string) => (value.length > 16 ? `${value.slice(0, 15)}…` : value);

export function StockBySiteChart({ data }: { data: StockChartResource[] }) {
  const allSites = [...new Set(data.flatMap((item) => item.bySite.map((entry) => entry.site)))];
  // Never reuse a hue: past eight sites, the rest are grouped as "Other".
  const named = allSites.length > SITE_COLORS.length ? allSites.slice(0, 7) : allSites;
  const hasOther = named.length < allSites.length;
  const series = [
    ...named.map((site, index) => ({ name: site, color: SITE_COLORS[index] })),
    ...(hasOther ? [{ name: "Other sites", color: OTHER_COLOR }] : []),
  ];

  const valueFor = (item: StockChartResource, seriesIndex: number) =>
    item.bySite
      .filter((entry) =>
        seriesIndex < named.length ? entry.site === named[seriesIndex] : !named.includes(entry.site)
      )
      .reduce((sum, entry) => sum + entry.quantity, 0);

  const config: ChartConfig = Object.fromEntries(
    series.map((entry, index) => [`s${index}`, { label: entry.name, color: entry.color }])
  );
  const rows = data.map((item) => ({
    resource: item.resource,
    ...Object.fromEntries(series.map((_, index) => [`s${index}`, valueFor(item, index)])),
  }));

  return (
    <div>
      <ChartContainer
        config={config}
        className="aspect-auto w-full"
        style={{ height: data.length * 40 + 90 }}
      >
        <BarChart data={rows} layout="vertical" margin={{ left: 0, right: 12 }} accessibilityLayer>
          <XAxis
            type="number"
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => formatCompactNumber(value)}
          />
          <YAxis
            type="category"
            dataKey="resource"
            width={110}
            tickLine={false}
            axisLine={false}
            tickFormatter={truncate}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value, key) =>
                  Number(value) > 0 ? (
                    <TooltipRow
                      color={`var(--color-${key})`}
                      name={String(config[String(key)]?.label ?? key)}
                      value={formatIndianNumber(Number(value))}
                    />
                  ) : null
                }
              />
            }
          />
          <ChartLegend content={<ChartLegendContent className="flex-wrap" />} />
          {series.map((entry, index) => (
            <Bar
              key={entry.name}
              dataKey={`s${index}`}
              stackId="stock"
              fill={`var(--color-s${index})`}
              stroke="var(--card)"
              strokeWidth={1}
              maxBarSize={20}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ChartContainer>
      <ChartData
        columns={["Resource", ...series.map((entry) => entry.name), "Total"]}
        rows={data.map((item) => [
          item.resource,
          ...series.map((_, index) => formatIndianNumber(valueFor(item, index))),
          formatIndianNumber(item.total),
        ])}
      />
    </div>
  );
}
