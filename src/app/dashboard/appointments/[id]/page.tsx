"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  FileText,
  Info,
  MapPin,
  RefreshCw,
  ShieldCheck,
  StickyNote,
  Trash2,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import {
  ConfirmDialog,
  ErrorState,
  FullScreenLoader,
  PaymentPill,
  Spinner,
  StatusPill,
  StatusTimeline,
} from "@/components/ui";
import { api, qs } from "@/lib/api";
import {
  dhakaToday,
  doctorName,
  formatDate,
  formatDateTime,
  formatMoney,
  formatMoneyExact,
  formatTime,
  shortId,
} from "@/lib/format";
import type { AppointmentDetail, DoctorDetail } from "@/lib/types";

type VerifyState = "idle" | "verifying" | "paid" | "unpaid" | "error";

function AppointmentDetailView() {
  const params = useParams<{ id: string }>();
  const id = String(params.id || "");
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") || "";
  const cancelledParam = searchParams.get("cancelled") === "1";

  const [appt, setAppt] = useState<AppointmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const [verifyState, setVerifyState] = useState<VerifyState>(sessionId ? "verifying" : "idle");
  const [verifyMessage, setVerifyMessage] = useState("");
  const verifiedRef = useRef(false);

  const [paying, setPaying] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleSlot, setRescheduleSlot] = useState("");
  const [rescheduleSlots, setRescheduleSlots] = useState<DoctorDetail | null>(null);
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [rescheduleSaving, setRescheduleSaving] = useState(false);
  const [rescheduleError, setRescheduleError] = useState("");

  const [reasonDraft, setReasonDraft] = useState("");
  const [savingReason, setSavingReason] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);
    const res = await api<AppointmentDetail>(`/api/appointments/${id}`);
    if (res.ok && res.data) {
      setAppt(res.data);
      setReasonDraft(res.data.reason || "");
    } else if (res.status === 404 || res.status === 403) {
      setNotFound(true);
    } else {
      setError(res.message);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  // Verify a returning Stripe Checkout session exactly once.
  useEffect(() => {
    if (!sessionId || verifiedRef.current) return;
    verifiedRef.current = true;
    (async () => {
      setVerifyState("verifying");
      const res = await api<{ paid: boolean; alreadyPaid?: boolean; appointment: AppointmentDetail }>(
        `/api/payments/verify${qs({ session_id: sessionId })}`
      );
      if (res.ok && res.data) {
        if (res.data.appointment) {
          setAppt(res.data.appointment);
          setReasonDraft(res.data.appointment.reason || "");
        }
        if (res.data.paid) {
          setVerifyState("paid");
          setVerifyMessage(
            res.data.appointment?.status === "CONFIRMED" || res.data.appointment?.status === "COMPLETED"
              ? "Payment verified — your appointment is confirmed."
              : "Payment verified! Your appointment is now awaiting the doctor's confirmation."
          );
          toast.success("Payment verified successfully.");
        } else {
          setVerifyState("unpaid");
          setVerifyMessage("Stripe hasn't confirmed this payment yet. If you completed payment, refresh in a moment.");
        }
      } else {
        setVerifyState("error");
        setVerifyMessage(res.message || "We couldn't verify this payment right now.");
      }
      router.replace(`/dashboard/appointments/${id}`);
    })();
  }, [sessionId, id, router]);

  // Remove the ?cancelled=1 marker after showing the notice once.
  useEffect(() => {
    if (!cancelledParam) return;
    const t = setTimeout(() => router.replace(`/dashboard/appointments/${id}`), 100);
    return () => clearTimeout(t);
  }, [cancelledParam, id, router]);

  const doctor = appt && typeof appt.doctor === "object" ? appt.doctor : null;
  const doctorId = doctor?._id || "";
  const today = dhakaToday();

  const loadRescheduleSlots = useCallback(
    async (nextDate: string) => {
      if (!doctorId) return;
      setRescheduleLoading(true);
      setRescheduleError("");
      const res = await api<DoctorDetail>(`/api/doctors/${doctorId}${qs({ date: nextDate })}`);
      if (res.ok && res.data) {
        setRescheduleSlots(res.data);
        setRescheduleSlot((cur) => (res.data!.bookedSlots.includes(cur) ? "" : cur));
      } else {
        setRescheduleSlots(null);
        setRescheduleError(res.message || "Could not load available slots for this date.");
      }
      setRescheduleLoading(false);
    },
    [doctorId]
  );

  const openReschedule = () => {
    if (!appt) return;
    const start = appt.date >= today ? appt.date : today;
    setRescheduleOpen(true);
    setRescheduleDate(start);
    setRescheduleSlot("");
    setRescheduleError("");
    void loadRescheduleSlots(start);
  };

  const onRescheduleDate = (nextDate: string) => {
    setRescheduleDate(nextDate);
    setRescheduleSlot("");
    setRescheduleError("");
    void loadRescheduleSlots(nextDate);
  };

  const saveReschedule = async () => {
    if (!rescheduleSlot) {
      setRescheduleError("Please choose a new time slot.");
      return;
    }
    setRescheduleSaving(true);
    setRescheduleError("");
    const res = await api<AppointmentDetail>(`/api/appointments/${id}`, {
      method: "PATCH",
      body: { date: rescheduleDate, timeSlot: rescheduleSlot },
    });
    setRescheduleSaving(false);
    if (res.ok && res.data) {
      setAppt((prev) => ({ ...(prev as AppointmentDetail), ...res.data }));
      setRescheduleOpen(false);
      setRescheduleSlot("");
      toast.success(`Rescheduled to ${formatDate(rescheduleDate, { weekday: "short", day: "numeric", month: "short" })} at ${rescheduleSlot}.`);
      return;
    }
    if (res.status === 409) {
      setRescheduleError(res.message);
      void loadRescheduleSlots(rescheduleDate);
      return;
    }
    setRescheduleError(res.message);
  };

  const saveReason = async () => {
    setSavingReason(true);
    const res = await api<AppointmentDetail>(`/api/appointments/${id}`, {
      method: "PATCH",
      body: { reason: reasonDraft.trim() },
    });
    setSavingReason(false);
    if (res.ok && res.data) {
      setAppt((prev) => ({ ...(prev as AppointmentDetail), ...res.data }));
      toast.success("Reason updated.");
    } else {
      toast.error(res.message);
    }
  };

  const payNow = async () => {
    setPaying(true);
    const res = await api<{ checkoutUrl: string }>(`/api/appointments/${id}/pay`, { method: "POST" });
    if (res.ok && res.data?.checkoutUrl) {
      toast.success("Redirecting to secure checkout…");
      window.location.assign(res.data.checkoutUrl);
      return;
    }
    setPaying(false);
    toast.error(res.message);
    void load();
  };

  const confirmCancel = async () => {
    setCancelling(true);
    const res = await api<AppointmentDetail>(`/api/appointments/${id}/cancel`, {
      method: "POST",
      body: { reason: cancelReason.trim() },
    });
    setCancelling(false);
    if (res.ok && res.data) {
      setCancelOpen(false);
      setCancelReason("");
      setAppt((prev) => ({ ...(prev as AppointmentDetail), ...res.data }));
      setRescheduleOpen(false);
      toast.success("Appointment cancelled. The slot has been released.");
      return;
    }
    toast.error(res.message);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    const res = await api<{ id: string }>(`/api/appointments/${id}`, { method: "DELETE" });
    setDeleting(false);
    if (res.ok) {
      setDeleteOpen(false);
      toast.success("Appointment deleted.");
      router.replace("/dashboard/appointments");
      return;
    }
    toast.error(res.message);
  };

  if (loading && !appt) {
    return <FullScreenLoader label="Loading appointment…" />;
  }

  if (notFound) {
    return (
      <div className="card mx-auto max-w-xl">
        <ErrorState
          message="This appointment doesn't exist or you don't have access to it."
          onRetry={() => router.replace("/dashboard/appointments")}
        />
      </div>
    );
  }

  if (error || !appt || !doctor) {
    return (
      <div className="card">
        <ErrorState message={error || "Could not load this appointment."} onRetry={() => void load()} />
      </div>
    );
  }

  const cancellable = ["PENDING", "PAID", "CONFIRMED"].includes(appt.status);
  const reschedulable = ["PENDING", "PAID", "CONFIRMED"].includes(appt.status);
  const deletable = ["CANCELLED", "DECLINED"].includes(appt.status) && appt.paymentStatus !== "PAID";
  const editableReason = ["PENDING", "PAID", "CONFIRMED"].includes(appt.status);

  const expiresAt = appt.expiresAt ? new Date(appt.expiresAt) : null;
  const minutesLeft = expiresAt ? Math.max(0, Math.ceil((expiresAt.getTime() - Date.now()) / 60000)) : 0;

  return (
    <div className="space-y-6">
      <Link href="/dashboard/appointments" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted transition hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" /> Back to my appointments
      </Link>

      {/* Verify / status banners */}
      {verifyState === "verifying" ? (
        <div className="flex items-center gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3.5 text-sm font-medium text-sky-900">
          <Spinner className="h-4 w-4" /> Verifying your payment securely with Stripe…
        </div>
      ) : null}
      {verifyState === "paid" ? (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <p className="font-semibold">Payment verified by our server</p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-emerald-800/90">{verifyMessage}</p>
          </div>
        </div>
      ) : null}
      {verifyState === "unpaid" || verifyState === "error" ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">Payment not confirmed yet</p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-amber-800/90">{verifyMessage}</p>
          </div>
        </div>
      ) : null}
      {cancelledParam ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">Checkout was cancelled</p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-amber-800/90">
              No money was taken. Your slot is still reserved for a short while — you can resume payment below before it
              is released automatically.
            </p>
          </div>
        </div>
      ) : null}

      {/* Header card */}
      <section className="card relative overflow-hidden p-6 sm:p-7">
        <div className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-brand-100/70 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-700 font-display text-xl font-semibold text-cream">
              {doctorName(doctor.name).replace(/^Dr\.?\s*/i, "").charAt(0)}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-700">Appointment details</p>
              <h1 className="mt-1 font-display text-[28px] font-semibold leading-tight text-ink sm:text-[34px]">
                {doctorName(doctor.name)}
              </h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
                <span className="font-semibold text-brand-700">{doctor.specialization || "General Physician"}</span>
                {doctor.clinic ? (
                  <>
                    <span className="text-line-strong">•</span>
                    <span className="inline-flex items-center gap-1 text-muted">
                      <MapPin className="h-3.5 w-3.5" /> {doctor.clinic}
                    </span>
                  </>
                ) : null}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={appt.status} />
            <PaymentPill status={appt.paymentStatus} />
            <span className="rounded-full border border-line bg-cream px-2.5 py-1 font-mono text-[11px] font-semibold text-muted">
              #{shortId(appt._id)}
            </span>
          </div>
        </div>

        <div className="relative mt-6 grid gap-3 border-t border-line pt-6 sm:grid-cols-3">
          <div className="flex items-start gap-3 rounded-2xl bg-cream px-4 py-3.5">
            <CalendarDays className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-700" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Date</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">
                {formatDate(appt.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-2xl bg-cream px-4 py-3.5">
            <Clock3 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-700" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Time slot</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">{appt.timeSlot}</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-2xl bg-cream px-4 py-3.5">
            <CreditCard className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-700" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Consultation fee</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">{formatMoneyExact(appt.fee)}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[1.12fr_0.88fr]">
        {/* Left column */}
        <div className="space-y-6">
          <section className="card p-6 sm:p-7">
            <div className="flex items-center gap-2.5">
              <FileText className="h-4.5 w-4.5 text-brand-700" />
              <h2 className="font-display text-[21px] font-semibold text-ink">Reason for visit</h2>
            </div>
            {editableReason ? (
              <>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={reasonDraft}
                  onChange={(e) => setReasonDraft(e.target.value)}
                  placeholder="Briefly describe your symptoms or concern…"
                  className="textarea mt-4 resize-none"
                />
                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-muted">{reasonDraft.length}/500</span>
                  <button
                    type="button"
                    onClick={() => void saveReason()}
                    disabled={savingReason || reasonDraft.trim() === (appt.reason || "")}
                    className="btn btn-outline btn-sm"
                  >
                    {savingReason ? <Spinner /> : null} Save reason
                  </button>
                </div>
              </>
            ) : (
              <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
                {appt.reason || "No reason was provided for this visit."}
              </p>
            )}

            {appt.doctorNotes ? (
              <div className="mt-6 rounded-2xl border border-brand-100 bg-brand-50 p-4 sm:p-5">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">
                  <StickyNote className="h-3.5 w-3.5" /> Doctor&apos;s notes
                </p>
                <p className="mt-2 whitespace-pre-line text-[14.5px] leading-relaxed text-brand-900">{appt.doctorNotes}</p>
              </div>
            ) : null}

            {appt.status === "CANCELLED" || appt.status === "DECLINED" ? (
              <div className="mt-6 rounded-2xl border border-red-100 bg-red-50/70 p-4 sm:p-5">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-red-700">
                  <XCircle className="h-3.5 w-3.5" /> {appt.status === "DECLINED" ? "Declined by doctor" : "Cancellation details"}
                </p>
                <p className="mt-2 text-[14px] leading-relaxed text-red-900/90">
                  {appt.cancelReason || "This appointment was cancelled."}
                  {appt.cancelledBy ? ` (by ${appt.cancelledBy})` : ""}
                </p>
                {appt.paymentStatus === "PAID" ? (
                  <p className="mt-1.5 text-[13px] leading-relaxed text-red-800/80">
                    This visit was already paid. Refunds are reviewed and processed manually by the DocSlot team.
                  </p>
                ) : null}
              </div>
            ) : null}
          </section>

          <section className="card p-6 sm:p-7">
            <div className="flex items-center gap-2.5">
              <CalendarClock className="h-4.5 w-4.5 text-brand-700" />
              <h2 className="font-display text-[21px] font-semibold text-ink">Appointment timeline</h2>
            </div>
            <p className="mt-1.5 text-[13px] text-muted">Every status change is recorded with who made it and when.</p>
            <div className="mt-6">
              <StatusTimeline history={appt.statusHistory} />
            </div>
          </section>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Payment summary */}
          <section className="card p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-[21px] font-semibold text-ink">Payment</h2>
              <PaymentPill status={appt.paymentStatus} />
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Consultation fee</dt>
                <dd className="font-semibold text-ink">{formatMoneyExact(appt.fee)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Amount paid</dt>
                <dd className="font-semibold text-ink">{appt.paymentStatus === "PAID" ? formatMoneyExact(appt.fee) : "—"}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Paid on</dt>
                <dd className="text-right font-medium text-ink-soft">{appt.paidAt ? formatDateTime(appt.paidAt) : "—"}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Transaction</dt>
                <dd className="max-w-[190px] break-all text-right font-mono text-[11.5px] font-semibold text-ink-soft">
                  {appt.transactionId || "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Booked on</dt>
                <dd className="text-right font-medium text-ink-soft">{formatDateTime(appt.createdAt)}</dd>
              </div>
            </dl>

            {appt.status === "PENDING" ? (
              <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <p className="flex items-center gap-2 text-[13px] font-semibold text-amber-900">
                  <Clock3 className="h-4 w-4" />
                  {minutesLeft > 0 ? `Slot held for about ${minutesLeft} more minute${minutesLeft === 1 ? "" : "s"}` : "Payment window ended"}
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-amber-800/90">
                  Complete payment to confirm this booking. If the window passes, the slot is released automatically.
                </p>
                <button type="button" onClick={() => void payNow()} disabled={paying || minutesLeft <= 0} className="btn btn-primary btn-md mt-3.5 w-full">
                  {paying ? <Spinner /> : <CreditCard className="h-4 w-4" />} Pay {formatMoney(appt.fee)} now
                </button>
              </div>
            ) : appt.paymentStatus === "PAID" ? (
              <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-emerald-50 px-4 py-3 text-[12.5px] leading-relaxed text-emerald-900">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                Payment verified with Stripe on our server — this booking is securely paid.
              </div>
            ) : null}
          </section>

          {/* Manage */}
          {cancellable || deletable ? (
            <section className="card p-6">
              <h2 className="font-display text-[21px] font-semibold text-ink">Manage appointment</h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                {reschedulable
                  ? "Need a different time? Reschedule for free, or cancel to release the slot."
                  : "This appointment is closed. Unpaid cancelled visits can be removed from your history."}
              </p>

              <div className="mt-5 space-y-2.5">
                {reschedulable ? (
                  <button
                    type="button"
                    onClick={() => (rescheduleOpen ? setRescheduleOpen(false) : openReschedule())}
                    className="btn btn-outline btn-md w-full"
                  >
                    <RefreshCw className="h-4 w-4" /> {rescheduleOpen ? "Close reschedule form" : "Reschedule appointment"}
                  </button>
                ) : null}
                {cancellable ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCancelReason("");
                      setCancelOpen(true);
                    }}
                    className="btn btn-danger-soft btn-md w-full"
                  >
                    <XCircle className="h-4 w-4" /> Cancel appointment
                  </button>
                ) : null}
                {deletable ? (
                  <button type="button" onClick={() => setDeleteOpen(true)} className="btn btn-danger-soft btn-md w-full">
                    <Trash2 className="h-4 w-4" /> Delete appointment
                  </button>
                ) : null}
              </div>

              {cancellable ? (
                <p className="mt-4 flex items-start gap-2 text-[12px] leading-relaxed text-muted">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {appt.paymentStatus === "PAID"
                    ? "Paid appointments can be cancelled, but they stay in your history. Refunds are processed manually."
                    : "Cancelling releases the slot immediately for other patients."}
                </p>
              ) : null}
            </section>
          ) : null}

          {/* Reschedule panel */}
          {rescheduleOpen && reschedulable ? (
            <section className="card p-6">
              <h2 className="font-display text-[21px] font-semibold text-ink">Pick a new time</h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                Currently booked for{" "}
                <span className="font-semibold text-ink-soft">
                  {formatDate(appt.date, { weekday: "short", day: "numeric", month: "short" })} at {appt.timeSlot}
                </span>
                . Choose a date and an open slot.
              </p>

              <div className="mt-5">
                <label htmlFor="rescheduleDate" className="label">
                  New date
                </label>
                <input
                  id="rescheduleDate"
                  type="date"
                  value={rescheduleDate}
                  min={rescheduleSlots?.today || today}
                  max={rescheduleSlots?.maxDate}
                  onChange={(e) => onRescheduleDate(e.target.value)}
                  className="input"
                />
              </div>

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[13px] font-semibold text-ink-soft">Available slots</p>
                  {rescheduleLoading ? (
                    <span className="inline-flex items-center gap-1.5 text-[11.5px] text-muted">
                      <Spinner className="h-3 w-3" /> Checking…
                    </span>
                  ) : null}
                </div>
                {rescheduleLoading ? (
                  <div className="grid grid-cols-2 gap-2">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="skeleton h-10 rounded-xl" />
                    ))}
                  </div>
                ) : rescheduleSlots ? (
                  <div className="grid grid-cols-2 gap-2">
                    {rescheduleSlots.timeSlots.map((s) => {
                      const booked = rescheduleSlots.bookedSlots.includes(s);
                      const active = rescheduleSlot === s;
                      return (
                        <button
                          key={s}
                          type="button"
                          disabled={booked}
                          onClick={() => {
                            setRescheduleSlot(s);
                            setRescheduleError("");
                          }}
                          className={`flex h-10 items-center justify-center rounded-xl border text-[13px] font-semibold transition ${
                            booked
                              ? "cursor-not-allowed border-line bg-cream-deep/70 text-muted/55 line-through"
                              : active
                                ? "border-brand-700 bg-brand-700 text-cream"
                                : "border-line-strong bg-white text-ink hover:border-brand-500"
                          }`}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>

              {rescheduleError ? (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] font-medium text-red-700">
                  {rescheduleError}
                </div>
              ) : null}

              <div className="mt-5 flex gap-2.5">
                <button type="button" onClick={() => setRescheduleOpen(false)} className="btn btn-outline btn-md flex-1">
                  Keep current time
                </button>
                <button type="button" onClick={() => void saveReschedule()} disabled={rescheduleSaving || !rescheduleSlot} className="btn btn-primary btn-md flex-1">
                  {rescheduleSaving ? <Spinner /> : null} Save new time
                </button>
              </div>
            </section>
          ) : null}

          {/* Doctor mini card */}
          <section className="card p-6">
            <div className="flex items-center gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-700 font-display text-lg font-semibold text-cream">
                {doctorName(doctor.name).replace(/^Dr\.?\s*/i, "").charAt(0)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-[19px] font-semibold text-ink">{doctorName(doctor.name)}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                  <BadgeCheck className="h-3.5 w-3.5 text-brand-600" /> {doctor.specialization || "Specialist"} ·{" "}
                  {doctor.experienceYears || 0} yrs
                </p>
              </div>
            </div>
            <Link href={`/doctors/${doctor._id}`} className="btn btn-outline btn-sm mt-4 w-full">
              View doctor profile
            </Link>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={() => void confirmCancel()}
        title="Cancel this appointment?"
        description={
          <div className="space-y-3">
            <p>
              Your slot on{" "}
              <span className="font-semibold text-ink">
                {formatDate(appt.date, { weekday: "short", day: "numeric", month: "short" })} at {appt.timeSlot}
              </span>{" "}
              will be released for other patients immediately.
              {appt.paymentStatus === "PAID"
                ? " Because this visit is already paid, it will stay in your history and a refund is reviewed manually."
                : " No payment has been taken."}
            </p>
            <div>
              <label htmlFor="cancelReason" className="label">
                Reason <span className="font-normal text-muted">(optional)</span>
              </label>
              <textarea
                id="cancelReason"
                rows={2}
                maxLength={300}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Schedule clash, feeling better…"
                className="textarea resize-none"
              />
            </div>
          </div>
        }
        confirmLabel="Yes, cancel appointment"
        cancelLabel="Keep appointment"
        tone="danger"
        loading={cancelling}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void confirmDelete()}
        title="Delete this appointment?"
        description="This unpaid cancelled appointment will be permanently removed from your history. This cannot be undone."
        confirmLabel="Delete permanently"
        cancelLabel="Keep it"
        tone="danger"
        loading={deleting}
      />
    </div>
  );
}

export default function AppointmentDetailPage() {
  return (
    <Suspense fallback={<FullScreenLoader label="Loading appointment…" />}>
      <AppointmentDetailView />
    </Suspense>
  );
}
