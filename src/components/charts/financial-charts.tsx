"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";

export interface ChartPoint {
  label: string;
  value: number;
  secondary?: number;
}

const AXIS = {
  stroke: "#94a3b8",
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const;

const GRID = "#e9edf3";

function ChartTooltip({
  active,
  payload,
  label,
  formatter,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number; color?: string; dataKey?: string }[];
  label?: string | number;
  formatter?: (value: number, name: string) => string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 shadow-panel">
      {label !== undefined ? (
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
          {label}
        </p>
      ) : null}
      {payload.map((entry, index) => (
        <p
          key={index}
          className="flex items-center gap-2 text-[12.5px] font-medium text-body"
        >
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          {entry.name ? `${entry.name}: ` : ""}
          {formatter
            ? formatter(Number(entry.value ?? 0), entry.name ?? "")
            : Number(entry.value ?? 0).toLocaleString()}
        </p>
      ))}
    </div>
  );
}

export function AreaTrendChart({
  data,
  height = 260,
  currency = "USD",
  valueKey = "value",
  labelKey = "label",
  secondaryLabel = "Previous period",
}: {
  data: ChartPoint[];
  height?: number;
  currency?: string;
  valueKey?: string;
  labelKey?: string;
  secondaryLabel?: string;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="vcAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--vc-brand)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="var(--vc-brand)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey={labelKey} {...AXIS} />
          <YAxis
            {...AXIS}
            width={58}
            tickFormatter={(value: number) =>
              new Intl.NumberFormat("en-US", {
                notation: "compact",
                maximumFractionDigits: 1,
              }).format(value)
            }
          />
          <Tooltip
            content={<ChartTooltip />}
            cursor={{ stroke: "var(--vc-brand)", strokeWidth: 1, strokeDasharray: "3 3" }}
          />
          {data.some((point) => point.secondary !== undefined) ? (
            <Line
              type="monotone"
              dataKey="secondary"
              name={secondaryLabel}
              stroke="#94a3b8"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={false}
            />
          ) : null}
          <Area
            type="monotone"
            dataKey={valueKey}
            name="Activity"
            stroke="var(--vc-brand)"
            strokeWidth={2}
            fill="url(#vcAreaFill)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarTrendChart({
  data,
  height = 260,
  color = "var(--vc-brand)",
  valueKey = "value",
  labelKey = "label",
}: {
  data: ChartPoint[];
  height?: number;
  color?: string;
  valueKey?: string;
  labelKey?: string;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey={labelKey} {...AXIS} />
          <YAxis
            {...AXIS}
            width={58}
            tickFormatter={(value: number) =>
              new Intl.NumberFormat("en-US", {
                notation: "compact",
                maximumFractionDigits: 1,
              }).format(value)
            }
          />
          <Tooltip
            content={<ChartTooltip />}
            cursor={{ fill: "rgb(148 163 184 / 0.08)" }}
          />
          <Bar dataKey={valueKey} name="Activity" radius={[5, 5, 0, 0]} maxBarSize={36}>
            {data.map((entry, index) => (
              <Cell
                key={index}
                fill={entry.secondary !== undefined ? "var(--vc-accent)" : color}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LineTrendChart({
  data,
  height = 240,
  valueKey = "value",
  labelKey = "label",
}: {
  data: ChartPoint[];
  height?: number;
  valueKey?: string;
  labelKey?: string;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey={labelKey} {...AXIS} />
          <YAxis {...AXIS} width={58} />
          <Tooltip content={<ChartTooltip />} />
          <Line
            type="monotone"
            dataKey={valueKey}
            name="Activity"
            stroke="var(--vc-brand)"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

const DONUT_COLORS = [
  "var(--vc-brand)",
  "var(--vc-accent)",
  "#38bdf8",
  "#a78bfa",
  "#f472b6",
  "#94a3b8",
];

export function DonutChart({
  data,
  height = 220,
  centerLabel,
  centerValue,
}: {
  data: { label: string; value: number }[];
  height?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = data.reduce((sum, entry) => sum + Number(entry.value || 0), 0);

  return (
    <div className="relative w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="label"
            innerRadius="62%"
            outerRadius="88%"
            paddingAngle={2}
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell
                key={index}
                fill={DONUT_COLORS[index % DONUT_COLORS.length]}
              />
            ))}
          </Pie>
          <Tooltip
            content={
              <ChartTooltip
                formatter={(value) =>
                  `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value)} (${total ? Math.round((value / total) * 100) : 0}%)`
                }
              />
            }
          />
        </PieChart>
      </ResponsiveContainer>
      {centerValue ? (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-[20px] font-semibold tracking-tight text-body tabular">
            {centerValue}
          </p>
          {centerLabel ? (
            <p className="mt-0.5 text-[11px] uppercase tracking-[0.06em] text-muted">
              {centerLabel}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Compact sparkline used inside summary cards. */
export function Sparkline({
  data,
  className,
  color = "var(--vc-brand)",
}: {
  data: number[];
  className?: string;
  color?: string;
}) {
  if (!data.length) return null;
  const points = data.map((value, index) => ({ index, value }));

  return (
    <div className={cn("h-10 w-full", className)}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
