"use client";

import { ShieldCheck, Users, Stethoscope, ReceiptText, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { PageHeading } from "@/components/DashboardShell";
import { AccountCard, PasswordCard } from "@/components/ProfileForms";
import { useAuth } from "@/components/auth";

const SHORTCUTS = [
  {
    href: "/admin/users",
    icon: Users,
    title: "Users & roles",
    text: "Promote, demote or block any account. Changes apply on the user's next request.",
  },
  {
    href: "/admin/doctors",
    icon: Stethoscope,
    title: "Doctor management",
    text: "Add specialists, update fees and clinics, or remove doctors with no booking history.",
  },
  {
    href: "/admin/payments",
    icon: ReceiptText,
    title: "Payments ledger",
    text: "Audit every Stripe Checkout attempt and the verified revenue total.",
  },
];

export default function AdminProfilePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Admin profile"
        title="Your administrator account."
        subtitle="Update your own details and password. For security, admins cannot change their own role or block themselves."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <AccountCard />
          <PasswordCard />
        </div>

        <div className="space-y-4">
          <section className="relative overflow-hidden rounded-3xl bg-brand-950 p-6 text-cream shadow-lift">
            <div
              className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full bg-coral-500/25 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.08]"
              style={{ backgroundImage: "radial-gradient(#fff 1.2px, transparent 1.2px)", backgroundSize: "20px 20px" }}
              aria-hidden="true"
            />
            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.18em] text-brand-200">
                <ShieldCheck className="h-3.5 w-3.5 text-coral-300" /> Administrator
              </span>
              <h2 className="mt-4 font-display text-[26px] font-semibold leading-snug">
                Signed in as {user?.name?.split(" ")[0] || "Admin"}.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-cream/70">
                Admin pages are protected twice: the frontend guard keeps the routes hidden, and the server rejects any admin
                API call that doesn&apos;t carry an admin token.
              </p>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="font-display text-[19px] font-semibold text-ink">Admin shortcuts</h2>
            <ul className="mt-3 space-y-2.5">
              {SHORTCUTS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group flex gap-3 rounded-2xl border border-line p-3.5 transition hover:border-brand-300 hover:bg-brand-50/50"
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <item.icon className="h-4.5 w-4.5" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1 text-sm font-semibold text-ink group-hover:text-brand-800">
                        {item.title} <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                      </span>
                      <span className="mt-0.5 block text-[12.5px] leading-relaxed text-muted">{item.text}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
