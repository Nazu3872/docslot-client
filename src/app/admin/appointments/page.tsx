"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  CalendarDays,
  Clock3,
  CreditCard,
  Eye,
  FileText,
  Search,
  Stethoscope,
  StickyNote,
  Trash2,
  TriangleAlert,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import { PageHeading } from "@/components/DashboardShell";
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FullScreenLoader,
  Modal,
  Pagination,
  PaymentPill,
  Spinner,
  StatusPill,
  StatusTimeline,
  TableSkeleton,
} from "@/components/ui";
import { api, qs } from "@/lib/api";
import {
  APPOINTMENT_STATUS_OPTIONS,
  doctorName,
  formatDate,
  formatDateTime,
  formatMoneyExact,
  shortId,
} from "@/lib/format";
import type { Appointment, AppointmentDetail, Pagination as PaginationType } from "@/lib/types";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest bookings" },
  { value: "date_asc", label: "Appointment date ↑" },
  { value: "date_desc", label: "Appointment date ↓" },
  { value: "fee_desc", label: "Highest fee" },
];

function AdminAppointmentsView() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") || "";
  const initialSearch = searchParams.get("search") || "";

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState(initialStatus);
  const [paymentStatus, setPaymentStatus] = useState("");
  const [date, setDate] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<Appointment[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [detailOpen, setDetailOpen] = useState(false);
  const [detail, setDetail] = useState<AppointmentDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailId, setDetailId] = useState("");

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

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
    const res = await api<Appointment[]>(
      `/api/admin/appointments${qs({ search, status, paymentStatus, date, sort, page, limit: 8 })}`
    );
    if (res.ok && res.data) {
      setItems(res.data);
      setPagination(res.pagination || null);
    } else {
      setItems([]);
      setError(res.message);
    }
    setLoading(false);
  }, [search, status, paymentStatus, date, sort, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const hasFilters = Boolean(searchInput || status || paymentStatus || date || sort !== "newest");
  const clear = () => {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setPaymentStatus("");
    setDate("");
    setSort("newest");
    setPage(1);
  };

  const loadDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    setDetailError("");
    setDetail(null);
    const res = await api<AppointmentDetail>(`/api/admin/appointments/${id}`);
    if (res.ok && res.data) setDetail(res.data);
    else setDetailError(res.message);
    setDetailLoading(false);
  }, []);

  const openDetail = (id: string) => {
    setDetailId(id);
    setDeleteError("");
    setDetailOpen(true);
    void loadDetail(id);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    setDeleteError("");
    const res = await api<{ id: string }>(`/api/admin/appointments/${detailId}`, { method: "DELETE" });
    setDeleting(false);
    if (res.ok) {
      toast.success(res.message);
      setDeleteOpen(false);
      setDetailOpen(false);
      if (items.length === 1 && page > 1) setPage(page - 1);
      else void load();
      return;
    }
    setDeleteError(res.message);
  };

  const detailDeletable =
    detail && ["CANCELLED", "DECLINED"].includes(detail.status) && detail.paymentStatus !== "PAID";

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="All appointments"
        title="Every booking, end to end."
        subtitle="Search by patient, doctor, email or booking id. Filter by status, payment state or date, and open any visit to see its full history."
      />

      <div className="card p-4">
        <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-[1fr_165px_150px_155px_165px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Patient, doctor, email or booking id…"
              aria-label="Search appointments"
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
            value={paymentStatus}
            onChange={(e) => {
              setPaymentStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by payment status"
            className="select"
          >
            <option value="">Any payment</option>
            <option value="PAID">Paid</option>
            <option value="UNPAID">Unpaid</option>
            <option value="FAILED">Failed</option>
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by appointment date"
            className="input"
          />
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
            <span className="text-xs text-muted">{pagination ? `${pagination.total} appointment(s) match` : "Filtering…"}</span>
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
            icon={CalendarDays}
            title="No appointments match these filters"
            description="Try a different status, date or search term, or clear the filters to see every booking."
            action={
              <button type="button" onClick={clear} className="btn btn-outline btn-md">
                Clear filters
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left">
                <thead className="border-b border-line bg-cream/60">
                  <tr>
                    <th className="table-th">Patient</th>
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
                    const patient = typeof appt.patient === "object" ? appt.patient : null;
                    const doctor = typeof appt.doctor === "object" ? appt.doctor : null;
                    return (
                      <tr key={appt._id} className="transition hover:bg-cream/50">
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
                          <p className="font-semibold text-ink">
                            {formatDate(appt.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                          </p>
                          <p className="mt-0.5 text-xs text-muted">{appt.timeSlot}</p>
                        </td>
                        <td className="table-td font-semibold text-ink">{formatMoneyExact(appt.fee)}</td>
                        <td className="table-td">
                          <StatusPill status={appt.status} short />
                        </td>
                        <td className="table-td">
                          <PaymentPill status={appt.paymentStatus} />
                        </td>
                        <td className="table-td text-right">
                          <button
                            type="button"
                            onClick={() => openDetail(appt._id)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-ink-soft transition hover:border-brand-600 hover:text-brand-700"
                          >
                            <Eye className="h-3.5 w-3.5" /> View
                          </button>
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

      {/* Detail modal */}
      <Modal
        open={detailOpen}
        onClose={() => {
          setDetailOpen(false);
          setDeleteOpen(false);
        }}
        title={detail ? `Appointment #${shortId(detail._id)}` : "Appointment details"}
        description={
          detail
            ? `${detail.patient?.name || "Patient"} with ${doctorName(detail.doctor?.name)}`
            : "Loading the full booking record…"
        }
        size="lg"
      >
        {detailLoading ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="skeleton h-20 rounded-2xl" />
              ))}
            </div>
            <div className="skeleton h-28 rounded-2xl" />
            <div className="skeleton h-40 rounded-2xl" />
          </div>
        ) : detailError ? (
          <ErrorState message={detailError} onRetry={() => void loadDetail(detailId)} />
        ) : detail ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={detail.status} />
              <PaymentPill status={detail.paymentStatus} />
              <span className="rounded-full border border-line bg-cream px-2.5 py-1 font-mono text-[11px] font-semibold text-muted">
                {shortId(detail._id)}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-cream p-4">
                <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted">
                  <CalendarDays className="h-3.5 w-3.5" /> Date
                </p>
                <p className="mt-1.5 text-sm font-semibold text-ink">
                  {formatDate(detail.date, { weekday: "short", day: "numeric", month: "long", year: "numeric" })}
                </p>
              </div>
              <div className="rounded-2xl bg-cream p-4">
                <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted">
                  <Clock3 className="h-3.5 w-3.5" /> Time slot
                </p>
                <p className="mt-1.5 text-sm font-semibold text-ink">{detail.timeSlot}</p>
              </div>
              <div className="rounded-2xl bg-cream p-4">
                <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted">
                  <CreditCard className="h-3.5 w-3.5" /> Fee
                </p>
                <p className="mt-1.5 text-sm font-semibold text-ink">{formatMoneyExact(detail.fee)}</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {detail.paidAt ? `Paid ${formatDateTime(detail.paidAt)}` : "Not paid"}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-line p-4">
                <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted">
                  <UserRound className="h-3.5 w-3.5" /> Patient
                </p>
                <p className="mt-2 text-sm font-semibold text-ink">{detail.patient?.name || "—"}</p>
                <p className="mt-0.5 break-all text-xs text-muted">{detail.patient?.email || "—"}</p>
                <p className="mt-0.5 text-xs text-muted">{detail.patient?.phone || "No phone provided"}</p>
              </div>
              <div className="rounded-2xl border border-line p-4">
                <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted">
                  <Stethoscope className="h-3.5 w-3.5" /> Doctor
                </p>
                <p className="mt-2 text-sm font-semibold text-ink">{doctorName(detail.doctor?.name)}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {detail.doctor?.specialization || "Specialist"} · {detail.doctor?.clinic || "—"}
                </p>
                <p className="mt-0.5 text-xs text-muted">{detail.doctor?.email || ""}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-line p-4">
              <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-muted">
                <FileText className="h-3.5 w-3.5" /> Reason for visit
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {detail.reason || "No reason was provided."}
              </p>
            </div>

            {detail.doctorNotes ? (
              <div className="rounded-2xl border border-brand-100 bg-brand-50 p-4">
                <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-brand-700">
                  <StickyNote className="h-3.5 w-3.5" /> Doctor&apos;s notes
                </p>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-brand-900">{detail.doctorNotes}</p>
              </div>
            ) : null}

            {detail.cancelReason ? (
              <div className="rounded-2xl border border-red-100 bg-red-50/70 p-4">
                <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-red-700">
                  <XCircle className="h-3.5 w-3.5" /> Cancellation reason
                </p>
                <p className="mt-2 text-sm leading-relaxed text-red-900/90">
                  {detail.cancelReason}
                  {detail.cancelledBy ? ` — by ${detail.cancelledBy}` : ""}
                </p>
              </div>
            ) : null}

            <div className="grid gap-3 rounded-2xl bg-cream p-4 text-[13px] sm:grid-cols-2">
              <div className="flex items-center justify-between gap-3 sm:block">
                <p className="text-muted">Transaction id</p>
                <p className="break-all font-mono text-[11.5px] font-semibold text-ink-soft">{detail.transactionId || "—"}</p>
              </div>
              <div className="flex items-center justify-between gap-3 sm:block">
                <p className="text-muted">Booked on</p>
                <p className="font-semibold text-ink-soft">{formatDateTime(detail.createdAt)}</p>
              </div>
            </div>

            <div>
              <h3 className="font-display text-[19px] font-semibold text-ink">Timeline</h3>
              <div className="mt-4">
                <StatusTimeline history={detail.statusHistory} />
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2 text-[12px] leading-relaxed text-muted">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                Admins can only delete cancelled or declined appointments that have no paid payment.
              </p>
              {detailDeletable ? (
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError("");
                    setDeleteOpen(true);
                  }}
                  className="btn btn-danger-soft btn-md shrink-0"
                >
                  <Trash2 className="h-4 w-4" /> Delete appointment
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void confirmDelete()}
        title="Delete this appointment?"
        description={
          <div className="space-y-3">
            <p>
              This unpaid cancelled appointment will be permanently removed along with any failed or pending payment
              attempts. This cannot be undone.
            </p>
            {deleteError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-red-700">
                {deleteError}
              </div>
            ) : null}
          </div>
        }
        confirmLabel="Delete permanently"
        cancelLabel="Keep it"
        tone="danger"
        loading={deleting}
      />
    </div>
  );
}

export default function AdminAppointmentsPage() {
  return (
    <Suspense fallback={<FullScreenLoader label="Loading appointments…" />}>
      <AdminAppointmentsView />
    </Suspense>
  );
}
