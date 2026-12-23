"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, CreditCard, ReceiptText, Search, ShieldCheck, Wallet, X } from "lucide-react";
import { PageHeading } from "@/components/DashboardShell";
import { Avatar, EmptyState, ErrorState, Pagination, PaymentPill, StatCard, TableSkeleton } from "@/components/ui";
import { api, qs } from "@/lib/api";
import { doctorName, formatDate, formatDateTime, formatMoney, formatMoneyExact, shortId } from "@/lib/format";
import type { Pagination as PaginationType, Payment } from "@/lib/types";

const STATUS_OPTIONS = [
  { value: "", label: "All payment statuses" },
  { value: "PAID", label: "Paid" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export default function AdminPaymentsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<Payment[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);
  const [summary, setSummary] = useState({ totalPaid: 0, paidCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (searchInput === search) return;
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput, search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await api<Payment[]>(`/api/admin/payments${qs({ search, status, page, limit: 10 })}`);
    if (res.ok && res.data) {
      setItems(res.data);
      setPagination(res.pagination || null);
      if (res.summary) {
        setSummary({
          totalPaid: Number(res.summary.totalPaid || 0),
          paidCount: Number(res.summary.paidCount || 0),
        });
      }
    } else {
      setItems([]);
      setError(res.message);
    }
    setLoading(false);
  }, [search, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const hasFilters = Boolean(searchInput || status);
  const clear = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setPage(1);
  };

  const nonPaid = pagination ? Math.max(0, pagination.total - summary.paidCount) : 0;

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Payments ledger"
        title="Every payment on the platform."
        subtitle="All Stripe Checkout attempts — successful, pending, failed and cancelled. Totals always reflect verified PAID records only."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total paid revenue"
          value={formatMoney(summary.totalPaid)}
          hint="Sum of all verified PAID payments"
          icon={Wallet}
          tone="brand"
          loading={loading && items.length === 0}
        />
        <StatCard
          label="Successful payments"
          value={summary.paidCount}
          hint="Confirmed directly with Stripe"
          icon={CheckCircle2}
          tone="emerald"
          loading={loading && items.length === 0}
        />
        <StatCard
          label="Records in this view"
          value={pagination?.total ?? 0}
          hint={hasFilters ? "Matching your current filters" : "All payment attempts"}
          icon={ReceiptText}
          tone="plain"
          loading={loading && items.length === 0}
        />
        <StatCard
          label="Unsuccessful attempts"
          value={nonPaid}
          hint="Pending, failed or cancelled checkouts"
          icon={CreditCard}
          tone="amber"
          loading={loading && items.length === 0}
        />
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-brand-100 bg-brand-50/70 px-4 py-3 text-[13px] leading-relaxed text-brand-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
        <p>
          A payment is only marked <span className="font-semibold">PAID</span> after the server retrieves the Checkout Session
          from Stripe and confirms the payment status. The browser redirect alone never marks anything as paid.
        </p>
      </div>

      <div className="card p-4">
        <div className="grid gap-2.5 md:grid-cols-[1fr_210px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by patient, doctor, transaction or session id…"
              aria-label="Search payments"
              className="input pl-10 pr-9"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-cream-deep hover:text-ink"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by payment status"
            className="select"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        {hasFilters ? (
          <div className="mt-3 flex items-center gap-3 px-1">
            <span className="text-xs text-muted">{pagination ? `${pagination.total} payment(s) match` : "Filtering…"}</span>
            <button type="button" onClick={clear} className="text-xs font-semibold text-coral-600 underline-offset-2 hover:underline">
              Clear filters
            </button>
          </div>
        ) : null}
      </div>

      {loading ? (
        <div className="card overflow-hidden">
          <TableSkeleton rows={6} cols={6} />
        </div>
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={() => void load()} />
        </div>
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={ReceiptText}
            title={hasFilters ? "No payments match these filters" : "No payments recorded yet"}
            description={
              hasFilters
                ? "Try a different status or clear the search to see the full ledger."
                : "Once patients start paying for appointments through Stripe, every attempt will be listed here."
            }
            action={
              hasFilters ? (
                <button type="button" onClick={clear} className="btn btn-outline btn-md">
                  Clear filters
                </button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1060px] text-left">
                <thead className="border-b border-line bg-cream/60">
                  <tr>
                    <th className="table-th">Patient</th>
                    <th className="table-th">Doctor</th>
                    <th className="table-th">Appointment</th>
                    <th className="table-th">Amount</th>
                    <th className="table-th">Status</th>
                    <th className="table-th">Transaction</th>
                    <th className="table-th">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {items.map((payment) => {
                    const patient = typeof payment.patient === "object" ? payment.patient : null;
                    const doctor = typeof payment.doctor === "object" ? payment.doctor : null;
                    const appt = typeof payment.appointment === "object" ? payment.appointment : null;
                    return (
                      <tr key={payment._id} className="transition hover:bg-cream/50">
                        <td className="table-td">
                          <div className="flex items-center gap-3">
                            <Avatar name={patient?.name} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink">{patient?.name || "Patient"}</p>
                              <p className="truncate text-xs text-muted">{patient?.email || "—"}</p>
                            </div>
                          </div>
                        </td>
                        <td className="table-td">
                          <p className="truncate font-semibold text-ink-soft">{doctorName(doctor?.name)}</p>
                          <p className="mt-0.5 truncate text-xs text-muted">{doctor?.specialization || "Specialist"}</p>
                        </td>
                        <td className="table-td">
                          {appt ? (
                            <>
                              <p className="font-semibold text-ink">
                                {formatDate(appt.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                              </p>
                              <p className="mt-0.5 text-xs text-muted">
                                {appt.timeSlot} · {appt.status}
                              </p>
                            </>
                          ) : (
                            <span className="text-muted">Deleted appointment</span>
                          )}
                        </td>
                        <td className="table-td font-semibold text-ink">{formatMoneyExact(payment.amount)}</td>
                        <td className="table-td">
                          <PaymentPill status={payment.status} />
                          {payment.failureReason ? (
                            <p className="mt-1 max-w-[160px] truncate text-[11px] text-red-600" title={payment.failureReason}>
                              {payment.failureReason}
                            </p>
                          ) : null}
                        </td>
                        <td className="table-td">
                          <p className="font-mono text-[11.5px] font-semibold text-ink-soft">
                            {payment.transactionId ? shortId(payment.transactionId) : "—"}
                          </p>
                          <p className="mt-0.5 max-w-[120px] truncate font-mono text-[10.5px] text-muted" title={payment.stripeSessionId || ""}>
                            {payment.stripeSessionId ? shortId(payment.stripeSessionId) : ""}
                          </p>
                        </td>
                        <td className="table-td">
                          <p className="font-medium text-ink-soft">{formatDateTime(payment.paidAt || payment.createdAt)}</p>
                          <p className="mt-0.5 text-[11px] text-muted">{payment.paidAt ? "Paid at" : "Created at"}</p>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {pagination ? (
            <Pagination
              pagination={pagination}
              onPage={(p) => {
                setPage(p);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          ) : null}
        </>
      )}

      <p className="text-center text-xs text-muted">
        Looking for a specific booking?{" "}
        <Link href="/admin/appointments" className="font-semibold text-brand-700 hover:underline">
          Open the appointments ledger
        </Link>
        .
      </p>
    </div>
  );
}
