"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Info,
  Mail,
  Phone,
  RefreshCw,
  StickyNote,
  UserRound,
  Wallet,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/auth";
import {
  Avatar,
  ErrorState,
  FullScreenLoader,
  Modal,
  PaymentPill,
  Spinner,
  StatusPill,
  StatusTimeline,
} from "@/components/ui";
import { api, qs } from "@/lib/api";
import {
  dhakaToday,
  formatDate,
  formatDateTime,
  formatMoneyExact,
  relativeDayLabel,
  shortId,
} from "@/lib/format";
import type { Appointment, DoctorDetail } from "@/lib/types";

type DoctorAppointment = Omit<Appointment, "patient"> & {
  patient: { _id: string; name: string; email: string; phone?: string };
};

type ActionMode = "approve" | "decline" | "complete";

const ACTION_COPY: Record<ActionMode, { title: string; description: string; confirm: string; noteLabel: string; placeholder: string; tone: "primary" | "danger" | "success" }> = {
  approve: {
    title: "Approve this appointment?",
    description: "The patient has paid and is waiting for your confirmation. Approving locks the slot in your schedule.",
    confirm: "Yes, confirm appointment",
    noteLabel: "Message for the patient (optional)",
    placeholder: "e.g. Please arrive 10 minutes early and bring any previous test reports.",
    tone: "success",
  },
  decline: {
    title: "Decline this appointment?",
    description:
      "The slot will be released immediately. Because the patient has already paid, the DocSlot team will review a refund manually.",
    confirm: "Yes, decline booking",
    noteLabel: "Reason for declining",
    placeholder: "e.g. Emergency surgery scheduled at this time.",
    tone: "danger",
  },
  complete: {
    title: "Mark this consultation as completed?",
    description: "This records that the visit happened and closes the appointment. It cannot be reopened.",
    confirm: "Yes, mark completed",
    noteLabel: "Consultation summary (optional)",
    placeholder: "e.g. Prescribed medication, follow-up after 2 weeks.",
    tone: "success",
  },
};

export default function DoctorAppointmentDetailPage() {
  const params = useParams<{ id: string }>();
  const id = String(params.id || "");
  const router = useRouter();
  const { user } = useAuth();

  const [appt, setAppt] = useState<DoctorAppointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const [notesDraft, setNotesDraft] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  const [actionMode, setActionMode] = useState<ActionMode | null>(null);
  const [actionNote, setActionNote] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleSlot, setRescheduleSlot] = useState("");
  const [rescheduleSlots, setRescheduleSlots] = useState<DoctorDetail | null>(null);
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [rescheduleSaving, setRescheduleSaving] = useState(false);
  const [rescheduleError, setRescheduleError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);
    const res = await api<DoctorAppointment>(`/api/doctor/appointments/${id}`);
    if (res.ok && res.data) {
      setAppt(res.data);
      setNotesDraft(res.data.doctorNotes || "");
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

  const openAction = (mode: ActionMode) => {
    setActionMode(mode);
    setActionNote("");
    setActionError("");
  };

  const submitAction = async () => {
    if (!actionMode) return;
    if (actionMode === "decline" && actionNote.trim().length < 3) {
      setActionError("Please write a short reason so the patient understands why.");
      return;
    }
    setActionLoading(true);
    setActionError("");
    const res = await api<DoctorAppointment>(`/api/doctor/appointments/${id}/status`, {
      method: "PATCH",
      body: { action: actionMode, note: actionNote.trim() },
    });
    setActionLoading(false);
    if (res.ok && res.data) {
      setAppt(res.data);
      setNotesDraft(res.data.doctorNotes || "");
      setActionMode(null);
      setRescheduleOpen(false);
      const done =
        actionMode === "approve"
          ? "Appointment confirmed. The patient can now see it as confirmed."
          : actionMode === "decline"
            ? "Appointment declined and the slot was released."
            : "Appointment marked as completed.";
      toast.success(done);
      return;
    }
    if (res.status === 400 || res.status === 409) {
      setActionError(res.message);
      void load();
      return;
    }
    setActionError(res.message);
  };

  const saveNotes = async () => {
    setSavingNotes(true);
    const res = await api<DoctorAppointment>(`/api/doctor/appointments/${id}`, {
      method: "PATCH",
      body: { doctorNotes: notesDraft.trim() },
    });
    setSavingNotes(false);
    if (res.ok && res.data) {
      setAppt(res.data);
      setNotesDraft(res.data.doctorNotes || "");
      toast.success("Notes saved for the patient.");
      return;
    }
    toast.error(res.message);
  };

  const doctorId = user?._id || "";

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
    const today = dhakaToday();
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
    const res = await api<DoctorAppointment>(`/api/doctor/appointments/${id}`, {
      method: "PATCH",
      body: { date: rescheduleDate, timeSlot: rescheduleSlot },
    });
    setRescheduleSaving(false);
    if (res.ok && res.data) {
      setAppt(res.data);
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

  if (loading && !appt) {
    return <FullScreenLoader label="Loading appointment…" />;
  }

  if (notFound) {
    return (
      <div className="card mx-auto max-w-xl">
        <ErrorState message="This appointment doesn't exist or isn't assigned to you." onRetry={() => router.replace("/doctor/appointments")} />
      </div>
    );
  }

  if (error || !appt) {
    return (
      <div className="card">
        <ErrorState message={error || "Could not load this appointment."} onRetry={() => void load()} />
      </div>
    );
  }

  const patient = appt.patient;
  const today = dhakaToday();
  const canApprove = appt.status === "PAID";
  const canComplete = appt.status === "CONFIRMED";
  const canReschedule = ["PAID", "CONFIRMED"].includes(appt.status);
  const isClosed = ["COMPLETED", "CANCELLED", "DECLINED"].includes(appt.status);
  const actionCopy = actionMode ? ACTION_COPY[actionMode] : null;

  return (
    <div className="space-y-6">
      <Link href="/doctor/appointments" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted transition hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" /> Back to appointments
      </Link>

      {/* Header card */}
      <section className="card relative overflow-hidden p-6 sm:p-7">
        <div className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-brand-100/70 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div className="flex items-center gap-4">
            <Avatar name={patient?.name} size="lg" className="!h-14 !w-14 !text-lg" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-700">Patient appointment</p>
              <h1 className="mt-1 font-display text-[28px] font-semibold leading-tight text-ink sm:text-[34px]">
                {patient?.name || "Patient"}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
                {patient?.email ? (
                  <a href={`mailto:${patient.email}`} className="inline-flex items-center gap-1.5 hover:text-brand-700">
                    <Mail className="h-3.5 w-3.5" /> {patient.email}
                  </a>
                ) : null}
                {patient?.phone ? (
                  <a href={`tel:${patient.phone}`} className="inline-flex items-center gap-1.5 hover:text-brand-700">
                    <Phone className="h-3.5 w-3.5" /> {patient.phone}
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" /> No phone provided
                  </span>
                )}
              </div>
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
              <p className="mt-0.5 text-[11.5px] text-muted">{relativeDayLabel(appt.date, today)}</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-2xl bg-cream px-4 py-3.5">
            <Clock3 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-700" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Time slot</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">{appt.timeSlot}</p>
              <p className="mt-0.5 text-[11.5px] text-muted">Asia/Dhaka</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-2xl bg-cream px-4 py-3.5">
            <Wallet className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-700" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Consultation fee</p>
              <p className="mt-0.5 text-sm font-semibold text-ink">{formatMoneyExact(appt.fee)}</p>
              <p className="mt-0.5 text-[11.5px] text-muted">
                {appt.paymentStatus === "PAID" ? `Paid${appt.paidAt ? ` · ${formatDateTime(appt.paidAt)}` : ""}` : "Not paid yet"}
              </p>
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
            <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">
              {appt.reason || "The patient did not add a reason for this visit."}
            </p>

            {appt.status === "CANCELLED" || appt.status === "DECLINED" ? (
              <div className="mt-6 rounded-2xl border border-red-100 bg-red-50/70 p-4 sm:p-5">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-red-700">
                  <XCircle className="h-3.5 w-3.5" /> {appt.status === "DECLINED" ? "Declined by you" : "Cancelled"}
                </p>
                <p className="mt-2 text-[14px] leading-relaxed text-red-900/90">
                  {appt.cancelReason || "This appointment was cancelled."}
                  {appt.cancelledBy ? ` (by ${appt.cancelledBy})` : ""}
                </p>
              </div>
            ) : null}
          </section>

          <section className="card p-6 sm:p-7">
            <div className="flex items-center gap-2.5">
              <StickyNote className="h-4.5 w-4.5 text-brand-700" />
              <h2 className="font-display text-[21px] font-semibold text-ink">Notes for the patient</h2>
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              Instructions, preparation tips or a consultation summary. The patient sees this on their appointment page.
            </p>
            <textarea
              rows={4}
              maxLength={1000}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              disabled={isClosed && !appt.doctorNotes && appt.status !== "COMPLETED"}
              placeholder="e.g. Please bring your previous ECG reports and arrive 10 minutes early."
              className="textarea mt-4 resize-none"
            />
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <span className="text-[11px] text-muted">{notesDraft.length}/1000</span>
              <button
                type="button"
                onClick={() => void saveNotes()}
                disabled={savingNotes || notesDraft.trim() === (appt.doctorNotes || "")}
                className="btn btn-outline btn-sm"
              >
                {savingNotes ? <Spinner /> : null} Save notes
              </button>
            </div>
          </section>

          <section className="card p-6 sm:p-7">
            <div className="flex items-center gap-2.5">
              <CalendarClock className="h-4.5 w-4.5 text-brand-700" />
              <h2 className="font-display text-[21px] font-semibold text-ink">Appointment timeline</h2>
            </div>
            <p className="mt-1.5 text-[13px] text-muted">Every booking, payment and status change, recorded automatically.</p>
            <div className="mt-6">
              <StatusTimeline history={appt.statusHistory} />
            </div>
          </section>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Action panel */}
          <section className="card p-6">
            <h2 className="font-display text-[21px] font-semibold text-ink">Next step</h2>

            {canApprove ? (
              <>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                  This booking is <span className="font-semibold text-sky-700">paid and awaiting your confirmation</span>. Approve
                  it to confirm the slot, or decline it if you cannot take the visit.
                </p>
                <div className="mt-5 space-y-2.5">
                  <button type="button" onClick={() => openAction("approve")} className="btn btn-success btn-md w-full">
                    <CheckCircle2 className="h-4 w-4" /> Approve appointment
                  </button>
                  <button type="button" onClick={() => openAction("decline")} className="btn btn-danger-soft btn-md w-full">
                    <XCircle className="h-4 w-4" /> Decline appointment
                  </button>
                </div>
              </>
            ) : canComplete ? (
              <>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                  This visit is <span className="font-semibold text-emerald-700">confirmed</span>. Once the consultation is
                  done, mark it as completed so it closes cleanly.
                </p>
                <button type="button" onClick={() => openAction("complete")} className="btn btn-primary btn-md mt-5 w-full">
                  <BadgeCheck className="h-4 w-4" /> Mark as completed
                </button>
              </>
            ) : appt.status === "PENDING" ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[13px] leading-relaxed text-amber-900">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <p>
                  The patient has booked this slot but hasn&apos;t completed payment yet. Nothing to do for now — the slot is
                  held for 30 minutes and is released automatically if payment doesn&apos;t arrive.
                </p>
              </div>
            ) : appt.status === "COMPLETED" ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-brand-100 bg-brand-50 p-4 text-[13px] leading-relaxed text-brand-900">
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                <p>
                  Completed{appt.completedAt ? ` on ${formatDateTime(appt.completedAt)}` : ""}. This visit is closed and
                  counted in your completed consultations.
                </p>
              </div>
            ) : (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-red-100 bg-red-50/70 p-4 text-[13px] leading-relaxed text-red-900">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                <p>
                  This appointment is {appt.status === "DECLINED" ? "declined" : "cancelled"} and closed. The slot has been
                  released for other patients.
                </p>
              </div>
            )}

            {canReschedule ? (
              <div className="mt-4 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => (rescheduleOpen ? setRescheduleOpen(false) : openReschedule())}
                  className="btn btn-outline btn-md w-full"
                >
                  <RefreshCw className="h-4 w-4" /> {rescheduleOpen ? "Close reschedule form" : "Reschedule appointment"}
                </button>
              </div>
            ) : null}
          </section>

          {/* Reschedule panel */}
          {rescheduleOpen && canReschedule ? (
            <section className="card p-6">
              <h2 className="font-display text-[21px] font-semibold text-ink">Pick a new time</h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                Currently booked for{" "}
                <span className="font-semibold text-ink-soft">
                  {formatDate(appt.date, { weekday: "short", day: "numeric", month: "short" })} at {appt.timeSlot}
                </span>
                . The patient will see the new time immediately.
              </p>

              <div className="mt-5">
                <label htmlFor="doctor-reschedule-date" className="label">
                  New date
                </label>
                <input
                  id="doctor-reschedule-date"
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
                <button
                  type="button"
                  onClick={() => void saveReschedule()}
                  disabled={rescheduleSaving || !rescheduleSlot}
                  className="btn btn-primary btn-md flex-1"
                >
                  {rescheduleSaving ? <Spinner /> : null} Save new time
                </button>
              </div>
            </section>
          ) : null}

          {/* Patient card */}
          <section className="card p-6">
            <div className="flex items-center gap-2.5">
              <UserRound className="h-4.5 w-4.5 text-brand-700" />
              <h2 className="font-display text-[21px] font-semibold text-ink">Patient</h2>
            </div>
            <div className="mt-4 flex items-center gap-3.5">
              <Avatar name={patient?.name} size="md" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink">{patient?.name || "Patient"}</p>
                <p className="truncate text-xs text-muted">{patient?.email}</p>
              </div>
            </div>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Phone</dt>
                <dd className="font-medium text-ink-soft">{patient?.phone || "Not provided"}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Booked on</dt>
                <dd className="font-medium text-ink-soft">{formatDateTime(appt.createdAt)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Transaction</dt>
                <dd className="max-w-[170px] break-all text-right font-mono text-[11.5px] font-semibold text-ink-soft">
                  {appt.transactionId || "—"}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>

      {/* Action modal */}
      <Modal
        open={actionMode !== null}
        onClose={actionLoading ? () => undefined : () => setActionMode(null)}
        title={actionCopy?.title || ""}
        description={actionCopy?.description}
        size="sm"
      >
        <div className="space-y-4">
          {actionError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-red-700">
              {actionError}
            </div>
          ) : null}
          <div>
            <label htmlFor="action-note" className="label">
              {actionCopy?.noteLabel}{" "}
              {actionMode !== "decline" ? <span className="font-normal text-muted">(optional)</span> : null}
            </label>
            <textarea
              id="action-note"
              rows={3}
              maxLength={500}
              value={actionNote}
              onChange={(e) => {
                setActionNote(e.target.value);
                setActionError("");
              }}
              placeholder={actionCopy?.placeholder}
              className="textarea resize-none"
            />
          </div>
          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setActionMode(null)} disabled={actionLoading} className="btn btn-outline btn-md">
              Keep as is
            </button>
            <button
              type="button"
              onClick={() => void submitAction()}
              disabled={actionLoading}
              className={`btn btn-md ${actionCopy?.tone === "danger" ? "btn-danger" : "btn-primary"}`}
            >
              {actionLoading ? <Spinner /> : null} {actionCopy?.confirm}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
