"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowUpRight, BadgeCheck, BriefcaseMedical, Building2, CircleDollarSign, Save, Stethoscope } from "lucide-react";
import { PageHeading } from "@/components/DashboardShell";
import { AccountCard, PasswordCard } from "@/components/ProfileForms";
import { useAuth } from "@/components/auth";
import { Avatar, Spinner } from "@/components/ui";
import { api, type ApiFieldError } from "@/lib/api";
import { doctorName, formatMoney } from "@/lib/format";
import type { User } from "@/lib/types";

const SPECIALIZATION_SUGGESTIONS = [
  "Cardiologist",
  "Dermatologist",
  "Pediatrician",
  "Neurologist",
  "Gynecologist",
  "Orthopedic Surgeon",
  "Psychiatrist",
  "General Physician",
  "ENT Specialist",
  "Ophthalmologist",
];

function toFieldMap(errors?: ApiFieldError[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const err of errors || []) {
    const key = String(err.path || "").split(".").pop() || "form";
    if (!map[key]) map[key] = err.message;
  }
  return map;
}

export default function DoctorProfilePage() {
  const { user, setUser } = useAuth();

  const [specialization, setSpecialization] = useState(user?.specialization || "");
  const [clinic, setClinic] = useState(user?.clinic || "");
  const [fee, setFee] = useState(String(user?.fee ?? ""));
  const [experienceYears, setExperienceYears] = useState(String(user?.experienceYears ?? ""));
  const [bio, setBio] = useState(user?.bio || "");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");

  // The auth user arrives from /api/auth/me on first load; sync the form once it's available.
  const [hydrated, setHydrated] = useState(Boolean(user));
  useEffect(() => {
    if (hydrated || !user) return;
    setSpecialization(user.specialization || "");
    setClinic(user.clinic || "");
    setFee(String(user.fee ?? ""));
    setExperienceYears(String(user.experienceYears ?? ""));
    setBio(user.bio || "");
    setHydrated(true);
  }, [hydrated, user]);

  const dirty =
    specialization.trim() !== (user?.specialization || "") ||
    clinic.trim() !== (user?.clinic || "") ||
    fee.trim() !== String(user?.fee ?? "") ||
    experienceYears.trim() !== String(user?.experienceYears ?? "") ||
    bio.trim() !== (user?.bio || "");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    setFormError("");
    const local: Record<string, string> = {};
    if (specialization.trim().length < 2) local.specialization = "Specialization is required.";
    if (clinic.trim().length < 2) local.clinic = "Clinic or hospital name is required.";
    const feeNum = Number(fee);
    if (!fee || Number.isNaN(feeNum) || feeNum < 1) local.fee = "Fee must be at least $1.";
    else if (feeNum > 5000) local.fee = "Fee looks too high.";
    const expNum = Number(experienceYears);
    if (experienceYears === "" || Number.isNaN(expNum) || expNum < 0) local.experienceYears = "Experience must be 0 or more.";
    else if (expNum > 60) local.experienceYears = "Experience must be 60 years or less.";
    if (bio.trim().length > 1200) local.bio = "Bio must be 1200 characters or fewer.";
    if (Object.keys(local).length > 0) {
      setErrors(local);
      return;
    }

    setSaving(true);
    const res = await api<User>("/api/doctor/profile", {
      method: "PATCH",
      body: {
        specialization: specialization.trim(),
        clinic: clinic.trim(),
        fee: feeNum,
        experienceYears: expNum,
        bio: bio.trim(),
      },
    });
    setSaving(false);
    if (res.ok && res.data) {
      setUser(res.data);
      setSpecialization(res.data.specialization || "");
      setClinic(res.data.clinic || "");
      setFee(String(res.data.fee ?? ""));
      setExperienceYears(String(res.data.experienceYears ?? ""));
      setBio(res.data.bio || "");
      toast.success("Practice details updated. Your public profile now shows the new information.");
      return;
    }
    setErrors(toFieldMap(res.errors));
    setFormError(res.message);
  };

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Doctor profile"
        title="Your public profile and practice details."
        subtitle="Patients see this information before they book. Keep your speciality, clinic and fee up to date."
        actions={
          user?._id ? (
            <Link href={`/doctors/${user._id}`} className="btn btn-outline btn-md">
              View public profile <ArrowUpRight className="h-4 w-4" />
            </Link>
          ) : null
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Stethoscope className="h-4.5 w-4.5 text-brand-700" />
              <h2 className="font-display text-[20px] font-semibold text-ink">Practice details</h2>
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              These fields power the public doctor directory, your booking page and the fee patients pay.
            </p>

            <form onSubmit={(e) => void submit(e)} noValidate className="mt-5 space-y-5">
              {formError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-red-700">
                  {formError}
                </div>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="doc-specialization" className="label">
                    Specialization
                  </label>
                  <input
                    id="doc-specialization"
                    list="specialization-suggestions"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    maxLength={80}
                    placeholder="e.g. Cardiologist"
                    className={`input ${errors.specialization ? "!border-red-400" : ""}`}
                  />
                  <datalist id="specialization-suggestions">
                    {SPECIALIZATION_SUGGESTIONS.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                  {errors.specialization ? <p className="field-error">{errors.specialization}</p> : null}
                </div>
                <div>
                  <label htmlFor="doc-clinic" className="label">
                    Clinic or hospital
                  </label>
                  <input
                    id="doc-clinic"
                    value={clinic}
                    onChange={(e) => setClinic(e.target.value)}
                    maxLength={120}
                    placeholder="e.g. DocSlot Heart Centre"
                    className={`input ${errors.clinic ? "!border-red-400" : ""}`}
                  />
                  {errors.clinic ? <p className="field-error">{errors.clinic}</p> : null}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="doc-fee" className="label">
                    Consultation fee (USD)
                  </label>
                  <div className="relative">
                    <CircleDollarSign className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                    <input
                      id="doc-fee"
                      type="number"
                      min={1}
                      max={5000}
                      step="1"
                      value={fee}
                      onChange={(e) => setFee(e.target.value)}
                      className={`input pl-10 ${errors.fee ? "!border-red-400" : ""}`}
                    />
                  </div>
                  {errors.fee ? <p className="field-error">{errors.fee}</p> : null}
                  <p className="mt-1.5 text-xs text-muted">New bookings use this fee. Existing appointments keep their original fee.</p>
                </div>
                <div>
                  <label htmlFor="doc-experience" className="label">
                    Years of experience
                  </label>
                  <input
                    id="doc-experience"
                    type="number"
                    min={0}
                    max={60}
                    step="1"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className={`input ${errors.experienceYears ? "!border-red-400" : ""}`}
                  />
                  {errors.experienceYears ? <p className="field-error">{errors.experienceYears}</p> : null}
                </div>
              </div>

              <div>
                <label htmlFor="doc-bio" className="label">
                  About you
                </label>
                <textarea
                  id="doc-bio"
                  rows={5}
                  maxLength={1200}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell patients about your training, focus areas and how you run a consultation…"
                  className={`textarea resize-none ${errors.bio ? "!border-red-400" : ""}`}
                />
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  {errors.bio ? <p className="field-error !mt-0">{errors.bio}</p> : <span />}
                  <span className="text-[11px] text-muted">{bio.length}/1200</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3">
                {!dirty ? <span className="text-xs text-muted">No unsaved changes</span> : null}
                <button type="submit" disabled={saving || !dirty} className="btn btn-primary btn-md">
                  {saving ? <Spinner /> : <Save className="h-4 w-4" />} Save practice details
                </button>
              </div>
            </form>
          </section>

          <AccountCard />
          <PasswordCard />
        </div>

        {/* Live preview */}
        <div className="space-y-4 lg:sticky lg:top-24">
          <section className="relative overflow-hidden rounded-3xl bg-brand-950 p-6 text-cream shadow-lift">
            <div className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full bg-brand-700/50 blur-3xl" aria-hidden="true" />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.08]"
              style={{ backgroundImage: "radial-gradient(#fff 1.2px, transparent 1.2px)", backgroundSize: "20px 20px" }}
              aria-hidden="true"
            />
            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.18em] text-brand-200">
                Live preview
              </span>
              <div className="mt-5 flex items-center gap-4">
                <Avatar name={user?.name} size="lg" />
                <div className="min-w-0">
                  <p className="truncate font-display text-[24px] font-semibold leading-tight">{doctorName(user?.name)}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-[13px] text-cream/70">
                    <BadgeCheck className="h-3.5 w-3.5 text-coral-300" /> {specialization.trim() || "Specialization"}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-2.5 text-[13px]">
                <p className="flex items-center gap-2 text-cream/85">
                  <Building2 className="h-4 w-4 text-brand-300" /> {clinic.trim() || "Clinic or hospital"}
                </p>
                <p className="flex items-center gap-2 text-cream/85">
                  <BriefcaseMedical className="h-4 w-4 text-brand-300" /> {experienceYears || 0} years of experience
                </p>
                <p className="flex items-center gap-2 text-cream/85">
                  <CircleDollarSign className="h-4 w-4 text-brand-300" /> Consultation fee: {formatMoney(Number(fee) || 0)}
                </p>
              </div>

              {bio.trim() ? (
                <p className="mt-5 line-clamp-5 text-[13px] leading-relaxed text-cream/65">{bio.trim()}</p>
              ) : (
                <p className="mt-5 text-[13px] italic leading-relaxed text-cream/45">
                  Your bio will appear here. A warm, specific introduction helps patients choose you with confidence.
                </p>
              )}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="font-display text-[18px] font-semibold text-ink">Good to know</h2>
            <ul className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-muted">
              <li>• Changing your fee never changes the price of appointments patients have already booked.</li>
              <li>• Your name and phone number are edited under Account details below.</li>
              <li>• Patients can only book slots that are free — the server blocks double bookings for you.</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
