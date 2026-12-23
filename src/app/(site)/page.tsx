"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  Check,
  Clock3,
  Quote,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserCheck,
} from "lucide-react";
import { DoctorCard } from "@/components/DoctorCard";
import { specialtyIcon } from "@/components/SpecialtyIcon";
import { Avatar, CardGridSkeleton, Spinner } from "@/components/ui";
import { api, qs } from "@/lib/api";
import { addDays, dhakaToday, doctorName, formatDate, formatMoney, relativeDayLabel } from "@/lib/format";
import type { Doctor, PublicStats, SpecializationStat } from "@/lib/types";

const STEPS = [
  {
    n: "01",
    icon: Search,
    title: "Find your doctor",
    text: "Search by name, specialty or clinic. Every profile shows real experience, consultation fee and the slots that are actually open.",
  },
  {
    n: "02",
    icon: CalendarCheck2,
    title: "Pick a slot & pay securely",
    text: "Choose a date and time that fits your day. Your slot is held for 30 minutes while you pay through Stripe Checkout.",
  },
  {
    n: "03",
    icon: ShieldCheck,
    title: "Get confirmed and walk in",
    text: "Once the server verifies your payment, the doctor confirms the visit. Track every step from your personal dashboard.",
  },
];

const WHY_POINTS = [
  {
    icon: CalendarClock,
    title: "A slot can only be booked once",
    text: "A database-level unique rule locks each doctor's date and time the moment someone starts booking — even if two patients click at the same second.",
  },
  {
    icon: ShieldCheck,
    title: "Payments confirmed by the server",
    text: "The browser never decides that a payment succeeded. Stripe's response is checked on our API before an appointment can move to paid.",
  },
  {
    icon: UserCheck,
    title: "Three roles, one clear flow",
    text: "Patients book and track, doctors confirm and complete, admins manage people, doctors and every payment in one place.",
  },
];

const SLOT_BOARD = [
  { time: "09:00 AM", state: "open" },
  { time: "10:00 AM", state: "booked" },
  { time: "11:00 AM", state: "open" },
  { time: "02:00 PM", state: "selected" },
  { time: "03:00 PM", state: "booked" },
  { time: "04:00 PM", state: "open" },
] as const;

const QUOTES = [
  {
    text: "I booked a cardiologist for my father at 11 pm and had a confirmed slot before midnight. No phone calls, no waiting on hold.",
    name: "Ayesha Siddiqua",
    role: "Patient",
  },
  {
    text: "The slot was held while I paid, so nobody else could grab it. Seeing the payment verified instantly made me trust it.",
    name: "Rakib Hasan",
    role: "Patient",
  },
  {
    text: "As a doctor I only see paid, verified requests, and I can confirm or decline them in one tap between patients.",
    name: "Farhana Rahman",
    role: "Cardiologist",
  },
];

export default function HomePage() {
  const router = useRouter();
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [specializations, setSpecializations] = useState<SpecializationStat[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const [statsRes, specRes, docsRes] = await Promise.all([
      api<PublicStats>("/api/public/stats"),
      api<SpecializationStat[]>("/api/public/specializations"),
      api<Doctor[]>("/api/doctors?limit=4&sort=experience_desc"),
    ]);
    if (statsRes.ok && statsRes.data) setStats(statsRes.data);
    if (specRes.ok && specRes.data) setSpecializations(specRes.data);
    if (docsRes.ok && docsRes.data) setDoctors(docsRes.data);
    if (!statsRes.ok || !specRes.ok || !docsRes.ok) {
      setError("Some live information couldn't load right now. Please try again.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    router.push(`/doctors${qs({ search: query.trim(), specialization: specialty })}`);
  };

  const demoDate = addDays(dhakaToday(), 2);

  return (
    <div className="overflow-hidden">
      {/* ───────────────────────── Hero ───────────────────────── */}
      <section className="relative">
        <div
          className="pointer-events-none absolute -right-40 -top-44 h-[620px] w-[620px] rounded-full bg-brand-100/80 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -left-40 top-64 h-[420px] w-[420px] rounded-full bg-coral-100/60 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage: "radial-gradient(rgba(11,93,84,0.18) 1px, transparent 1px)",
            backgroundSize: "26px 26px",
            maskImage: "radial-gradient(ellipse at 30% 20%, black 0%, transparent 62%)",
            WebkitMaskImage: "radial-gradient(ellipse at 30% 20%, black 0%, transparent 62%)",
          }}
          aria-hidden="true"
        />

        <div className="container-x relative grid items-center gap-14 pb-20 pt-12 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10 lg:pb-28 lg:pt-20">
          {/* Left */}
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-brand-800 shadow-soft backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-coral-400 opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-coral-500" />
              </span>
              {stats
                ? `Now booking · ${stats.doctors} verified doctors across ${stats.specializations} specialties`
                : "Now booking · Verified specialists, real open slots"}
            </span>

            <h1 className="mt-6 font-display text-[42px] font-semibold leading-[1.02] tracking-[-0.03em] text-ink sm:text-6xl lg:text-[68px]">
              Find the right doctor.
              <br />
              <span className="relative inline-block italic text-brand-700">
                Book the right time.
                <svg
                  viewBox="0 0 320 14"
                  className="absolute -bottom-2 left-0 h-3 w-full text-coral-400"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d="M4 9.5C72 3.5 178 2.5 316 7.5" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-[16.5px] leading-relaxed text-ink-soft sm:text-[17px]">
              Skip the phone queue. Browse verified specialists, lock a time slot that fits your day and pay securely
              online — your appointment is held the moment you book.
            </p>

            <form onSubmit={onSearch} className="mt-8 rounded-[22px] border border-line bg-white p-2 shadow-card sm:rounded-full">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1 sm:flex-[1.15]">
                  <Stethoscope className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-700" />
                  <select
                    aria-label="Specialty"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="h-12 w-full cursor-pointer appearance-none rounded-2xl border-0 bg-transparent pl-10 pr-8 text-sm font-medium text-ink focus:outline-none sm:rounded-full"
                  >
                    <option value="">All specialties</option>
                    {specializations.map((s) => (
                      <option key={s.name} value={s.name}>
                        {s.name} ({s.doctors})
                      </option>
                    ))}
                  </select>
                </div>
                <span className="hidden h-7 w-px bg-line sm:block" aria-hidden="true" />
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    aria-label="Search doctors"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Doctor, specialty or clinic"
                    className="h-12 w-full rounded-2xl border-0 bg-transparent pl-10 pr-4 text-sm text-ink placeholder:text-muted/80 focus:outline-none sm:rounded-full"
                  />
                </div>
                <button type="submit" className="btn btn-primary h-12 px-6 sm:px-7">
                  Search <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-[13px] text-ink-soft">
              <span className="inline-flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-brand-800">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                Verified specialists
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-brand-800">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                Secure Stripe checkout
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-100 text-brand-800">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                Slots held for 30 minutes
              </span>
            </div>
          </div>

          {/* Right — CSS-built appointment card composition */}
          <div className="relative mx-auto h-[470px] w-full max-w-[500px] animate-fade-up sm:h-[540px] [animation-delay:120ms]">
            <div className="absolute inset-x-2 bottom-6 top-6 overflow-hidden rounded-[48px] bg-gradient-to-br from-brand-800 via-brand-700 to-brand-950 shadow-lift">
              <div className="absolute -left-16 -top-16 h-56 w-56 rounded-full border border-white/10" aria-hidden="true" />
              <div className="absolute -left-6 -top-6 h-36 w-36 rounded-full border border-white/10" aria-hidden="true" />
              <div className="absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-coral-500/25 blur-2xl" aria-hidden="true" />
              <div
                className="absolute inset-0 opacity-[0.16]"
                style={{ backgroundImage: "radial-gradient(#fff 1.2px, transparent 1.2px)", backgroundSize: "18px 18px" }}
                aria-hidden="true"
              />
              <span className="absolute left-7 top-5 select-none font-display text-7xl font-semibold text-white/10" aria-hidden="true">
                +
              </span>
              <span className="absolute bottom-8 right-9 select-none font-display text-6xl font-semibold text-white/10" aria-hidden="true">
                +
              </span>
            </div>

            {/* Main appointment card */}
            <div className="absolute left-1/2 top-1/2 z-10 w-[284px] -translate-x-1/2 -translate-y-[52%] -rotate-2 rounded-[28px] bg-white p-5 shadow-lift transition-transform duration-500 hover:rotate-0 sm:w-[338px] sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">Upcoming appointment</p>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Confirmed
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3.5">
                <Avatar name="Farhana Rahman" size="xl" className="!h-14 !w-14 !text-lg sm:!h-16 sm:!w-16 sm:!text-xl" />
                <div className="min-w-0">
                  <p className="truncate font-display text-[19px] font-semibold leading-tight text-ink">Dr. Farhana Rahman</p>
                  <p className="mt-0.5 text-[12.5px] font-medium text-brand-700">Cardiologist</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-muted">
                    <BadgeCheck className="h-3.5 w-3.5 text-brand-600" /> Verified specialist
                  </p>
                </div>
              </div>

              <div className="my-4 h-px bg-line" />

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-cream p-3">
                  <CalendarDays className="h-4 w-4 text-brand-700" />
                  <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">Date</p>
                  <p className="mt-0.5 text-[13px] font-semibold text-ink">
                    {formatDate(demoDate, { weekday: "short", day: "numeric", month: "short" })}
                  </p>
                </div>
                <div className="rounded-2xl bg-cream p-3">
                  <Clock3 className="h-4 w-4 text-brand-700" />
                  <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">Time</p>
                  <p className="mt-0.5 text-[13px] font-semibold text-ink">10:00 AM</p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between rounded-2xl bg-brand-50 px-4 py-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-brand-700/70">Consultation fee</p>
                  <p className="font-display text-[22px] font-semibold leading-tight text-brand-900">$60.00</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                  <Check className="h-3 w-3" strokeWidth={3} /> Paid
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between text-[11px] text-muted">
                <span>Booking ref</span>
                <span className="font-mono font-semibold tracking-wide text-ink-soft">#DS-482913</span>
              </div>
            </div>

            {/* Floating card: slot lock */}
            <div className="absolute right-0 top-0 z-20 flex w-[198px] animate-float items-center gap-3 rounded-2xl border border-line bg-white/95 p-3 shadow-lift backdrop-blur sm:-right-3 sm:top-3 sm:w-[222px]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <CalendarCheck2 className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold leading-tight text-ink">Slot locked for 30 min</p>
                <p className="mt-0.5 text-[11px] text-muted">No double bookings, ever</p>
              </div>
            </div>

            {/* Floating card: payment verified */}
            <div className="absolute bottom-0 left-0 z-20 flex w-[202px] animate-float-delay items-center gap-3 rounded-2xl border border-line bg-white/95 p-3 shadow-lift backdrop-blur sm:-left-4 sm:bottom-2 sm:w-[228px]">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-coral-50 text-coral-600">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold leading-tight text-ink">Payment verified</p>
                <p className="mt-0.5 text-[11px] text-muted">Checked on the server</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────────────── Specialties ───────────────────────── */}
      <section id="specialties" className="scroll-mt-24 py-16 sm:py-20">
        <div className="container-x">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <span className="eyebrow">
                <Sparkles className="h-3.5 w-3.5" /> Browse by specialty
              </span>
              <h2 className="mt-3 max-w-xl font-display text-3xl font-semibold leading-tight text-ink sm:text-[42px]">
                Start with what hurts. <span className="text-brand-700">We&apos;ll find who heals.</span>
              </h2>
            </div>
            <Link href="/doctors" className="btn btn-outline btn-md self-start sm:self-auto">
              All doctors <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          {error ? (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <span>{error}</span>
              <button type="button" onClick={() => void load()} className="btn btn-outline btn-sm">
                {loading ? <Spinner /> : null} Retry
              </button>
            </div>
          ) : null}

          <div className="mt-9 grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="card flex items-center gap-3.5 p-4">
                    <div className="skeleton h-12 w-12 rounded-2xl" />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton h-3.5 w-24" />
                      <div className="skeleton h-3 w-16" />
                    </div>
                  </div>
                ))
              : specializations.map((s) => {
                  const Icon = specialtyIcon(s.name);
                  return (
                    <Link
                      key={s.name}
                      href={`/doctors${qs({ specialization: s.name })}`}
                      className="card group flex items-center gap-3.5 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift sm:p-5"
                    >
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-700 group-hover:text-cream">
                        <Icon className="h-[22px] w-[22px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">{s.name}</span>
                        <span className="mt-0.5 block text-xs text-muted">
                          {s.doctors} doctor{s.doctors === 1 ? "" : "s"} · from {formatMoney(s.minFee)}
                        </span>
                      </span>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-muted transition group-hover:text-brand-700" />
                    </Link>
                  );
                })}
          </div>
        </div>
      </section>

      {/* ───────────────────────── How it works ───────────────────────── */}
      <section id="how-it-works" className="scroll-mt-20 border-y border-line bg-white py-20 sm:py-24">
        <div className="container-x">
          <div className="mx-auto max-w-2xl text-center">
            <span className="eyebrow justify-center">
              <CalendarClock className="h-3.5 w-3.5" /> How it works
            </span>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-ink sm:text-[42px]">
              Three steps from symptom to seen.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              DocSlot takes the guesswork out of booking. No phone calls, no waiting rooms without a time, no unclear
              payment status.
            </p>
          </div>

          <div className="relative mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
            <div
              className="absolute left-[17%] right-[17%] top-7 hidden border-t-2 border-dashed border-line-strong md:block"
              aria-hidden="true"
            />
            {STEPS.map((step) => (
              <div key={step.n} className="relative text-center md:text-left">
                <div className="relative z-10 mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-700 text-cream shadow-[0_14px_28px_-14px_rgba(11,93,84,0.9)] md:mx-0">
                  <step.icon className="h-6 w-6" />
                </div>
                <p className="mt-5 font-display text-[13px] font-semibold uppercase tracking-[0.22em] text-coral-600">
                  Step {step.n}
                </p>
                <h3 className="mt-2 font-display text-2xl font-semibold text-ink">{step.title}</h3>
                <p className="mt-2.5 text-[14.5px] leading-relaxed text-ink-soft">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────────────────── Why DocSlot ───────────────────────── */}
      <section id="why-docslot" className="scroll-mt-24 py-20 sm:py-24">
        <div className="container-x">
          <div className="relative overflow-hidden rounded-[40px] bg-brand-950 px-6 py-12 text-cream shadow-lift sm:px-10 sm:py-14 lg:px-16 lg:py-16">
            <div
              className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-700/50 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-32 left-10 h-80 w-80 rounded-full bg-coral-500/15 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{ backgroundImage: "radial-gradient(#fff 1.2px, transparent 1.2px)", backgroundSize: "22px 22px" }}
              aria-hidden="true"
            />

            <div className="relative grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr]">
              <div>
                <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-coral-400" /> Why DocSlot
                </span>
                <h2 className="mt-4 font-display text-3xl font-semibold leading-[1.08] text-cream sm:text-[42px]">
                  No queues. No phone tag.
                  <br />
                  <span className="italic text-coral-300">No double bookings.</span>
                </h2>
                <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-cream/70">
                  Most booking tools stop at a nice form. DocSlot is built around the rules a real clinic needs — so
                  patients, doctors and admins can all trust the same record.
                </p>

                <ul className="mt-8 space-y-6">
                  {WHY_POINTS.map((point) => (
                    <li key={point.title} className="flex gap-4">
                      <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.07] text-brand-200">
                        <point.icon className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="font-display text-[19px] font-semibold text-cream">{point.title}</h3>
                        <p className="mt-1 text-[14px] leading-relaxed text-cream/65">{point.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Slot board visual */}
              <div className="relative mx-auto w-full max-w-[440px]">
                <div className="rounded-[28px] border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar name="Farhana Rahman" size="sm" />
                      <div>
                        <p className="text-sm font-semibold text-cream">Dr. Farhana Rahman</p>
                        <p className="text-[11.5px] text-cream/60">Cardiologist · {relativeDayLabel(dhakaToday())}</p>
                      </div>
                    </div>
                    <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-cream/80">
                      8 slots a day
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-2.5">
                    {SLOT_BOARD.map((slot) =>
                      slot.state === "selected" ? (
                        <div
                          key={slot.time}
                          className="flex flex-col items-center justify-center rounded-xl border border-coral-400 bg-coral-500 px-2 py-3 text-center text-white shadow-[0_12px_24px_-12px_rgba(238,106,69,0.9)]"
                        >
                          <span className="text-[12.5px] font-bold">{slot.time}</span>
                          <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-white/85">
                            <Check className="h-3 w-3" strokeWidth={3} /> Selected
                          </span>
                        </div>
                      ) : slot.state === "booked" ? (
                        <div
                          key={slot.time}
                          className="flex flex-col items-center justify-center rounded-xl border border-white/[0.07] bg-white/[0.03] px-2 py-3 text-center"
                        >
                          <span className="text-[12.5px] font-semibold text-cream/35 line-through">{slot.time}</span>
                          <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-cream/30">Booked</span>
                        </div>
                      ) : (
                        <div
                          key={slot.time}
                          className="flex flex-col items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] px-2 py-3 text-center transition hover:border-cream/40 hover:bg-white/10"
                        >
                          <span className="text-[12.5px] font-semibold text-cream/90">{slot.time}</span>
                          <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-brand-200">Open</span>
                        </div>
                      )
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-4 text-[11px] text-cream/60">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full border border-white/40 bg-white/10" /> Open
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-coral-500" /> Selected
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-white/20" /> Booked
                    </span>
                  </div>
                  <p className="mt-3 text-[12.5px] leading-relaxed text-cream/70">
                    Each slot can be booked only once. The database rejects a second booking even if two people click
                    at the same moment.
                  </p>
                </div>

                <div className="absolute -right-2 -top-4 rotate-3 rounded-2xl border border-white/15 bg-brand-800 px-3.5 py-2 text-[11.5px] font-semibold text-cream shadow-lift sm:-right-4">
                  DB-level lock <span className="text-coral-300">✓</span>
                </div>
              </div>
            </div>

            <div className="relative mt-12 grid grid-cols-2 gap-6 border-t border-white/10 pt-8 sm:grid-cols-4">
              {[
                { label: "Verified doctors", value: stats?.doctors },
                { label: "Specialties", value: stats?.specializations },
                { label: "Patients served", value: stats?.patients },
                { label: "Visits completed", value: stats?.completedAppointments },
              ].map((item) => (
                <div key={item.label}>
                  <p className="font-display text-4xl font-semibold text-cream">
                    {loading ? <span className="inline-block h-9 w-16 animate-pulse rounded-lg bg-white/10 align-middle" /> : `${item.value ?? 0}+`}
                  </p>
                  <p className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-cream/55">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────────────── Featured doctors ───────────────────────── */}
      <section className="pb-8 sm:pb-12">
        <div className="container-x">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <span className="eyebrow">
                <Stethoscope className="h-3.5 w-3.5" /> Meet the specialists
              </span>
              <h2 className="mt-3 max-w-xl font-display text-3xl font-semibold leading-tight text-ink sm:text-[42px]">
                Doctors patients keep coming back to.
              </h2>
            </div>
            <Link href="/doctors" className="btn btn-outline btn-md self-start sm:self-auto">
              View all doctors <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-9">
            {loading ? (
              <CardGridSkeleton count={4} className="lg:grid-cols-4" />
            ) : doctors.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {doctors.map((doctor) => (
                  <DoctorCard key={doctor._id} doctor={doctor} />
                ))}
              </div>
            ) : (
              <div className="card p-10 text-center text-sm text-muted">
                Doctor profiles are being prepared. Please check back shortly or{" "}
                <Link href="/doctors" className="font-semibold text-brand-700 underline">
                  browse all doctors
                </Link>
                .
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ───────────────────────── Quotes ───────────────────────── */}
      <section className="py-16 sm:py-20">
        <div className="container-x">
          <div className="mx-auto max-w-2xl text-center">
            <span className="eyebrow justify-center">
              <Quote className="h-3.5 w-3.5" /> Kind words
            </span>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-ink sm:text-[40px]">
              Calm on both sides of the screen.
            </h2>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {QUOTES.map((q) => (
              <figure key={q.name} className="card flex flex-col p-6">
                <Quote className="h-6 w-6 text-coral-400" />
                <blockquote className="mt-4 flex-1 text-[14.5px] leading-relaxed text-ink-soft">“{q.text}”</blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-line/80 pt-4">
                  <Avatar name={q.name} size="sm" />
                  <div>
                    <p className="text-sm font-semibold text-ink">{q.name}</p>
                    <p className="text-xs text-muted">{q.role}</p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────────────────── CTA ───────────────────────── */}
      <section className="pb-4">
        <div className="container-x">
          <div className="relative overflow-hidden rounded-[36px] bg-gradient-to-br from-coral-500 to-coral-600 px-6 py-12 text-white shadow-lift sm:px-12 sm:py-16">
            <div
              className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full border-[28px] border-white/10"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-white/10 blur-2xl"
              aria-hidden="true"
            />
            <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_auto]">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/75">Your first visit is two minutes away</p>
                <h2 className="mt-3 max-w-2xl font-display text-3xl font-semibold leading-[1.06] sm:text-[46px]">
                  Your health shouldn&apos;t wait on hold.
                </h2>
                <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/85">
                  Create a free account, pick a doctor and lock a slot in under two minutes. You only pay when you are
                  ready — and your slot is held while you do.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <Link href="/doctors" className="btn h-12 bg-white px-6 text-ink shadow-lg hover:bg-cream">
                  Find a doctor <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/register"
                  className="btn h-12 border border-white/50 px-6 text-white hover:bg-white/10"
                >
                  Create free account
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
