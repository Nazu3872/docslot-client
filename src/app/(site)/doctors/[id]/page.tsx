"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseMedical,
  CalendarDays,
  ChevronRight,
  Clock3,
  CreditCard,
  MapPin,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { useAuth } from "@/components/auth";
import { Avatar, EmptyState, ErrorState, Spinner } from "@/components/ui";
import { api, qs } from "@/lib/api";
import {
  addDays,
  dhakaToday,
  doctorName,
  formatDate,
  formatMoney,
  formatMoneyExact,
  formatMonthShort,
  formatWeekdayShort,
} from "@/lib/format";
import type { DoctorDetail } from "@/lib/types";

const SLOT_HOLD_NOTE = "Your slot is held for 30 minutes while you pay. If payment is not completed, the slot is released automatically.";

export default function DoctorDetailPage() {
  const params = useParams<{ id: string }>();
  const id = String(params.id || "");
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [detail, setDetail] = useState<DoctorDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const [date, setDate] = useState("");
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slot, setSlot] = useState("");
  const [reason, setReason] = useState("");
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState("");

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);
    const res = await api<DoctorDetail>(`/api/doctors/${id}`);
    if (res.ok && res.data) {
      setDetail(res.data);
      setDate(res.data.date);
      setBookedSlots(res.data.bookedSlots);
    } else if (res.status === 404) {
      setNotFound(true);
    } else {
      setError(res.message);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const loadAvailability = useCallback(
    async (nextDate: string) => {
      setSlotsLoading(true);
      const res = await api<DoctorDetail>(`/api/doctors/${id}${qs({ date: nextDate })}`);
      if (res.ok && res.data) {
        setBookedSlots(res.data.bookedSlots);
        setSlot((cur) => (res.data!.bookedSlots.includes(cur) ? "" : cur));
      } else {
        toast.error(res.message || "Could not refresh available slots.");
      }
      setSlotsLoading(false);
    },
    [id]
  );

  const onPickDate = (nextDate: string) => {
    if (nextDate === date) return;
    setDate(nextDate);
    setSlot("");
    setBookingError("");
    void loadAvailability(nextDate);
  };

  const dateChips = useMemo(() => {
    const today = detail?.today || dhakaToday();
    return Array.from({ length: 14 }, (_, i) => addDays(today, i));
  }, [detail?.today]);

  const handleBook = async () => {
    setBookingError("");
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/doctors/${id}`)}`);
      return;
    }
    if (user.role !== "patient") {
      setBookingError("Only patient accounts can book appointments.");
      return;
    }
    if (!slot) {
      setBookingError("Please choose a time slot first.");
      return;
    }
    setBooking(true);
    const res = await api<{ appointment: { _id: string }; checkoutUrl: string }>("/api/appointments", {
      method: "POST",
      body: { doctorId: id, date, timeSlot: slot, reason: reason.trim() },
    });
    if (res.ok && res.data?.checkoutUrl) {
      toast.success("Slot reserved! Redirecting to secure checkout…");
      window.location.assign(res.data.checkoutUrl);
      return;
    }
    if (res.status === 401) {
      router.push(`/login?next=${encodeURIComponent(`/doctors/${id}`)}`);
      return;
    }
    setBooking(false);
    if (res.status === 409) {
      setBookingError("That slot was just taken by someone else. We refreshed the available times for you.");
      setSlot("");
      void loadAvailability(date);
      toast.error("This slot was just booked. Please pick another time.");
      return;
    }
    setBookingError(res.message);
    toast.error(res.message);
  };

  if (loading) {
    return (
      <div className="container-x py-10">
        <div className="skeleton h-4 w-56" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_420px]">
          <div className="card space-y-5 p-7">
            <div className="flex items-center gap-5">
              <div className="skeleton h-24 w-24 rounded-full" />
              <div className="flex-1 space-y-3">
                <div className="skeleton h-7 w-56" />
                <div className="skeleton h-4 w-36" />
                <div className="skeleton h-4 w-48" />
              </div>
            </div>
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-11/12" />
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton h-36 w-full rounded-2xl" />
          </div>
          <div className="card space-y-4 p-6">
            <div className="skeleton h-6 w-48" />
            <div className="flex gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton h-20 w-16 rounded-2xl" />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="skeleton h-11 rounded-xl" />
              ))}
            </div>
            <div className="skeleton h-11 w-full rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="container-x py-20">
        <div className="card mx-auto max-w-xl">
          <EmptyState
            icon={Stethoscope}
            title="Doctor not found"
            description="This profile may have been removed or is no longer accepting appointments."
            action={
              <Link href="/doctors" className="btn btn-primary btn-md">
                Browse all doctors
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="container-x py-20">
        <div className="card mx-auto max-w-xl">
          <ErrorState message={error || "Could not load this doctor's profile."} onRetry={() => void loadDetail()} />
        </div>
      </div>
    );
  }

  const doctor = detail.doctor;
  const slots = detail.timeSlots;
  const availableCount = slots.filter((s) => !bookedSlots.includes(s)).length;
  const isPatient = user?.role === "patient";
  const canBook = isPatient && !booking;

  return (
    <div>
      <section className="border-b border-line bg-white">
        <div className="container-x py-6 sm:py-8">
          <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted" aria-label="Breadcrumb">
            <Link href="/" className="transition hover:text-brand-700">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/doctors" className="transition hover:text-brand-700">
              Find doctors
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-ink-soft">{doctorName(doctor.name)}</span>
          </nav>
        </div>
      </section>

      <section className="container-x py-8 sm:py-10">
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_420px]">
          {/* Left: profile */}
          <div className="space-y-6">
            <div className="card relative overflow-hidden p-6 sm:p-8">
              <div
                className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-brand-100/70 blur-3xl"
                aria-hidden="true"
              />
              <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start">
                <Avatar name={doctor.name} size="xl" className="!h-24 !w-24 !text-3xl" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11.5px] font-semibold text-brand-800">
                      <BadgeCheck className="h-3.5 w-3.5" /> Verified specialist
                    </span>
                    <span className="inline-flex items-center rounded-full border border-line bg-cream px-2.5 py-1 text-[11.5px] font-semibold text-ink-soft">
                      {doctor.specialization || "General Physician"}
                    </span>
                  </div>
                  <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-ink sm:text-[40px]">
                    {doctorName(doctor.name)}
                  </h1>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-soft">
                    <MapPin className="h-4 w-4 text-brand-700" /> {doctor.clinic || "DocSlot Clinic"}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-3 py-1.5 text-xs font-semibold text-ink-soft">
                      <BriefcaseMedical className="h-3.5 w-3.5 text-brand-600" /> {doctor.experienceYears || 0} years experience
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-coral-200 bg-coral-50 px-3 py-1.5 text-xs font-semibold text-coral-700">
                      <CreditCard className="h-3.5 w-3.5" /> {formatMoney(doctor.fee)} per visit
                    </span>
                  </div>
                </div>
              </div>

              <div className="relative mt-8 border-t border-line pt-6">
                <h2 className="font-display text-xl font-semibold text-ink">About {doctorName(doctor.name)}</h2>
                <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">
                  {doctor.bio || "This specialist is available for consultations through DocSlot."}
                </p>
              </div>

              <div className="relative mt-8 grid gap-3 border-t border-line pt-6 sm:grid-cols-2">
                {[
                  { icon: Stethoscope, label: "Specialty", value: doctor.specialization || "General Physician" },
                  { icon: MapPin, label: "Clinic / hospital", value: doctor.clinic || "DocSlot Clinic" },
                  { icon: BriefcaseMedical, label: "Experience", value: `${doctor.experienceYears || 0} years` },
                  { icon: CalendarDays, label: "Booking window", value: "Up to 30 days ahead" },
                ].map((item) => (
                  <div key={item.label} className="flex items-start gap-3 rounded-2xl bg-cream px-4 py-3.5">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700 shadow-soft">
                      <item.icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">{item.label}</p>
                      <p className="mt-0.5 text-sm font-semibold text-ink">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card p-6 sm:p-8">
              <h2 className="font-display text-xl font-semibold text-ink">How booking works</h2>
              <ol className="mt-5 space-y-5">
                {[
                  {
                    title: "Pick a date and time",
                    text: "Only genuinely open slots are shown. Booked slots are greyed out in real time.",
                  },
                  {
                    title: "Pay securely through Stripe",
                    text: "Your slot is held for 30 minutes while you complete checkout. Test card: 4242 4242 4242 4242.",
                  },
                  {
                    title: "Get confirmed by the doctor",
                    text: "After the server verifies your payment, the doctor confirms the appointment. Follow every step from your dashboard.",
                  },
                ].map((step, i) => (
                  <li key={step.title} className="flex gap-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-700 font-display text-sm font-semibold text-cream">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">{step.title}</p>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-ink-soft">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Right: booking panel */}
          <aside className="card sticky top-24 overflow-hidden">
            <div className="flex items-end justify-between gap-4 border-b border-line bg-cream/60 px-6 py-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">Book an appointment</p>
                <h2 className="mt-1 font-display text-[24px] font-semibold leading-tight text-ink">Choose your slot</h2>
              </div>
              <div className="text-right">
                <p className="font-display text-[28px] font-semibold leading-none text-ink">{formatMoney(doctor.fee)}</p>
                <p className="mt-1 text-[11px] text-muted">per visit</p>
              </div>
            </div>

            <div className="space-y-6 px-6 py-6">
              {/* Date */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <p className="text-[13px] font-semibold text-ink-soft">1. Pick a date</p>
                  <span className="text-[11.5px] text-muted">Next 14 days</span>
                </div>
                <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                  {dateChips.map((d) => {
                    const active = d === date;
                    const isToday = d === (detail.today || dhakaToday());
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => onPickDate(d)}
                        aria-pressed={active}
                        className={`relative flex w-[62px] shrink-0 flex-col items-center rounded-2xl border py-2.5 transition ${
                          active
                            ? "border-brand-700 bg-brand-700 text-cream shadow-[0_12px_22px_-12px_rgba(11,93,84,0.9)]"
                            : "border-line-strong bg-white text-ink hover:border-brand-500"
                        }`}
                      >
                        <span className={`text-[10.5px] font-bold uppercase tracking-wider ${active ? "text-cream/75" : "text-muted"}`}>
                          {formatWeekdayShort(d)}
                        </span>
                        <span className="font-display text-[22px] font-semibold leading-tight">{formatDate(d, { day: "numeric" })}</span>
                        <span className={`text-[10.5px] font-medium ${active ? "text-cream/75" : "text-muted"}`}>{formatMonthShort(d)}</span>
                        {isToday ? <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-coral-500" /> : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Slots */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <p className="text-[13px] font-semibold text-ink-soft">2. Pick a time</p>
                  <span className="text-[11.5px] text-muted">
                    {slotsLoading ? "Checking…" : `${availableCount} of ${slots.length} open`}
                  </span>
                </div>
                {slotsLoading ? (
                  <div className="grid grid-cols-2 gap-2">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div key={i} className="skeleton h-11 rounded-xl" />
                    ))}
                  </div>
                ) : availableCount === 0 ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-[13px] leading-relaxed text-amber-900">
                    Every slot on {formatDate(date, { weekday: "long", day: "numeric", month: "long" })} is booked. Please
                    pick another date.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {slots.map((s) => {
                      const booked = bookedSlots.includes(s);
                      const active = slot === s;
                      return (
                        <button
                          key={s}
                          type="button"
                          disabled={booked}
                          onClick={() => {
                            setSlot(s);
                            setBookingError("");
                          }}
                          aria-pressed={active}
                          className={`flex h-11 items-center justify-center gap-1.5 rounded-xl border text-[13px] font-semibold transition ${
                            booked
                              ? "cursor-not-allowed border-line bg-cream-deep/70 text-muted/60 line-through"
                              : active
                                ? "border-brand-700 bg-brand-700 text-cream shadow-[0_10px_20px_-12px_rgba(11,93,84,0.9)]"
                                : "border-line-strong bg-white text-ink hover:border-brand-500 hover:text-brand-800"
                          }`}
                        >
                          <Clock3 className={`h-3.5 w-3.5 ${booked ? "opacity-40" : active ? "text-cream/80" : "text-muted"}`} />
                          {s}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Reason */}
              <div>
                <label htmlFor="reason" className="mb-2 block text-[13px] font-semibold text-ink-soft">
                  3. Reason for visit <span className="font-normal text-muted">(optional)</span>
                </label>
                <textarea
                  id="reason"
                  rows={3}
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Briefly describe your symptoms or concern…"
                  className="textarea resize-none"
                />
                <p className="mt-1 text-right text-[11px] text-muted">{reason.length}/500</p>
              </div>

              {/* Summary */}
              <div className="rounded-2xl bg-cream px-4 py-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ink-soft">Selected slot</span>
                  <span className="font-semibold text-ink">
                    {slot ? `${formatDate(date, { weekday: "short", day: "numeric", month: "short" })}, ${slot}` : "Not chosen yet"}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-ink-soft">Consultation fee</span>
                  <span className="font-semibold text-ink">{formatMoneyExact(doctor.fee)}</span>
                </div>
                <div className="my-3 h-px bg-line" />
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-ink">Total to pay</span>
                  <span className="font-display text-2xl font-semibold text-brand-800">{formatMoneyExact(doctor.fee)}</span>
                </div>
              </div>

              {bookingError ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium leading-relaxed text-red-700">
                  {bookingError}
                </div>
              ) : null}

              {authLoading ? (
                <div className="skeleton h-12 w-full rounded-full" />
              ) : !user ? (
                <button
                  type="button"
                  onClick={() => router.push(`/login?next=${encodeURIComponent(`/doctors/${id}`)}`)}
                  className="btn btn-primary h-12 w-full text-[15px]"
                >
                  Sign in to book this slot <ArrowRight className="h-4 w-4" />
                </button>
              ) : !isPatient ? (
                <div className="space-y-3">
                  <button type="button" disabled className="btn btn-primary h-12 w-full text-[15px]">
                    Only patient accounts can book
                  </button>
                  <p className="text-center text-xs leading-relaxed text-muted">
                    You are signed in as {user.role}. Sign in with a patient account to book an appointment.
                  </p>
                </div>
              ) : (
                <button type="button" onClick={() => void handleBook()} disabled={!canBook} className="btn btn-primary h-12 w-full text-[15px]">
                  {booking ? (
                    <>
                      <Spinner /> Reserving your slot…
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-4 w-4" /> {slot ? `Book & pay ${formatMoney(doctor.fee)}` : "Choose a time slot"}
                    </>
                  )}
                </button>
              )}

              <p className="flex items-start gap-2 text-[12px] leading-relaxed text-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                {SLOT_HOLD_NOTE}
              </p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
