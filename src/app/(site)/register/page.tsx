"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowRight,
  CalendarCheck2,
  CreditCard,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { GoogleButton } from "@/components/GoogleButton";
import { useAuth } from "@/components/auth";
import { FullScreenLoader, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { firstName, safeNextForRole } from "@/lib/format";
import type { User } from "@/lib/types";

type AuthResponse = { token: string; user: User };
type FieldErrors = { name?: string; email?: string; phone?: string; password?: string; confirmPassword?: string };

const STEPS = [
  { icon: UserRound, title: "Create your free account", text: "It takes less than a minute. New accounts start with a patient role." },
  { icon: CalendarCheck2, title: "Choose a doctor and a slot", text: "Compare verified specialists by experience, clinic and fee." },
  { icon: CreditCard, title: "Pay securely and get confirmed", text: "Stripe handles the payment; DocSlot verifies it on the server." },
];

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "";
  const { user, loading: authLoading, login } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(safeNextForRole(next, user.role));
    }
  }, [authLoading, user, next, router]);

  if (authLoading || user) {
    return <FullScreenLoader label={user ? "Taking you to your dashboard…" : "Loading…"} />;
  }

  const finishRegister = (data: AuthResponse, message: string) => {
    login(data.token, data.user);
    toast.success(message);
    router.replace(safeNextForRole(next, data.user.role));
  };

  const validate = () => {
    const nextErrors: FieldErrors = {};
    if (name.trim().length < 2) nextErrors.name = "Full name must be at least 2 characters.";
    if (!email.trim()) nextErrors.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!/^[0-9+\-\s()]{6,20}$/.test(phone.trim())) nextErrors.phone = "Enter a valid phone number (6–20 digits).";
    if (password.length < 8) nextErrors.password = "Password must be at least 8 characters.";
    if (confirmPassword !== password) nextErrors.confirmPassword = "Passwords do not match.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!validate()) return;
    setSubmitting(true);
    const res = await api<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: { name: name.trim(), email: email.trim(), phone: phone.trim(), password },
      token: null,
    });
    if (res.ok && res.data) {
      finishRegister(res.data, `Welcome to DocSlot, ${firstName(res.data.user.name)}!`);
      return;
    }
    setSubmitting(false);
    if (res.errors && res.errors.length > 0) {
      const mapped: FieldErrors = {};
      for (const err of res.errors) {
        const key = err.path.split(".")[0] as keyof FieldErrors;
        if (["name", "email", "phone", "password"].includes(key)) mapped[key] = err.message;
      }
      setErrors(mapped);
      if (Object.keys(mapped).length === 0) setFormError(res.message);
      return;
    }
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
      finishRegister(res.data, "Account ready — signed in with Google.");
      return;
    }
    setGoogleLoading(false);
    setFormError(res.message);
  };

  const clearError = (key: keyof FieldErrors) => setErrors((prev) => ({ ...prev, [key]: undefined }));

  return (
    <div className="container-x py-10 sm:py-14">
      <div className="mx-auto grid max-w-6xl items-stretch gap-8 lg:grid-cols-[1.08fr_0.92fr]">
        {/* Form */}
        <div className="card order-2 p-6 sm:p-9 lg:order-1 lg:p-10">
          <span className="eyebrow">Join DocSlot</span>
          <h1 className="mt-3 font-display text-[34px] font-semibold leading-tight text-ink sm:text-[40px]">
            Create your free account
          </h1>
          <p className="mt-2 text-sm text-muted">
            Already registered?{" "}
            <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-brand-700 underline-offset-2 hover:underline">
              Sign in instead
            </Link>
          </p>

          {formError ? (
            <div role="alert" className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium leading-relaxed text-red-700">
              {formError}
            </div>
          ) : null}

          <div className="mt-6">
            <GoogleButton onCredential={(credential) => void onGoogle(credential)} disabled={submitting || googleLoading} />
            {googleLoading ? (
              <p className="mt-2 flex items-center justify-center gap-2 text-xs text-muted">
                <Spinner className="h-3.5 w-3.5" /> Verifying with Google…
              </p>
            ) : null}
          </div>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">or register with email</span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="name" className="label">
                Full name
              </label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  id="name"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearError("name");
                  }}
                  placeholder="e.g. Ayesha Siddiqua"
                  className={`input pl-10 ${errors.name ? "border-red-400" : ""}`}
                  aria-invalid={Boolean(errors.name)}
                />
              </div>
              {errors.name ? <p className="field-error">{errors.name}</p> : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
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
                      clearError("email");
                    }}
                    placeholder="you@example.com"
                    className={`input pl-10 ${errors.email ? "border-red-400" : ""}`}
                    aria-invalid={Boolean(errors.email)}
                  />
                </div>
                {errors.email ? <p className="field-error">{errors.email}</p> : null}
              </div>
              <div>
                <label htmlFor="phone" className="label">
                  Phone number
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      clearError("phone");
                    }}
                    placeholder="+8801XXXXXXXXX"
                    className={`input pl-10 ${errors.phone ? "border-red-400" : ""}`}
                    aria-invalid={Boolean(errors.phone)}
                  />
                </div>
                {errors.phone ? <p className="field-error">{errors.phone}</p> : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="password" className="label">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearError("password");
                    }}
                    placeholder="At least 8 characters"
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
              <div>
                <label htmlFor="confirmPassword" className="label">
                  Confirm password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    id="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      clearError("confirmPassword");
                    }}
                    placeholder="Repeat your password"
                    className={`input pl-10 ${errors.confirmPassword ? "border-red-400" : ""}`}
                    aria-invalid={Boolean(errors.confirmPassword)}
                  />
                </div>
                {errors.confirmPassword ? <p className="field-error">{errors.confirmPassword}</p> : null}
              </div>
            </div>

            <button type="submit" disabled={submitting || googleLoading} className="btn btn-primary h-12 w-full text-[15px]">
              {submitting ? (
                <>
                  <Spinner /> Creating your account…
                </>
              ) : (
                <>
                  Create account <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
            <p className="text-center text-xs leading-relaxed text-muted">
              New accounts are created as <span className="font-semibold text-ink-soft">Patient</span> accounts. Doctor
              accounts are added by the DocSlot admin team.
            </p>
          </form>
        </div>

        {/* Visual panel */}
        <aside className="relative order-1 hidden overflow-hidden rounded-[36px] bg-brand-950 p-10 text-cream shadow-lift lg:order-2 lg:flex lg:flex-col lg:justify-between">
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-700/50 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-coral-500/20 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.08]"
            style={{ backgroundImage: "radial-gradient(#fff 1.2px, transparent 1.2px)", backgroundSize: "22px 22px" }}
            aria-hidden="true"
          />

          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-200">
              Your first visit in three steps
            </span>
            <h2 className="mt-6 font-display text-[40px] font-semibold leading-[1.05] tracking-tight">
              Your first appointment is <span className="italic text-coral-300">two minutes away.</span>
            </h2>
          </div>

          <ol className="relative my-10 space-y-6">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.07] text-brand-200">
                  <step.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-cream/45">Step {i + 1}</p>
                  <p className="mt-0.5 font-display text-[19px] font-semibold text-cream">{step.title}</p>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-cream/65">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="relative flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5 text-[13px] text-cream/75">
            <ShieldCheck className="h-5 w-5 shrink-0 text-brand-300" />
            Your password is hashed with bcrypt and never stored or returned as plain text.
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<FullScreenLoader label="Loading registration…" />}>
      <RegisterForm />
    </Suspense>
  );
}
