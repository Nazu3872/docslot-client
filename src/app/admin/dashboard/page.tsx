"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  ReceiptText,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { PageHeading } from "@/components/DashboardShell";
import { AppointmentsArea, RevenueBars, SpecializationBars, StatusDonut } from "@/components/charts";
import { useAuth } from "@/components/auth";
import { Avatar, EmptyState, ErrorState, StatCard, StatusPill } from "@/components/ui";
import { api } from "@/lib/api";
import { doctorName, firstName, formatDate, formatMoney, greeting, shortId } from "@/lib/format";
import type { AdminDashboardData } from "@/lib/types";

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await api<AdminDashboardData>("/api/admin/dashboard");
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

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow={
          <>
            <Sparkles className="h-3.5 w-3.5" /> {greeting()}, {firstName(user?.name)}
          </>
        }
        title="The whole platform, on one screen."
        subtitle="Track revenue, bookings, doctors and patients in real time. Every number below is aggregated live from the database."
        actions={
          <>
            <Link href="/admin/users" className="btn btn-outline btn-md">
              <Users className="h-4 w-4" /> Manage users
            </Link>
            <Link href="/admin/payments" className="btn btn-primary btn-md">
              <ReceiptText className="h-4 w-4" /> View payments
            </Link>
          </>
        }
      />

      {error && !data ? (
        <div className="card">
          <ErrorState message={error} onRetry={() => void load()} />
        </div>
      ) : (
        <>
          {/* Needs attention strip */}
          {loading ? (
            <div className="skeleton h-[84px] w-full rounded-3xl" />
          ) : cards &&
            (cards.awaitingConfirmation > 0 || cards.pendingPayment > 0 || cards.blockedUsers > 0) ? (
            <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                  <ShieldAlert className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-[20px] font-semibold text-ink">Worth a look today</h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    {[
                      cards.awaitingConfirmation > 0 ? `${cards.awaitingConfirmation} paid booking(s) waiting for doctor confirmation` : "",
                      cards.pendingPayment > 0 ? `${cards.pendingPayment} booking(s) pending payment` : "",
                      cards.blockedUsers > 0 ? `${cards.blockedUsers} blocked account(s)` : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    .
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href="/admin/appointments?status=PAID" className="btn btn-outline btn-sm">
                  Awaiting confirmation <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link href="/admin/appointments?status=PENDING" className="btn btn-outline btn-sm">
                  Pending payment
                </Link>
              </div>
            </section>
          ) : null}

          {/* Stats */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total revenue"
              value={formatMoney(cards?.totalRevenue)}
              hint={`${cards?.paidPayments ?? 0} verified payment(s)`}
              icon={Wallet}
              tone="brand"
              loading={loading}
            />
            <StatCard
              label="Total appointments"
              value={cards?.totalAppointments ?? 0}
              hint={`${cards?.completed ?? 0} completed so far`}
              icon={CalendarDays}
              tone="coral"
              loading={loading}
            />
            <StatCard
              label="Patients"
              value={cards?.totalPatients ?? 0}
              hint={`${cards?.blockedUsers ?? 0} blocked account(s)`}
              icon={Users}
              tone="sky"
              loading={loading}
            />
            <StatCard
              label="Doctors"
              value={cards?.totalDoctors ?? 0}
              hint="Verified specialists on the platform"
              icon={Stethoscope}
              tone="emerald"
              loading={loading}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Awaiting confirmation"
              value={cards?.awaitingConfirmation ?? 0}
              hint="Paid, waiting for the doctor"
              icon={Clock3}
              tone="amber"
              loading={loading}
            />
            <StatCard
              label="Pending payment"
              value={cards?.pendingPayment ?? 0}
              hint="Holding a slot for up to 30 min"
              icon={ReceiptText}
              tone="amber"
              loading={loading}
            />
            <StatCard
              label="Confirmed upcoming"
              value={cards?.confirmedUpcoming ?? 0}
              hint="Confirmed visits from today onward"
              icon={CalendarCheck2}
              tone="emerald"
              loading={loading}
            />
            <StatCard
              label="Completed"
              value={cards?.completed ?? 0}
              hint="Finished consultations"
              icon={CheckCircle2}
              tone="brand"
              loading={loading}
            />
          </div>

          {/* Charts */}
          {loading ? (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="skeleton h-[350px] w-full rounded-3xl" />
              <div className="skeleton h-[350px] w-full rounded-3xl" />
            </div>
          ) : data ? (
            <>
              <div className="grid gap-6 lg:grid-cols-2">
                <RevenueBars
                  data={data.monthlyRevenue}
                  title="Platform revenue"
                  subtitle="Verified Stripe payments over the last 6 months"
                />
                <StatusDonut data={data.statusDistribution} />
              </div>

              <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
                <AppointmentsArea data={data.monthlyAppointments} />
                <SpecializationBars data={data.specializationDistribution} />
              </div>
            </>
          ) : null}

          {/* Recent appointments + top doctors */}
          <div className="grid items-start gap-6 xl:grid-cols-[1.25fr_0.75fr]">
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
                <div>
                  <h2 className="font-display text-[20px] font-semibold text-ink">Recent appointments</h2>
                  <p className="mt-0.5 text-xs text-muted">The latest bookings across all doctors and patients</p>
                </div>
                <Link
                  href="/admin/appointments"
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
                        <div className="skeleton h-4 w-44" />
                        <div className="skeleton h-3 w-32" />
                      </div>
                      <div className="skeleton h-6 w-24 rounded-full" />
                    </div>
                  ))}
                </div>
              ) : !data || data.recentAppointments.length === 0 ? (
                <EmptyState
                  icon={CalendarDays}
                  title="No appointments yet"
                  description="When patients start booking visits, the latest ones will show up here."
                />
              ) : (
                <ul className="divide-y divide-line/70">
                  {data.recentAppointments.map((appt) => {
                    const patient = typeof appt.patient === "object" ? appt.patient : null;
                    const doctor = typeof appt.doctor === "object" ? appt.doctor : null;
                    return (
                      <li key={appt._id}>
                        <Link
                          href={`/admin/appointments?search=${appt._id}`}
                          className="flex items-center gap-3.5 px-5 py-4 transition hover:bg-cream/70 sm:px-6"
                        >
                          <Avatar name={patient?.name} size="md" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-ink">
                              {patient?.name || "Patient"}{" "}
                              <span className="font-normal text-muted">with</span> {doctorName(doctor?.name)}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-muted">
                              {formatDate(appt.date, { weekday: "short", day: "numeric", month: "short" })} · {appt.timeSlot} ·{" "}
                              {formatMoney(appt.fee)} · #{shortId(appt._id)}
                            </p>
                          </div>
                          <StatusPill status={appt.status} short className="hidden sm:inline-flex" />
                          <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                <div>
                  <h2 className="flex items-center gap-2 font-display text-[20px] font-semibold text-ink">
                    <TrendingUp className="h-4.5 w-4.5 text-coral-500" /> Top doctors
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">Ranked by revenue from paid &amp; completed visits</p>
                </div>
              </div>

              {loading ? (
                <div className="space-y-4 p-5">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="skeleton h-10 w-10 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <div className="skeleton h-4 w-36" />
                        <div className="skeleton h-3 w-24" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : !data || data.topDoctors.length === 0 ? (
                <EmptyState icon={Stethoscope} title="No doctor revenue yet" description="Paid appointments will rank doctors here." />
              ) : (
                <ol className="divide-y divide-line/70">
                  {data.topDoctors.map((doc, i) => (
                    <li key={doc.doctorId || doc.name || i} className="flex items-center gap-3 px-5 py-3.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-[13px] font-bold ${
                          i === 0 ? "bg-coral-500 text-white" : "bg-cream-deep text-ink-soft"
                        }`}
                      >
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">{doctorName(doc.name)}</p>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {doc.specialization || "Specialist"} · {doc.appointments} visit{doc.appointments === 1 ? "" : "s"}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold text-brand-800">{formatMoney(doc.revenue)}</p>
                        <p className="mt-0.5 flex items-center justify-end gap-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">
                          <BadgeCheck className="h-3 w-3 text-brand-600" /> revenue
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
