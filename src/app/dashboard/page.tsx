"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck2,
  CalendarDays,
  ChevronRight,
  Clock3,
  MapPin,
  Plus,
  Sparkles,
  Stethoscope,
  Wallet,
} from "lucide-react";
import { PageHeading } from "@/components/DashboardShell";
import { useAuth } from "@/components/auth";
import { Avatar, EmptyState, ErrorState, PaymentPill, StatCard, StatusPill } from "@/components/ui";
import { api } from "@/lib/api";
import {
  dhakaToday,
  doctorName,
  firstName,
  formatDate,
  formatDateTime,
  formatMoney,
  greeting,
  parseDateStr,
  relativeDayLabel,
} from "@/lib/format";
import type { Appointment, AppointmentDetail, Pagination, Payment, SpecializationStat } from "@/lib/types";

function daysUntil(dateStr: string, today: string): number {
  return Math.round((parseDateStr(dateStr).getTime() - parseDateStr(today).getTime()) / 86400000);
}

export default function PatientOverviewPage() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [specializations, setSpecializations] = useState<SpecializationStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const [apptRes, payRes, specRes] = await Promise.all([
      api<Appointment[]>("/api/appointments?limit=50&sort=date_asc"),
      api<Payment[]>("/api/payments?limit=50"),
      api<SpecializationStat[]>("/api/public/specializations"),
    ]);
    if (apptRes.ok && apptRes.data) setAppointments(apptRes.data);
    if (payRes.ok && payRes.data) setPayments(payRes.data);
    if (specRes.ok && specRes.data) setSpecializations(specRes.data);
    if (!apptRes.ok || !payRes.ok) setError(apptRes.message || payRes.message || "Could not load your dashboard.");
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const today = dhakaToday();

  const summary = useMemo(() => {
    const upcoming = appointments
      .filter((a) => (a.status === "CONFIRMED" || a.status === "PAID") && a.date >= today)
      .sort((a, b) => (a.date + a.timeSlot).localeCompare(b.date + b.timeSlot));
    const pending = appointments.filter((a) => a.status === "PENDING");
    const completed = appointments.filter((a) => a.status === "COMPLETED");
    const totalPaid = payments.filter((p) => p.status === "PAID").reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const recent = [...appointments]
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
      .slice(0, 5);
    return { upcoming, pending, completed, totalPaid, recent };
  }, [appointments, payments, today]);

  const next = summary.upcoming[0] as AppointmentDetail | undefined;
  const nextDoctor = next && typeof next.doctor === "object" ? next.doctor : null;

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow={
          <>
            <Sparkles className="h-3.5 w-3.5" /> {greeting()}, {firstName(user?.name)}
          </>
        }
        title="Your health, in one calm place."
        subtitle="See what's coming up, settle pending payments and keep every consultation in one tidy timeline."
        actions={
          <>
            <Link href="/dashboard/payments" className="btn btn-outline btn-md">
              <Wallet className="h-4 w-4" /> Payments
            </Link>
            <Link href="/doctors" className="btn btn-primary btn-md">
              <Plus className="h-4 w-4" /> Book appointment
            </Link>
          </>
        }
      />

      {error ? (
        <div className="card">
          <ErrorState message={error} onRetry={() => void load()} />
        </div>
      ) : (
        <>
          {/* Next appointment hero */}
          {loading ? (
            <div className="skeleton h-[190px] w-full rounded-[28px]" />
          ) : next && nextDoctor ? (
            <section className="relative overflow-hidden rounded-[28px] bg-brand-950 p-6 text-cream shadow-lift sm:p-8">
              <div
                className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-brand-700/50 blur-3xl"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-coral-500/20 blur-2xl"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.08]"
                style={{ backgroundImage: "radial-gradient(#fff 1.2px, transparent 1.2px)", backgroundSize: "22px 22px" }}
                aria-hidden="true"
              />
              <div className="relative grid items-center gap-7 lg:grid-cols-[1fr_auto]">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-brand-200">Next appointment</span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-1 text-[11px] font-semibold text-cream/85">
                      <CalendarCheck2 className="h-3.5 w-3.5 text-coral-300" />
                      {relativeDayLabel(next.date, today)}
                    </span>
                    <StatusPill status={next.status} short />
                  </div>

                  <div className="mt-5 flex items-center gap-4">
                    <Avatar name={nextDoctor.name} size="lg" className="!h-14 !w-14 !text-lg" />
                    <div className="min-w-0">
                      <p className="font-display text-[26px] font-semibold leading-tight text-cream sm:text-[30px]">
                        {doctorName(nextDoctor.name)}
                      </p>
                      <p className="mt-1 text-sm text-cream/65">
                        {nextDoctor.specialization || "General Physician"}
                        {nextDoctor.clinic ? ` · ${nextDoctor.clinic}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-cream/85">
                    <span className="inline-flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-brand-300" />
                      {formatDate(next.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Clock3 className="h-4 w-4 text-brand-300" />
                      {next.timeSlot}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <Wallet className="h-4 w-4 text-brand-300" />
                      {formatMoney(next.fee)} · {next.paymentStatus === "PAID" ? "Paid" : "Unpaid"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <Link href={`/dashboard/appointments/${next._id}`} className="btn h-11 bg-cream px-5 text-brand-900 hover:bg-white">
                    View details <ArrowRight className="h-4 w-4" />
                  </Link>
                  {nextDoctor.clinic ? (
                    <span className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 px-4 text-[13px] text-cream/75">
                      <MapPin className="h-3.5 w-3.5" /> {nextDoctor.clinic}
                    </span>
                  ) : null}
                </div>
              </div>
            </section>
          ) : (
            <section className="card flex flex-col items-center justify-between gap-5 p-7 text-center sm:flex-row sm:text-left">
              <div className="flex items-center gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                  <Stethoscope className="h-6 w-6" />
                </span>
                <div>
                  <h2 className="font-display text-[22px] font-semibold text-ink">No upcoming visits yet</h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    Find a verified specialist and lock a slot that fits your day — it only takes a couple of minutes.
                  </p>
                </div>
              </div>
              <Link href="/doctors" className="btn btn-primary btn-md shrink-0">
                Find a doctor <ArrowUpRight className="h-4 w-4" />
              </Link>
            </section>
          )}

          {/* Stats */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Upcoming visits"
              value={summary.upcoming.length}
              hint="Paid or confirmed appointments ahead"
              icon={CalendarCheck2}
              tone="brand"
              loading={loading}
            />
            <StatCard
              label="Awaiting payment"
              value={summary.pending.length}
              hint="Pending bookings hold the slot for 30 min"
              icon={Clock3}
              tone="amber"
              loading={loading}
            />
            <StatCard
              label="Completed visits"
              value={summary.completed.length}
              hint="Consultations finished so far"
              icon={Stethoscope}
              tone="sky"
              loading={loading}
            />
            <StatCard
              label="Total paid"
              value={formatMoney(summary.totalPaid)}
              hint={`${payments.filter((p) => p.status === "PAID").length} successful payment(s)`}
              icon={Wallet}
              tone="coral"
              loading={loading}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            {/* Recent appointments */}
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
                <div>
                  <h2 className="font-display text-[20px] font-semibold text-ink">Recent appointments</h2>
                  <p className="mt-0.5 text-xs text-muted">Your latest bookings and their current status</p>
                </div>
                <Link href="/dashboard/appointments" className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand-700 hover:underline">
                  View all <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {loading ? (
                <div className="divide-y divide-line/70">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4 px-5 py-4 sm:px-6">
                      <div className="skeleton h-10 w-10 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <div className="skeleton h-4 w-40" />
                        <div className="skeleton h-3 w-28" />
                      </div>
                      <div className="skeleton h-6 w-24 rounded-full" />
                    </div>
                  ))}
                </div>
              ) : summary.recent.length === 0 ? (
                <EmptyState
                  icon={CalendarDays}
                  title="No appointments yet"
                  description="Once you book a doctor, your visits will appear here with live status updates."
                  action={
                    <Link href="/doctors" className="btn btn-primary btn-sm">
                      Book your first appointment
                    </Link>
                  }
                />
              ) : (
                <ul className="divide-y divide-line/70">
                  {summary.recent.map((appt) => {
                    const doctor = typeof appt.doctor === "object" ? appt.doctor : null;
                    return (
                      <li key={appt._id}>
                        <Link
                          href={`/dashboard/appointments/${appt._id}`}
                          className="flex items-center gap-3.5 px-5 py-4 transition hover:bg-cream/70 sm:px-6"
                        >
                          <Avatar name={doctor?.name} size="md" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-ink">{doctorName(doctor?.name)}</p>
                            <p className="mt-0.5 truncate text-xs text-muted">
                              {formatDate(appt.date, { weekday: "short", day: "numeric", month: "short" })} · {appt.timeSlot}
                              {doctor?.specialization ? ` · ${doctor.specialization}` : ""}
                            </p>
                          </div>
                          <div className="hidden text-right sm:block">
                            <p className="text-sm font-semibold text-ink">{formatMoney(appt.fee)}</p>
                            <p className="mt-0.5 text-[11px] text-muted">{formatDateTime(appt.createdAt)}</p>
                          </div>
                          <StatusPill status={appt.status} short className="hidden md:inline-flex" />
                          <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Right column */}
            <div className="space-y-6">
              <section className="card overflow-hidden">
                <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                  <div>
                    <h2 className="font-display text-[20px] font-semibold text-ink">Recent payments</h2>
                    <p className="mt-0.5 text-xs text-muted">Verified through Stripe</p>
                  </div>
                  <Link href="/dashboard/payments" className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand-700 hover:underline">
                    All <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {loading ? (
                  <div className="space-y-3 p-5">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="flex items-center justify-between gap-3">
                        <div className="space-y-2">
                          <div className="skeleton h-4 w-32" />
                          <div className="skeleton h-3 w-24" />
                        </div>
                        <div className="skeleton h-6 w-16 rounded-full" />
                      </div>
                    ))}
                  </div>
                ) : payments.length === 0 ? (
                  <EmptyState
                    icon={Wallet}
                    title="No payments yet"
                    description="When you pay for an appointment, the receipt shows up here."
                  />
                ) : (
                  <ul className="divide-y divide-line/70">
                    {payments.slice(0, 4).map((payment) => {
                      const doctor = typeof payment.doctor === "object" ? payment.doctor : null;
                      const appt = typeof payment.appointment === "object" ? payment.appointment : null;
                      return (
                        <li key={payment._id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">{doctorName(doctor?.name)}</p>
                            <p className="mt-0.5 truncate text-xs text-muted">
                              {appt ? `${formatDate(appt.date, { day: "numeric", month: "short" })} · ${appt.timeSlot}` : "Consultation"}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-sm font-semibold text-ink">{formatMoney(payment.amount)}</p>
                            <PaymentPill status={payment.status} className="mt-1 !px-2 !py-0.5 !text-[10.5px]" />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <section className="card p-5">
                <h2 className="font-display text-[20px] font-semibold text-ink">Browse by specialty</h2>
                <p className="mt-1 text-xs text-muted">Jump straight to the right specialist.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {specializations.length === 0
                    ? Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-8 w-24 rounded-full" />)
                    : specializations.slice(0, 8).map((s) => (
                        <Link
                          key={s.name}
                          href={`/doctors?specialization=${encodeURIComponent(s.name)}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
                        >
                          {s.name}
                          <span className="text-[10.5px] font-medium text-muted">{s.doctors}</span>
                        </Link>
                      ))}
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
