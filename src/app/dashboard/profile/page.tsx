"use client";

import { CalendarCheck2, HeartPulse, ShieldCheck } from "lucide-react";
import { PageHeading } from "@/components/DashboardShell";
import { AccountCard, PasswordCard } from "@/components/ProfileForms";
import { useAuth } from "@/components/auth";

const TIPS = [
  {
    icon: CalendarCheck2,
    title: "Keep your phone number current",
    text: "Doctors may call the number on your profile if they need to reschedule or clarify your reason for visit.",
  },
  {
    icon: HeartPulse,
    title: "Add a clear reason for visit",
    text: "A short note about your symptoms helps your doctor prepare and makes the consultation more useful.",
  },
  {
    icon: ShieldCheck,
    title: "Your data stays yours",
    text: "Only you, your doctor and the DocSlot admin team can see your bookings. Passwords are stored as one-way hashes.",
  },
];

export default function PatientProfilePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Profile"
        title="Your account, your details."
        subtitle="Update how doctors see you and keep your sign-in secure."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <AccountCard />
          <PasswordCard />
        </div>

        <div className="space-y-4">
          <section className="relative overflow-hidden rounded-3xl bg-brand-950 p-6 text-cream shadow-lift">
            <div
              className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full bg-brand-700/50 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.08]"
              style={{ backgroundImage: "radial-gradient(#fff 1.2px, transparent 1.2px)", backgroundSize: "20px 20px" }}
              aria-hidden="true"
            />
            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.18em] text-brand-200">
                Patient account
              </span>
              <h2 className="mt-4 font-display text-[26px] font-semibold leading-snug">
                Hello, {user?.name?.split(" ")[0] || "there"}.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-cream/70">
                Your profile powers every booking — the name and phone here are what your doctor sees on the appointment
                sheet.
              </p>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="font-display text-[20px] font-semibold text-ink">A few helpful habits</h2>
            <ul className="mt-4 space-y-4">
              {TIPS.map((tip) => (
                <li key={tip.title} className="flex gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <tip.icon className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{tip.title}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{tip.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
