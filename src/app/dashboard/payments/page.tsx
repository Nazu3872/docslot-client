"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronRight, CreditCard, ReceiptText, ShieldCheck, Wallet } from "lucide-react";
import { PageHeading } from "@/components/DashboardShell";
import { EmptyState, ErrorState, Pagination, PaymentPill, StatCard, TableSkeleton } from "@/components/ui";
import { api, qs } from "@/lib/api";
import { doctorName, formatDate, formatDateTime, formatMoney, formatMoneyExact, shortId } from "@/lib/format";
import type { Pagination as PaginationType, Payment } from "@/lib/types";

export default function PatientPaymentsPage() {
  const [items, setItems] = useState<Payment[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);
  const [totals, setTotals] = useState({ paid: 0, count: 0, pending: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const [listRes, allRes] = await Promise.all([
      api<Payment[]>(`/api/payments${qs({ page, limit: 8 })}`),
      api<Payment[]>("/api/payments?page=1&limit=50"),
    ]);
    if (listRes.ok && listRes.data) {
      setItems(listRes.data);
      setPagination(listRes.pagination || null);
    } else {
      setItems([]);
      setError(listRes.message);
    }
    if (allRes.ok && allRes.data) {
      const paid = allRes.data.filter((p) => p.status === "PAID");
      setTotals({
        paid: paid.reduce((sum, p) => sum + Number(p.amount || 0), 0),
        count: paid.length,
        pending: allRes.data.filter((p) => p.status === "PENDING").length,
      });
    }
    setLoading(false);
  }, [page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Payments"
        title="Every taka accounted for."
        subtitle="Each consultation is paid through Stripe Checkout and verified on our server before it is marked as paid. Your receipts live here."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total paid"
          value={formatMoney(totals.paid)}
          hint="Verified payments across your visits"
          icon={Wallet}
          tone="brand"
          loading={loading}
        />
        <StatCard
          label="Successful payments"
          value={totals.count}
          hint="Receipts confirmed by Stripe"
          icon={CheckCircle2}
          tone="emerald"
          loading={loading}
        />
        <StatCard
          label="Pending checkouts"
          value={totals.pending}
          hint="Started but not completed yet"
          icon={CreditCard}
          tone="amber"
          loading={loading}
        />
        <StatCard
          label="All receipts"
          value={pagination?.total ?? 0}
          hint="Including cancelled and failed attempts"
          icon={ReceiptText}
          tone="plain"
          loading={loading}
        />
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-brand-100 bg-brand-50/70 px-4 py-3 text-[13px] leading-relaxed text-brand-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
        <p>
          Payments are processed on Stripe&apos;s secure checkout page. DocSlot never sees or stores your card details, and
          a payment only counts once our server has verified it directly with Stripe.
        </p>
      </div>

      {loading ? (
        <div className="card overflow-hidden">
          <TableSkeleton rows={5} cols={6} />
        </div>
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={() => void load()} />
        </div>
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={ReceiptText}
            title="No payments yet"
            description="Once you pay for an appointment through Stripe Checkout, the receipt and its verification status will appear here."
            action={
              <Link href="/doctors" className="btn btn-primary btn-md">
                Find a doctor <ChevronRight className="h-4 w-4" />
              </Link>
            }
          />
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="card hidden overflow-hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead className="border-b border-line bg-cream/60">
                  <tr>
                    <th className="table-th">Doctor</th>
                    <th className="table-th">Appointment</th>
                    <th className="table-th">Amount</th>
                    <th className="table-th">Status</th>
                    <th className="table-th">Transaction</th>
                    <th className="table-th">Date</th>
                    <th className="table-th text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {items.map((payment) => {
                    const doctor = typeof payment.doctor === "object" ? payment.doctor : null;
                    const appt = typeof payment.appointment === "object" ? payment.appointment : null;
                    return (
                      <tr key={payment._id} className="transition hover:bg-cream/50">
                        <td className="table-td">
                          <p className="font-semibold text-ink">{doctorName(doctor?.name)}</p>
                          <p className="mt-0.5 text-xs text-muted">{doctor?.specialization || "Specialist"}</p>
                        </td>
                        <td className="table-td">
                          {appt ? (
                            <>
                              <p className="font-semibold text-ink">
                                {formatDate(appt.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                              </p>
                              <p className="mt-0.5 text-xs text-muted">{appt.timeSlot}</p>
                            </>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="table-td font-semibold text-ink">{formatMoneyExact(payment.amount)}</td>
                        <td className="table-td">
                          <PaymentPill status={payment.status} />
                        </td>
                        <td className="table-td">
                          <span className="font-mono text-[11.5px] font-semibold text-ink-soft">
                            {payment.transactionId ? shortId(payment.transactionId) : "—"}
                          </span>
                        </td>
                        <td className="table-td">
                          <p className="font-medium text-ink-soft">{formatDateTime(payment.paidAt || payment.createdAt)}</p>
                        </td>
                        <td className="table-td text-right">
                          {appt ? (
                            <Link
                              href={`/dashboard/appointments/${appt._id}`}
                              className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-ink-soft transition hover:border-brand-600 hover:text-brand-700"
                            >
                              View visit <ChevronRight className="h-3.5 w-3.5" />
                            </Link>
                          ) : (
                            <span className="text-xs text-muted">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile / tablet cards */}
          <div className="space-y-3 lg:hidden">
            {items.map((payment) => {
              const doctor = typeof payment.doctor === "object" ? payment.doctor : null;
              const appt = typeof payment.appointment === "object" ? payment.appointment : null;
              return (
                <div key={payment._id} className="card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{doctorName(doctor?.name)}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {appt
                          ? `${formatDate(appt.date, { weekday: "short", day: "numeric", month: "short" })} · ${appt.timeSlot}`
                          : "Consultation"}
                      </p>
                    </div>
                    <PaymentPill status={payment.status} />
                  </div>
                  <div className="mt-3.5 flex items-center justify-between rounded-2xl bg-cream px-3.5 py-2.5">
                    <div>
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted">Amount</p>
                      <p className="mt-0.5 text-sm font-bold text-ink">{formatMoneyExact(payment.amount)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted">
                        {payment.paidAt ? "Paid on" : "Created"}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-ink-soft">
                        {formatDateTime(payment.paidAt || payment.createdAt)}
                      </p>
                    </div>
                  </div>
                  {payment.transactionId ? (
                    <p className="mt-3 truncate font-mono text-[11px] text-muted">TXN {payment.transactionId}</p>
                  ) : null}
                  {appt ? (
                    <Link href={`/dashboard/appointments/${appt._id}`} className="btn btn-outline btn-sm mt-3 w-full">
                      View appointment <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : null}
                </div>
              );
            })}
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
    </div>
  );
}
