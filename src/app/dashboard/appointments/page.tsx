"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronRight, Plus, Search, X } from "lucide-react";
import { PageHeading } from "@/components/DashboardShell";
import { Avatar, EmptyState, ErrorState, Pagination, PaymentPill, StatusPill, TableSkeleton } from "@/components/ui";
import { api, qs } from "@/lib/api";
import { APPOINTMENT_STATUS_OPTIONS, doctorName, formatDate, formatMoney, relativeDayLabel } from "@/lib/format";
import type { Appointment, Pagination as PaginationType } from "@/lib/types";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "date_asc", label: "Appointment date ↑" },
  { value: "date_desc", label: "Appointment date ↓" },
];

export default function PatientAppointmentsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<Appointment[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);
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
    const res = await api<Appointment[]>(`/api/appointments${qs({ search, status, sort, page, limit: 6 })}`);
    if (res.ok && res.data) {
      setItems(res.data);
      setPagination(res.pagination || null);
    } else {
      setItems([]);
      setError(res.message);
    }
    setLoading(false);
  }, [search, status, sort, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const hasFilters = Boolean(searchInput || status || sort !== "newest");
  const clear = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setSort("newest");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="My appointments"
        title="Every visit, in one timeline."
        subtitle="Search by doctor, filter by status and open any appointment to reschedule, pay or cancel."
        actions={
          <Link href="/doctors" className="btn btn-primary btn-md">
            <Plus className="h-4 w-4" /> Book new appointment
          </Link>
        }
      />

      <div className="card p-4">
        <div className="grid gap-2.5 md:grid-cols-[1fr_210px_190px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by doctor name…"
              aria-label="Search appointments by doctor"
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
            aria-label="Filter by status"
            className="select"
          >
            {APPOINTMENT_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="Sort appointments"
            className="select"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        {hasFilters ? (
          <div className="mt-3 flex items-center gap-3 px-1">
            <span className="text-xs text-muted">
              {pagination ? `${pagination.total} appointment(s) match` : "Filtering…"}
            </span>
            <button type="button" onClick={clear} className="text-xs font-semibold text-coral-600 underline-offset-2 hover:underline">
              Clear filters
            </button>
          </div>
        ) : null}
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
            icon={CalendarDays}
            title={hasFilters ? "No appointments match these filters" : "You haven't booked any appointments yet"}
            description={
              hasFilters
                ? "Try a different status or clear the search to see all your visits."
                : "Choose a verified specialist, pick a time slot and pay securely — your appointment will show up here."
            }
            action={
              hasFilters ? (
                <button type="button" onClick={clear} className="btn btn-outline btn-md">
                  Clear filters
                </button>
              ) : (
                <Link href="/doctors" className="btn btn-primary btn-md">
                  Find a doctor <ChevronRight className="h-4 w-4" />
                </Link>
              )
            }
          />
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="card hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left">
                <thead className="border-b border-line bg-cream/60">
                  <tr>
                    <th className="table-th">Doctor</th>
                    <th className="table-th">Date &amp; time</th>
                    <th className="table-th">Fee</th>
                    <th className="table-th">Status</th>
                    <th className="table-th">Payment</th>
                    <th className="table-th text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {items.map((appt) => {
                    const doctor = typeof appt.doctor === "object" ? appt.doctor : null;
                    return (
                      <tr key={appt._id} className="transition hover:bg-cream/50">
                        <td className="table-td">
                          <div className="flex items-center gap-3">
                            <Avatar name={doctor?.name} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink">{doctorName(doctor?.name)}</p>
                              <p className="truncate text-xs text-muted">{doctor?.specialization || "Specialist"}</p>
                            </div>
                          </div>
                        </td>
                        <td className="table-td">
                          <p className="font-semibold text-ink">
                            {formatDate(appt.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                          </p>
                          <p className="mt-0.5 text-xs text-muted">
                            {appt.timeSlot} · {relativeDayLabel(appt.date)}
                          </p>
                        </td>
                        <td className="table-td font-semibold text-ink">{formatMoney(appt.fee)}</td>
                        <td className="table-td">
                          <StatusPill status={appt.status} short />
                        </td>
                        <td className="table-td">
                          <PaymentPill status={appt.paymentStatus} />
                        </td>
                        <td className="table-td text-right">
                          <Link
                            href={`/dashboard/appointments/${appt._id}`}
                            className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-ink-soft transition hover:border-brand-600 hover:text-brand-700"
                          >
                            Details <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {items.map((appt) => {
              const doctor = typeof appt.doctor === "object" ? appt.doctor : null;
              return (
                <Link key={appt._id} href={`/dashboard/appointments/${appt._id}`} className="card block p-4 transition active:scale-[0.99]">
                  <div className="flex items-start gap-3">
                    <Avatar name={doctor?.name} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{doctorName(doctor?.name)}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">{doctor?.specialization || "Specialist"}</p>
                    </div>
                    <StatusPill status={appt.status} short />
                  </div>
                  <div className="mt-3.5 flex items-center justify-between rounded-2xl bg-cream px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-ink">
                      {formatDate(appt.date, { weekday: "short", day: "numeric", month: "short" })} · {appt.timeSlot}
                    </span>
                    <span className="font-semibold text-brand-800">{formatMoney(appt.fee)}</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-muted">
                    <span>{relativeDayLabel(appt.date)}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-brand-700">
                      View details <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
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
