"use client";

import { useEffect, type ComponentType, type ReactNode } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Inbox,
  RefreshCw,
  X,
  type LucideProps,
} from "lucide-react";
import { cn } from "@/lib/cn";
import {
  APPOINTMENT_STATUS_META,
  PAYMENT_STATUS_META,
  ROLE_META,
  formatDateTime,
  humanizeStatus,
  initials,
} from "@/lib/format";
import type { AppointmentStatus, Pagination, StatusHistoryEntry, UserRole } from "@/lib/types";

/* ───────────────────────── Spinner ───────────────────────── */

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent",
        className
      )}
      aria-hidden="true"
    />
  );
}

export function FullScreenLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 bg-cream">
      <div className="relative flex h-14 w-14 items-center justify-center">
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-brand-200 border-t-brand-700" />
        <span className="h-6 w-6 rounded-lg bg-brand-700" />
      </div>
      <p className="text-sm font-medium text-muted">{label}</p>
    </div>
  );
}

/* ───────────────────────── Avatar ───────────────────────── */

const AVATAR_TONES = [
  "from-brand-600 to-brand-900 text-cream",
  "from-coral-400 to-coral-600 text-white",
  "from-brand-400 to-brand-700 text-white",
  "from-amber-500 to-amber-700 text-white",
  "from-sky-500 to-sky-700 text-white",
];

const AVATAR_SIZES = {
  xs: "h-8 w-8 text-[11px]",
  sm: "h-9 w-9 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-14 w-14 text-lg",
  xl: "h-20 w-20 text-2xl",
};

export function Avatar({
  name,
  size = "md",
  className,
}: {
  name?: string | null;
  size?: keyof typeof AVATAR_SIZES;
  className?: string;
}) {
  const clean = name || "?";
  let hash = 0;
  for (let i = 0; i < clean.length; i++) hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  const tone = AVATAR_TONES[hash % AVATAR_TONES.length];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full bg-gradient-to-br font-display font-semibold shadow-soft",
        AVATAR_SIZES[size],
        tone,
        className
      )}
      aria-hidden="true"
    >
      {initials(clean)}
    </span>
  );
}

/* ───────────────────────── Pills ───────────────────────── */

export function StatusPill({
  status,
  short = false,
  className,
}: {
  status: AppointmentStatus | string;
  short?: boolean;
  className?: string;
}) {
  const meta = APPOINTMENT_STATUS_META[status as AppointmentStatus];
  const label = meta ? (short ? meta.short : meta.label) : humanizeStatus(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11.5px] font-semibold leading-none",
        meta?.className || "border-line bg-cream-deep text-ink-soft",
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta?.dot || "bg-muted")} />
      {label}
    </span>
  );
}

export function PaymentPill({
  status,
  className,
  withPrefix = false,
}: {
  status: string;
  className?: string;
  withPrefix?: boolean;
}) {
  const meta = PAYMENT_STATUS_META[status] || {
    label: humanizeStatus(status),
    className: "border-line bg-cream-deep text-ink-soft",
    dot: "bg-muted",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11.5px] font-semibold leading-none",
        meta.className,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {withPrefix ? "Payment: " : ""}
      {meta.label}
    </span>
  );
}

export function RolePill({ role, className }: { role: UserRole | string; className?: string }) {
  const meta = ROLE_META[role as UserRole];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-[11.5px] font-semibold capitalize leading-none",
        meta?.className || "border-line bg-cream-deep text-ink-soft",
        className
      )}
    >
      {meta?.label || role}
    </span>
  );
}

/* ───────────────────────── Stat card ───────────────────────── */

const STAT_TONES: Record<string, string> = {
  brand: "bg-brand-50 text-brand-700",
  coral: "bg-coral-50 text-coral-600",
  amber: "bg-amber-50 text-amber-700",
  sky: "bg-sky-50 text-sky-700",
  emerald: "bg-emerald-50 text-emerald-700",
  plain: "bg-cream-deep text-ink-soft",
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "brand",
  loading = false,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ComponentType<LucideProps>;
  tone?: keyof typeof STAT_TONES;
  loading?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("card p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
        {Icon ? (
          <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", STAT_TONES[tone] || STAT_TONES.brand)}>
            <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
          </span>
        ) : null}
      </div>
      {loading ? (
        <div className="skeleton mt-3 h-8 w-24" />
      ) : (
        <p className="mt-2 font-display text-[30px] font-semibold leading-none tracking-tight text-ink">{value}</p>
      )}
      {hint ? <p className="mt-2.5 text-xs leading-relaxed text-muted">{hint}</p> : null}
    </div>
  );
}

/* ───────────────────────── Empty / Error ───────────────────────── */

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: ComponentType<LucideProps>;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
        <Icon className="h-6 w-6" />
      </span>
      <h3 className="mt-4 font-display text-xl font-semibold text-ink">{title}</h3>
      {description ? <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  message = "Something went wrong while loading this page.",
  onRetry,
  className,
}: {
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
        <AlertTriangle className="h-6 w-6" />
      </span>
      <h3 className="mt-4 font-display text-xl font-semibold text-ink">We couldn&apos;t load this</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{message}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="btn btn-outline btn-sm mt-5">
          <RefreshCw className="h-3.5 w-3.5" /> Try again
        </button>
      ) : null}
    </div>
  );
}

/* ───────────────────────── Skeletons ───────────────────────── */

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="divide-y divide-line/70">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-4 px-4 py-4">
          {Array.from({ length: cols }).map((__, c) => (
            <div key={c} className={cn("skeleton h-4", c === 0 ? "w-40" : c === cols - 1 ? "ml-auto w-20" : "w-24")} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid gap-5 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card p-5">
          <div className="flex items-center gap-3">
            <div className="skeleton h-14 w-14 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-4 w-2/3" />
              <div className="skeleton h-3 w-1/2" />
            </div>
          </div>
          <div className="mt-5 space-y-2.5">
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-3 w-4/5" />
          </div>
          <div className="mt-5 flex items-center justify-between">
            <div className="skeleton h-6 w-20" />
            <div className="skeleton h-9 w-28 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ───────────────────────── Pagination ───────────────────────── */

function pageWindow(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set<number>([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  let prev = 0;
  for (const p of sorted) {
    if (prev && p - prev > 1) out.push("…");
    out.push(p);
    prev = p;
  }
  return out;
}

export function Pagination({
  pagination,
  onPage,
  className,
}: {
  pagination: Pagination;
  onPage: (page: number) => void;
  className?: string;
}) {
  const { page, limit, total, totalPages } = pagination;
  if (total === 0) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(total, page * limit);
  const pages = pageWindow(page, totalPages);
  return (
    <div className={cn("flex flex-col items-center justify-between gap-3 sm:flex-row", className)}>
      <p className="text-xs text-muted">
        Showing <span className="font-semibold text-ink-soft">{from}</span>–
        <span className="font-semibold text-ink-soft">{to}</span> of{" "}
        <span className="font-semibold text-ink-soft">{total}</span>
      </p>
      {totalPages > 1 ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPage(page - 1)}
            disabled={page <= 1}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line-strong bg-white text-ink-soft transition hover:border-brand-600 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          {pages.map((p, i) =>
            p === "…" ? (
              <span key={`gap-${i}`} className="px-1.5 text-xs text-muted">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPage(p)}
                aria-current={p === page ? "page" : undefined}
                className={cn(
                  "h-9 min-w-9 rounded-full px-2 text-[13px] font-semibold transition",
                  p === page
                    ? "bg-brand-700 text-cream shadow-[0_8px_18px_-10px_rgba(11,93,84,0.9)]"
                    : "text-ink-soft hover:bg-brand-50 hover:text-brand-800"
                )}
              >
                {p}
              </button>
            )
          )}
          <button
            type="button"
            onClick={() => onPage(page + 1)}
            disabled={page >= totalPages}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line-strong bg-white text-ink-soft transition hover:border-brand-600 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

/* ───────────────────────── Modal ───────────────────────── */

const MODAL_SIZES = {
  sm: "sm:max-w-md",
  md: "sm:max-w-xl",
  lg: "sm:max-w-3xl",
  xl: "sm:max-w-4xl",
};

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  size?: keyof typeof MODAL_SIZES;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 animate-fade-in cursor-default bg-brand-950/55 backdrop-blur-[3px]"
      />
      <div
        className={cn(
          "relative z-10 max-h-[92vh] w-full animate-fade-up overflow-y-auto rounded-t-3xl bg-white shadow-lift sm:rounded-3xl",
          MODAL_SIZES[size]
        )}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-white/95 px-6 py-5 backdrop-blur">
          <div>
            <h2 className="font-display text-[22px] font-semibold leading-tight text-ink">{title}</h2>
            {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-cream-deep hover:text-ink"
            aria-label="Close"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
        <div className="px-6 py-6">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Keep it",
  tone = "primary",
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger" | "success";
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={loading ? () => undefined : onClose} title={title} size="sm">
      {description ? <div className="text-sm leading-relaxed text-ink-soft">{description}</div> : null}
      <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} disabled={loading} className="btn btn-outline btn-md">
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={cn(
            "btn btn-md",
            tone === "danger" ? "btn-danger" : tone === "success" ? "btn-success" : "btn-primary"
          )}
        >
          {loading ? <Spinner /> : null}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

/* ───────────────────────── Status timeline ───────────────────────── */

export function StatusTimeline({ history }: { history?: StatusHistoryEntry[] }) {
  const entries = [...(history || [])].reverse();
  if (entries.length === 0) {
    return <p className="text-sm text-muted">No status updates yet.</p>;
  }
  return (
    <ol className="relative space-y-5 pl-6">
      <span className="absolute left-[7px] top-2 bottom-2 w-px bg-line" aria-hidden="true" />
      {entries.map((entry, i) => {
        const meta = APPOINTMENT_STATUS_META[entry.status as AppointmentStatus];
        return (
          <li key={`${entry.status}-${entry.at}-${i}`} className="relative">
            <span
              className={cn(
                "absolute -left-6 top-1 h-[15px] w-[15px] rounded-full border-[3px] border-white shadow-[0_0_0_1px_var(--color-line)]",
                meta?.dot || "bg-muted"
              )}
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <p className="text-sm font-semibold text-ink">{meta?.short || humanizeStatus(entry.status)}</p>
              <p className="text-[11.5px] text-muted">{formatDateTime(entry.at)}</p>
            </div>
            {entry.note ? <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{entry.note}</p> : null}
            {entry.byRole ? (
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">by {entry.byRole}</p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
