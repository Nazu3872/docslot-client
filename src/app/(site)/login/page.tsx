"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { GoogleButton } from "@/components/GoogleButton";
import { useAuth } from "@/components/auth";
import { Avatar, FullScreenLoader, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { firstName, safeNextForRole } from "@/lib/format";
import type { User } from "@/lib/types";

type AuthResponse = { token: string; user: User };

const DEMO_ACCOUNTS = [
  {
    role: "Patient",
    icon: UserRound,
    email: "patient@docslot.com",
    password: "Demo@12345",
    desc: "Book, pay & track visits",
    tone: "bg-brand-50 text-brand-700",
  },
  {
    role: "Doctor",
    icon: Stethoscope,
    email: "doctor@docslot.com",
    password: "Demo@12345",
    desc: "Confirm & complete visits",
    tone: "bg-sky-50 text-sky-700",
  },
  {
    role: "Admin",
    icon: ShieldCheck,
    email: "admin@docslot.com",
    password: "Admin@12345",
    desc: "Users, doctors & payments",
    tone: "bg-coral-50 text-coral-600",
  },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "";
  const expired = searchParams.get("expired") === "1";
  const { user, loading: authLoading, login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [quickRole, setQuickRole] = useState("");
  const [formError, setFormError] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(safeNextForRole(next, user.role));
    }
  }, [authLoading, user, next, router]);

  if (authLoading || user) {
    return <FullScreenLoader label={user ? "Taking you to your dashboard…" : "Loading…"} />;
  }

  const finishLogin = (data: AuthResponse, message: string) => {
    login(data.token, data.user);
    toast.success(message);
    router.replace(safeNextForRole(next, data.user.role));
  };

  const validate = () => {
    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim()) nextErrors.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!password) nextErrors.password = "Password is required.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!validate()) return;
    setSubmitting(true);
    const res = await api<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: { email: email.trim(), password },
      token: null,
    });
    if (res.ok && res.data) {
      finishLogin(res.data, `Welcome back, ${firstName(res.data.user.name)}!`);
      return;
    }
    setSubmitting(false);
    setFormError(res.message);
  };

  const quickLogin = async (account: (typeof DEMO_ACCOUNTS)[number]) => {
    setFormError("");
    setErrors({});
    setEmail(account.email);
    setPassword(account.password);
    setQuickRole(account.role);
    const res = await api<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: { email: account.email, password: account.password },
      token: null,
    });
    if (res.ok && res.data) {
      finishLogin(res.data, `Signed in as demo ${account.role.toLowerCase()}.`);
      return;
    }
    setQuickRole("");
    setFormError(res.message);
  };

  const onGoogle = async (credential: string) => {
    setFormError("");
    setGoogleLoading(true);
    const res = await api<AuthResponse>("/api/auth/google", {
      method: "POST",
      body: { credential },
      token: null,
    });
    if (res.ok && res.data) {
      finishLogin(res.data, "Signed in with Google.");
      return;
    }
    setGoogleLoading(false);
    setFormError(res.message);
  };

  return (
    <div className="container-x py-10 sm:py-14">
      <div className="mx-auto grid max-w-6xl items-stretch gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        {/* Visual panel */}
        <aside className="relative hidden overflow-hidden rounded-[36px] bg-brand-950 p-10 text-cream shadow-lift lg:flex lg:flex-col lg:justify-between">
          <div
            className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-brand-700/50 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-coral-500/20 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.08]"
            style={{ backgroundImage: "radial-gradient(#fff 1.2px, transparent 1.2px)", backgroundSize: "22px 22px" }}
            aria-hidden="true"
          />

          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-200">
              Patient · Doctor · Admin
            </span>
            <h2 className="mt-6 font-display text-[42px] font-semibold leading-[1.04] tracking-tight">
              Good care starts with a <span className="italic text-coral-300">calmer calendar.</span>
            </h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-cream/70">
              Sign in to book appointments, confirm visits or manage the whole clinic — whichever seat you sit in.
            </p>
          </div>

          <div className="relative my-8 rounded-[26px] border border-white/10 bg-white/[0.07] p-5 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-cream/55">Next visit</p>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/25 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Confirmed
              </span>
            </div>
            <div className="mt-4 flex items-center gap-3.5">
              <Avatar name="Farhana Rahman" size="lg" />
              <div>
                <p className="font-display text-[19px] font-semibold leading-tight text-cream">Dr. Farhana Rahman</p>
                <p className="mt-0.5 text-[12.5px] text-cream/60">Cardiologist · National Heart Institute</p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between rounded-2xl bg-white/[0.06] px-4 py-3 text-sm">
              <span className="font-semibold text-cream">Tomorrow · 10:00 AM</span>
              <span className="rounded-full bg-coral-500 px-2.5 py-1 text-[11px] font-bold text-white">$60 paid</span>
            </div>
          </div>

          <ul className="relative space-y-3 text-sm text-cream/80">
            {[
              "Separate dashboards for patients, doctors and admins",
              "Payments verified on the server, never in the browser",
              "Double-booking blocked at the database level",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-coral-500/25 text-coral-200">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </aside>

        {/* Form */}
        <div className="card min-w-0 p-6 sm:p-9 lg:p-10">
          <span className="eyebrow">Welcome back</span>
          <h1 className="mt-3 font-display text-[34px] font-semibold leading-tight text-ink sm:text-[40px]">
            Sign in to DocSlot
          </h1>
          <p className="mt-2 text-sm text-muted">
            New to DocSlot?{" "}
            <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-brand-700 underline-offset-2 hover:underline">
              Create a free account
            </Link>
          </p>

          {expired ? (
            <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-900">
              Your session ended or your account is unavailable. Please sign in again to continue.
            </div>
          ) : null}

          {formError ? (
            <div role="alert" className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium leading-relaxed text-red-700">
              {formError}
            </div>
          ) : null}

          <div className="mt-6">
            <GoogleButton onCredential={(credential) => void onGoogle(credential)} disabled={submitting || googleLoading || Boolean(quickRole)} />
            {googleLoading ? (
              <p className="mt-2 flex items-center justify-center gap-2 text-xs text-muted">
                <Spinner className="h-3.5 w-3.5" /> Verifying with Google…
              </p>
            ) : null}
          </div>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">or continue with email</span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="email" className="label">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  placeholder="you@example.com"
                  className={`input pl-10 ${errors.email ? "border-red-400" : ""}`}
                  aria-invalid={Boolean(errors.email)}
                />
              </div>
              {errors.email ? <p className="field-error">{errors.email}</p> : null}
            </div>

            <div>
              <label htmlFor="password" className="label">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  placeholder="Enter your password"
                  className={`input pl-10 pr-11 ${errors.password ? "border-red-400" : ""}`}
                  aria-invalid={Boolean(errors.password)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-cream-deep hover:text-ink"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password ? <p className="field-error">{errors.password}</p> : null}
            </div>

            <button type="submit" disabled={submitting || Boolean(quickRole) || googleLoading} className="btn btn-primary h-12 w-full text-[15px]">
              {submitting ? (
                <>
                  <Spinner /> Signing in…
                </>
              ) : (
                <>
                  Sign in <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Demo accounts */}
          <div className="mt-8 rounded-[24px] border border-line bg-cream/70 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] font-bold text-ink">Explore with a demo account</p>
              <span className="shrink-0 whitespace-nowrap rounded-full border border-line bg-white px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted">
                One click
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Tap a role to fill the form and sign in instantly. Or use the credentials yourself.
            </p>
            <div className="mt-3.5 space-y-2">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.role}
                  type="button"
                  onClick={() => void quickLogin(account)}
                  disabled={submitting || googleLoading || Boolean(quickRole)}
                  className="group flex w-full items-center gap-3 rounded-2xl border border-line bg-white px-3.5 py-2.5 text-left transition hover:border-brand-300 hover:shadow-soft disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${account.tone}`}>
                    <account.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-bold text-ink">{account.role}</span>
                    <span className="block text-[11.5px] leading-snug text-muted">
                      {account.email} · {account.password}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-[12px] font-semibold text-brand-700">
                    {quickRole === account.role ? (
                      <>
                        <Spinner className="h-3.5 w-3.5" /> Signing in
                      </>
                    ) : (
                      <>
                        Use <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                      </>
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<FullScreenLoader label="Loading sign in…" />}>
      <LoginForm />
    </Suspense>
  );
}
