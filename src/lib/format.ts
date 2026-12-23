import type { AppointmentStatus, UserRole } from "./types";

export function doctorName(name?: string | null): string {
  const clean = (name || "").trim();
  if (!clean) return "Doctor";
  return /^dr\.?\s/i.test(clean) ? clean : `Dr. ${clean}`;
}

export function initials(name?: string | null): string {
  const clean = (name || "").replace(/^dr\.?\s+/i, "").trim();
  if (!clean) return "?";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function firstName(name?: string | null): string {
  return (name || "").replace(/^dr\.?\s+/i, "").trim().split(/\s+/)[0] || "there";
}

export function formatMoney(amount?: number | null): string {
  const value = Number(amount || 0);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatMoneyExact(amount?: number | null): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(
    Number(amount || 0)
  );
}

/** Formats a YYYY-MM-DD date string without timezone surprises. */
export function parseDateStr(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00Z`);
}

export function formatDate(
  dateStr?: string | null,
  opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short", year: "numeric" }
): string {
  if (!dateStr) return "—";
  const d = dateStr.length === 10 ? parseDateStr(dateStr) : new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: dateStr.length === 10 ? "UTC" : undefined }).format(d);
}

export function formatDayNumber(dateStr: string): string {
  return formatDate(dateStr, { day: "2-digit" });
}

export function formatWeekdayShort(dateStr: string): string {
  return formatDate(dateStr, { weekday: "short" });
}

export function formatMonthShort(dateStr: string): string {
  return formatDate(dateStr, { month: "short" });
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

export function formatTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).format(d);
}

export function dhakaToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function addDays(dateStr: string, days: number): string {
  const d = parseDateStr(dateStr);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function relativeDayLabel(dateStr: string, todayStr?: string): string {
  const today = todayStr || dhakaToday();
  if (dateStr === today) return "Today";
  const t = parseDateStr(today).getTime();
  const d = parseDateStr(dateStr).getTime();
  const diff = Math.round((d - t) / 86400000);
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 1 && diff < 7) return formatDate(dateStr, { weekday: "long" });
  return formatDate(dateStr, { day: "numeric", month: "short" });
}

export function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Intl.DateTimeFormat("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));
}

export function monthShort(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));
}

export const APPOINTMENT_STATUS_META: Record<
  AppointmentStatus,
  { label: string; short: string; className: string; dot: string }
> = {
  PENDING: {
    label: "Pending payment",
    short: "Pending payment",
    className: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  PAID: {
    label: "Awaiting doctor confirmation",
    short: "Awaiting confirmation",
    className: "bg-sky-50 text-sky-800 border-sky-200",
    dot: "bg-sky-500",
  },
  CONFIRMED: {
    label: "Confirmed",
    short: "Confirmed",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dot: "bg-emerald-500",
  },
  COMPLETED: {
    label: "Completed",
    short: "Completed",
    className: "bg-brand-50 text-brand-800 border-brand-200",
    dot: "bg-brand-600",
  },
  CANCELLED: {
    label: "Cancelled",
    short: "Cancelled",
    className: "bg-red-50 text-red-700 border-red-200",
    dot: "bg-red-500",
  },
  DECLINED: {
    label: "Declined by doctor",
    short: "Declined",
    className: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-500",
  },
};

export const PAYMENT_STATUS_META: Record<string, { label: string; className: string; dot: string }> = {
  UNPAID: { label: "Unpaid", className: "bg-amber-50 text-amber-800 border-amber-200", dot: "bg-amber-500" },
  PAID: { label: "Paid", className: "bg-emerald-50 text-emerald-800 border-emerald-200", dot: "bg-emerald-500" },
  FAILED: { label: "Failed", className: "bg-red-50 text-red-700 border-red-200", dot: "bg-red-500" },
  PENDING: { label: "Pending", className: "bg-amber-50 text-amber-800 border-amber-200", dot: "bg-amber-500" },
  CANCELLED: { label: "Cancelled", className: "bg-cream-deep text-ink-soft border-line-strong", dot: "bg-muted" },
};

export const ROLE_META: Record<UserRole, { label: string; className: string }> = {
  patient: { label: "Patient", className: "bg-brand-50 text-brand-800 border-brand-200" },
  doctor: { label: "Doctor", className: "bg-sky-50 text-sky-800 border-sky-200" },
  admin: { label: "Admin", className: "bg-coral-50 text-coral-700 border-coral-200" },
};

export function roleHome(role: UserRole): string {
  if (role === "admin") return "/admin/dashboard";
  if (role === "doctor") return "/doctor/dashboard";
  return "/dashboard";
}

/** Returns `next` only when it is a safe, role-compatible internal path. */
export function safeNextForRole(next: string | null | undefined, role: UserRole): string {
  const home = roleHome(role);
  if (!next || !next.startsWith("/") || next.startsWith("//")) return home;
  const allowedPrefix = role === "admin" ? "/admin" : role === "doctor" ? "/doctor" : "/dashboard";
  if (next === allowedPrefix || next.startsWith(`${allowedPrefix}/`) || next.startsWith(`${allowedPrefix}?`)) return next;
  return home;
}

export function greeting(): string {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Dhaka" }).format(new Date()));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function shortId(id?: string | null): string {
  if (!id) return "—";
  return id.length > 10 ? `…${id.slice(-6).toUpperCase()}` : id.toUpperCase();
}

export function humanizeStatus(status?: string): string {
  if (!status) return "—";
  return status
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export const SPECIALIZATION_ICONS: Record<string, string> = {
  Cardiologist: "heart",
  Dermatologist: "sparkles",
  Pediatrician: "baby",
  Neurologist: "brain",
  Gynecologist: "flower",
  "Orthopedic Surgeon": "bone",
  Psychiatrist: "smile",
  "General Physician": "stethoscope",
};

export const APPOINTMENT_STATUS_OPTIONS: { value: AppointmentStatus | ""; label: string }[] = [
  { value: "", label: "All statuses" },
  { value: "PENDING", label: "Pending payment" },
  { value: "PAID", label: "Awaiting confirmation" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "DECLINED", label: "Declined" },
];
