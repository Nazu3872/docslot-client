"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { APPOINTMENT_STATUS_META, formatMoney, monthLabel, monthShort } from "@/lib/format";
import type { AppointmentStatus } from "@/lib/types";

const AXIS_TICK = { fill: "#687873", fontSize: 11.5, fontWeight: 600 };
const GRID_STROKE = "#ece5d8";

type TooltipPayload = { name?: string; value?: number | string; payload?: Record<string, unknown> };

function ChartTooltip({
  active,
  payload,
  label,
  money = false,
  suffix = "",
}: {
  active?: boolean;
  payload?: readonly TooltipPayload[];
  label?: string | number;
  money?: boolean;
  suffix?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const value = Number(item?.value || 0);
  return (
    <div className="rounded-2xl border border-line bg-white px-3.5 py-2.5 shadow-lift">
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">{label}</p>
      <p className="mt-1 font-display text-lg font-semibold text-ink">
        {money ? formatMoney(value) : `${value.toLocaleString()}${suffix}`}
      </p>
      {typeof item?.payload?.count === "number" && money ? (
        <p className="mt-0.5 text-[11.5px] text-muted">
          {item.payload.count} payment{item.payload.count === 1 ? "" : "s"}
        </p>
      ) : null}
    </div>
  );
}

/* ───────────── Monthly revenue / earnings bars ───────────── */

export function RevenueBars({
  data,
  title = "Monthly earnings",
  subtitle = "Verified payments received over the last 6 months",
}: {
  data: { month: string; amount: number; count?: number }[];
  title?: string;
  subtitle?: string;
}) {
  const total = data.reduce((sum, d) => sum + d.amount, 0);
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-[20px] font-semibold text-ink">{title}</h2>
          <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
        </div>
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700">Last 6 months</span>
      </div>
      {total === 0 ? (
        <div className="mt-5 flex h-[250px] flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-line bg-cream/50 px-6 text-center">
          <p className="text-sm font-semibold text-ink">No verified payments yet</p>
          <p className="text-xs leading-relaxed text-muted">This chart fills in as patients pay for their visits.</p>
        </div>
      ) : (
      <div className="mt-5 h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, left: -14, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="4 6" />
            <XAxis dataKey="month" tickFormatter={monthShort} tickLine={false} axisLine={false} tick={AXIS_TICK} dy={8} />
            <YAxis
              tickFormatter={(v: number) => `$${v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : v}`}
              tickLine={false}
              axisLine={false}
              tick={AXIS_TICK}
              width={52}
            />
            <Tooltip
              cursor={{ fill: "rgba(11, 93, 84, 0.06)", radius: 12 }}
              content={({ active, payload, label }) => (
                <ChartTooltip
                  active={active}
                  payload={payload as unknown as readonly TooltipPayload[] | undefined}
                  label={typeof label === "string" ? monthLabel(label) : label}
                  money
                />
              )}
            />
            <Bar dataKey="amount" name="Revenue" fill="#0b5d54" radius={[10, 10, 4, 4]} maxBarSize={44} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      )}
    </section>
  );
}

/* ───────────── Monthly appointments area chart ───────────── */

export function AppointmentsArea({ data }: { data: { month: string; count: number }[] }) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-[20px] font-semibold text-ink">Booking volume</h2>
          <p className="mt-0.5 text-xs text-muted">Appointments created per month</p>
        </div>
        <span className="rounded-full bg-coral-50 px-2.5 py-1 text-[11px] font-bold text-coral-700">Last 6 months</span>
      </div>
      {total === 0 ? (
        <div className="mt-5 flex h-[230px] flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-line bg-cream/50 px-6 text-center">
          <p className="text-sm font-semibold text-ink">No bookings in the last 6 months</p>
          <p className="text-xs leading-relaxed text-muted">New appointments will show up here as they are created.</p>
        </div>
      ) : (
      <div className="mt-5 h-[230px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 6, left: -22, bottom: 0 }}>
            <defs>
              <linearGradient id="docslotArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ee6a45" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#ee6a45" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="4 6" />
            <XAxis dataKey="month" tickFormatter={monthShort} tickLine={false} axisLine={false} tick={AXIS_TICK} dy={8} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS_TICK} width={44} />
            <Tooltip
              cursor={{ stroke: "#ee6a45", strokeWidth: 1.5, strokeDasharray: "4 4" }}
              content={({ active, payload, label }) => (
                <ChartTooltip
                  active={active}
                  payload={payload as unknown as readonly TooltipPayload[] | undefined}
                  label={typeof label === "string" ? monthLabel(label) : label}
                  suffix=" appointments"
                />
              )}
            />
            <Area
              type="monotone"
              dataKey="count"
              name="Appointments"
              stroke="#ee6a45"
              strokeWidth={2.5}
              fill="url(#docslotArea)"
              dot={{ r: 3.5, fill: "#fff", stroke: "#ee6a45", strokeWidth: 2.5 }}
              activeDot={{ r: 5, fill: "#ee6a45", stroke: "#fff", strokeWidth: 2.5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      )}
    </section>
  );
}

/* ───────────── Appointment status donut ───────────── */

const STATUS_COLORS: Record<string, string> = {
  PENDING: "#f59e0b",
  PAID: "#0ea5e9",
  CONFIRMED: "#10b981",
  COMPLETED: "#0b5d54",
  CANCELLED: "#ef4444",
  DECLINED: "#fb7185",
};

export function StatusDonut({
  data,
  title = "Appointment statuses",
  subtitle = "Share of visits in each stage",
}: {
  data: { status: string; count: number }[];
  title?: string;
  subtitle?: string;
}) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  return (
    <section className="card p-5 sm:p-6">
      <div>
        <h2 className="font-display text-[20px] font-semibold text-ink">{title}</h2>
        <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
      </div>

      {total === 0 ? (
        <div className="flex h-[240px] items-center justify-center text-sm text-muted">No appointment data yet.</div>
      ) : (
        <div className="mt-4 grid items-center gap-4 sm:grid-cols-[180px_1fr]">
          <div className="relative mx-auto h-[180px] w-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="count"
                  nameKey="status"
                  innerRadius={58}
                  outerRadius={84}
                  paddingAngle={3}
                  stroke="none"
                  cornerRadius={6}
                >
                  {data.map((entry) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || "#94a3b8"} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const p = payload[0];
                    const status = String(p.name || "");
                    const meta = APPOINTMENT_STATUS_META[status as AppointmentStatus];
                    return (
                      <div className="rounded-2xl border border-line bg-white px-3.5 py-2.5 shadow-lift">
                        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                          {meta?.short || status}
                        </p>
                        <p className="mt-1 font-display text-lg font-semibold text-ink">
                          {Number(p.value || 0)} visit{Number(p.value || 0) === 1 ? "" : "s"}
                        </p>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-[26px] font-semibold leading-none text-ink">{total}</span>
              <span className="mt-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">Total</span>
            </div>
          </div>

          <ul className="grid gap-2 sm:grid-cols-1">
            {data
              .slice()
              .sort((a, b) => b.count - a.count)
              .map((d) => {
                const meta = APPOINTMENT_STATUS_META[d.status as AppointmentStatus];
                const pct = total > 0 ? Math.round((d.count / total) * 100) : 0;
                return (
                  <li key={d.status} className="flex items-center justify-between gap-3 rounded-xl bg-cream/70 px-3 py-2">
                    <span className="inline-flex min-w-0 items-center gap-2 text-[12.5px] font-semibold text-ink-soft">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: STATUS_COLORS[d.status] || "#94a3b8" }}
                      />
                      <span className="truncate">{meta?.short || d.status}</span>
                    </span>
                    <span className="shrink-0 text-[12px] font-bold text-ink">
                      {d.count} <span className="font-medium text-muted">· {pct}%</span>
                    </span>
                  </li>
                );
              })}
          </ul>
        </div>
      )}
    </section>
  );
}

/* ───────────── Specialization distribution ───────────── */

const BAR_TONES = ["#0b5d54", "#166a5f", "#2b8276", "#4f9d90", "#84bdb3", "#ee6a45", "#f27f5e", "#f7a084"];

export function SpecializationBars({ data }: { data: { name: string; count: number }[] }) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <section className="card p-5 sm:p-6">
      <div>
        <h2 className="font-display text-[20px] font-semibold text-ink">Doctors by specialty</h2>
        <p className="mt-0.5 text-xs text-muted">How the care team is distributed</p>
      </div>
      {data.length === 0 ? (
        <div className="flex h-[200px] items-center justify-center text-sm text-muted">No doctors yet.</div>
      ) : (
        <ul className="mt-5 space-y-4">
          {data.map((d, i) => (
            <li key={d.name}>
              <div className="flex items-center justify-between gap-3 text-[13px]">
                <span className="font-semibold text-ink-soft">{d.name}</span>
                <span className="font-bold text-ink">
                  {d.count}
                  <span className="ml-1.5 font-medium text-muted">
                    {total > 0 ? `${Math.round((d.count / total) * 100)}%` : ""}
                  </span>
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-cream-deep">
                <div
                  className="h-full rounded-full transition-[width] duration-700"
                  style={{ width: `${Math.max(6, (d.count / max) * 100)}%`, backgroundColor: BAR_TONES[i % BAR_TONES.length] }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
