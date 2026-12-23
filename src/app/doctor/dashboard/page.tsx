"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Plus,
  Sparkles,
  Stethoscope,
  Wallet,
} from "lucide-react";
import { PageHeading } from "@/components/DashboardShell";
import { RevenueBars, StatusDonut } from "@/components/charts";
import { useAuth } from "@/components/auth";
import { Avatar, EmptyState, ErrorState, StatCard, StatusPill } from "@/components/ui";
import { api } from "@/lib/api";
import { dhakaToday, firstName, formatDate, formatMoney, greeting, relativeDayLabel } from "@/lib/format";
import type { PatientDashboardData } from "@/lib/types";

export default function DoctorDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<PatientDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await api<PatientDashboardData>("/api/doctor/dashboard");
    if (res.ok && res.data) {
      setData(res.data);
    } else {
      setError(res.message);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const cards = data?.cards;
  const today = dhakaToday();

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow={
          <>
            <Sparkles className="h-3.5 w-3.5" /> {greeting()}, {firstName(user?.name)}
          </>
        }
        title="Your practice at a glance."
        subtitle="Review paid bookings waiting for your confirmation, track upcoming visits and see how your earnings are growing."
        actions={
          <Link href="/doctor/appointments" className="btn btn-primary btn-md">
            <CalendarDays className="h-4 w-4" /> Manage appointments
          </Link>
        }
      />

      {error && !data ? (
        <div className="card">
          <ErrorState message={error} onRetry={() => void load()} />
        </div>
      ) : (
        <>
          {/* Awaiting confirmation callout */}
          {loading ? (
            <div className="skeleton h-[92px] w-full rounded-3xl" />
          ) : cards && cards.awaitingConfirmation > 0 ? (
            <section className="card relative flex flex-col items-start justify-between gap-4 overflow-hidden border-sky-200 bg-sky-50/70 p-5 sm:flex-row sm:items-center sm:p-6">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                  <BellRing className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-[21px] font-semibold text-ink">
                    {cards.awaitingConfirmation} paid booking{cards.awaitingConfirmation === 1 ? " is" : "s are"} waiting for
                    your confirmation
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                    The patient has already paid. Approve the visit to lock it in, or decline it if you are unavailable.
                  </p>
                </div>
              </div>
              <Link href="/doctor/appointments?status=PAID" className="btn btn-primary btn-md shrink-0">
                Review now <ArrowRight className="h-4 w-4" />
              </Link>
            </section>
          ) : cards && cards.todayAppointments > 0 ? (
            <section className="flex items-start gap-3 rounded-2xl border border-brand-100 bg-brand-50/70 px-4 py-3.5 text-sm text-brand-900">
              <CalendarCheck2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-700" />
              <p>
                <span className="font-semibold">You have {cards.todayAppointments} appointment(s) today.</span> Open your
                schedule to check patient notes and mark visits as completed.
              </p>
            </section>
          ) : null}

          {/* Stats */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total earnings"
              value={formatMoney(cards?.totalEarnings)}
              hint={`${cards?.paidAppointments ?? 0} verified payment(s)`}
              icon={Wallet}
              tone="brand"
              loading={loading}
            />
            <StatCard
              label="Awaiting confirmation"
              value={cards?.awaitingConfirmation ?? 0}
              hint="Paid visits that need your approval"
              icon={Clock3}
              tone="sky"
              loading={loading}
            />
            <StatCard
              label="Upcoming confirmed"
              value={cards?.upcomingConfirmed ?? 0}
              hint="Confirmed visits from today onward"
              icon={CalendarCheck2}
              tone="emerald"
              loading={loading}
            />
            <StatCard
              label="Completed visits"
              value={cards?.completed ?? 0}
              hint={`Out of ${cards?.totalAppointments ?? 0} total appointment(s)`}
              icon={CheckCircle2}
              tone="coral"
              loading={loading}
            />
          </div>

          {/* Charts */}
          {loading ? (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="skeleton h-[340px] w-full rounded-3xl" />
              <div className="skeleton h-[340px] w-full rounded-3xl" />
            </div>
          ) : data ? (
            <div className="grid gap-6 lg:grid-cols-2">
              <RevenueBars data={data.monthlyEarnings} />
              <StatusDonut data={data.statusDistribution} />
            </div>
          ) : null}

          {/* Recent appointments */}
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
              <div>
                <h2 className="font-display text-[20px] font-semibold text-ink">Latest bookings</h2>
                <p className="mt-0.5 text-xs text-muted">The five most recent appointments on your schedule</p>
              </div>
              <Link
                href="/doctor/appointments"
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand-700 hover:underline"
              >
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
            ) : !data || data.recentAppointments.length === 0 ? (
              <EmptyState
                icon={Stethoscope}
                title="No appointments yet"
                description="When patients book a visit with you, their appointments will appear here for you to confirm and complete."
              />
            ) : (
              <ul className="divide-y divide-line/70">
                {data.recentAppointments.map((appt) => {
                  const patient = typeof appt.patient === "object" ? appt.patient : null;
                  return (
                    <li key={appt._id}>
                      <Link
                        href={`/doctor/appointments/${appt._id}`}
                        className="flex items-center gap-3.5 px-5 py-4 transition hover:bg-cream/70 sm:px-6"
                      >
                        <Avatar name={patient?.name} size="md" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">{patient?.name || "Patient"}</p>
                          <p className="mt-0.5 truncate text-xs text-muted">
                            {formatDate(appt.date, { weekday: "short", day: "numeric", month: "short" })} · {appt.timeSlot} ·{" "}
                            {relativeDayLabel(appt.date, today)}
                          </p>
                        </div>
                        <div className="hidden text-right sm:block">
                          <p className="text-sm font-semibold text-ink">{formatMoney(appt.fee)}</p>
                          <p className="mt-0.5 text-[11px] text-muted">{appt.paymentStatus === "PAID" ? "Paid" : "Unpaid"}</p>
                        </div>
                        <StatusPill status={appt.status} short />
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="flex items-center gap-2 text-xs text-muted">
            <CalendarClock className="h-3.5 w-3.5" />
            Earnings only include payments verified by our server through Stripe. Unpaid and cancelled bookings are excluded.
          </div>
        </>
      )}
    </div>
  );
}
