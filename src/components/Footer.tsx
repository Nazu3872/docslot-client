import Link from "next/link";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/Logo";

export function Footer() {
  return (
    <footer className="relative mt-24 overflow-hidden bg-brand-950 text-cream/75">
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-700/40 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 left-1/4 h-72 w-72 rounded-full bg-coral-500/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="container-x relative py-16">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <Logo theme="light" />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-cream/70">
              Doctor appointments without the queue. Find a verified specialist, lock a time slot and pay securely —
              all in one calm place.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-cream/70">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-300" />
              Payments verified server-side with Stripe
            </div>
          </div>

          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-[0.18em] text-cream/50">Explore</h4>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <Link href="/doctors" className="transition hover:text-cream">
                  Find doctors
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="transition hover:text-cream">
                  How it works
                </Link>
              </li>
              <li>
                <Link href="/#why-docslot" className="transition hover:text-cream">
                  Why DocSlot
                </Link>
              </li>
              <li>
                <Link href="/#specialties" className="transition hover:text-cream">
                  Specialties
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-[0.18em] text-cream/50">Account</h4>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <Link href="/login" className="transition hover:text-cream">
                  Sign in
                </Link>
              </li>
              <li>
                <Link href="/register" className="transition hover:text-cream">
                  Create account
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="transition hover:text-cream">
                  Patient dashboard
                </Link>
              </li>
              <li>
                <Link href="/doctor/dashboard" className="transition hover:text-cream">
                  Doctor dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-[0.18em] text-cream/50">Try the demo</h4>
            <ul className="mt-4 space-y-3 text-[13px]">
              <li className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-brand-300">Patient</span>
                <span className="mt-0.5 block text-cream/85">patient@docslot.com</span>
              </li>
              <li className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-brand-300">Doctor</span>
                <span className="mt-0.5 block text-cream/85">doctor@docslot.com</span>
              </li>
              <li className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-coral-300">Admin</span>
                <span className="mt-0.5 block text-cream/85">admin@docslot.com</span>
              </li>
            </ul>
            <Link href="/login" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-cream hover:text-coral-300">
              Demo passwords on the sign-in page <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-cream/55 sm:flex-row">
          <p>© {new Date().getFullYear()} DocSlot. Care, scheduled beautifully.</p>
          <p>Doctor appointment booking · Patient · Doctor · Admin</p>
        </div>
      </div>
    </footer>
  );
}
