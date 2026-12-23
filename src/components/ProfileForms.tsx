"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { KeyRound, Mail, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "@/components/auth";
import { Avatar, RolePill, Spinner } from "@/components/ui";
import { api, type ApiFieldError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { User } from "@/lib/types";

function toFieldMap(errors?: ApiFieldError[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const err of errors || []) {
    const key = String(err.path || "").split(".").pop() || "form";
    if (!map[key]) map[key] = err.message;
  }
  return map;
}

/** Shared "Account details" card used by patient, doctor and admin profile pages. */
export function AccountCard() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");

  const dirty = name.trim() !== (user?.name || "") || phone.trim() !== (user?.phone || "");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    setFormError("");
    const local: Record<string, string> = {};
    if (name.trim().length < 2) local.name = "Full name must be at least 2 characters.";
    if (phone.trim() && !/^[0-9+\-\s()]{6,20}$/.test(phone.trim())) local.phone = "Please enter a valid phone number.";
    if (Object.keys(local).length > 0) {
      setErrors(local);
      return;
    }
    setSaving(true);
    const res = await api<User>("/api/auth/me", {
      method: "PATCH",
      body: { name: name.trim(), phone: phone.trim() },
    });
    setSaving(false);
    if (res.ok && res.data) {
      setUser(res.data);
      setName(res.data.name);
      setPhone(res.data.phone || "");
      toast.success("Profile updated.");
      return;
    }
    setErrors(toFieldMap(res.errors));
    setFormError(res.message);
  };

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center gap-4 border-b border-line bg-cream/50 px-5 py-5 sm:px-6">
        <Avatar name={user?.name} size="lg" />
        <div className="min-w-0">
          <p className="truncate font-display text-[21px] font-semibold text-ink">{user?.name || "—"}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {user?.role ? <RolePill role={user.role} /> : null}
            {user?.isBlocked ? (
              <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11.5px] font-semibold leading-none text-red-700">
                Blocked
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-600" /> Account active
              </span>
            )}
          </div>
        </div>
      </div>

      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-5 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <UserRound className="h-4.5 w-4.5 text-brand-700" />
          <h2 className="font-display text-[20px] font-semibold text-ink">Account details</h2>
        </div>

        {formError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-red-700">
            {formError}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-name" className="label">
              Full name
            </label>
            <input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              autoComplete="name"
              className={`input ${errors.name ? "!border-red-400" : ""}`}
            />
            {errors.name ? <p className="field-error">{errors.name}</p> : null}
          </div>
          <div>
            <label htmlFor="profile-phone" className="label">
              Phone number
            </label>
            <input
              id="profile-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+880 1712 345678"
              maxLength={20}
              autoComplete="tel"
              className={`input ${errors.phone ? "!border-red-400" : ""}`}
            />
            {errors.phone ? <p className="field-error">{errors.phone}</p> : null}
          </div>
        </div>

        <div>
          <label htmlFor="profile-email" className="label">
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input id="profile-email" value={user?.email || ""} readOnly disabled className="input pl-10" />
          </div>
          <p className="mt-1.5 text-xs text-muted">
            Your email is used to sign in and cannot be changed here. Member since{" "}
            {user?.createdAt ? formatDate(user.createdAt, { day: "numeric", month: "long", year: "numeric" }) : "—"}.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          {!dirty ? <span className="text-xs text-muted">No unsaved changes</span> : null}
          <button type="submit" disabled={saving || !dirty} className="btn btn-primary btn-md">
            {saving ? <Spinner /> : null} Save changes
          </button>
        </div>
      </form>
    </section>
  );
}

/** Shared "Change password" card. Google-only accounts can set a first password without a current one. */
export function PasswordCard() {
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    setFormError("");
    setSuccess("");
    const local: Record<string, string> = {};
    if (newPassword.length < 8) local.newPassword = "New password must be at least 8 characters.";
    if (confirmPassword !== newPassword) local.confirmPassword = "Passwords do not match.";
    if (Object.keys(local).length > 0) {
      setErrors(local);
      return;
    }
    setSaving(true);
    const res = await api<{ updated: boolean }>("/api/auth/me/password", {
      method: "PATCH",
      body: { currentPassword: currentPassword || undefined, newPassword },
    });
    setSaving(false);
    if (res.ok) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess(res.message || "Password updated successfully.");
      toast.success("Password updated.");
      return;
    }
    const map = toFieldMap(res.errors);
    if (res.message.toLowerCase().includes("current password")) map.currentPassword = res.message;
    setErrors(map);
    setFormError(res.message);
  };

  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <KeyRound className="h-4.5 w-4.5 text-brand-700" />
        <h2 className="font-display text-[20px] font-semibold text-ink">Password</h2>
      </div>
      <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
        {user?.googleId
          ? "You signed in with Google. Leave the current password blank to set a password for email sign-in too."
          : "Use at least 8 characters. You will stay signed in on this device after changing it."}
      </p>

      <form onSubmit={(e) => void submit(e)} noValidate className="mt-5 space-y-4">
        {formError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-red-700">
            {formError}
          </div>
        ) : null}
        {success ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13px] font-medium text-emerald-800">
            {success}
          </div>
        ) : null}

        <div>
          <label htmlFor="current-password" className="label">
            Current password{" "}
            <span className="font-normal text-muted">{user?.googleId ? "(leave blank if none)" : ""}</span>
          </label>
          <input
            id="current-password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            autoComplete="current-password"
            placeholder="••••••••"
            className={`input ${errors.currentPassword ? "!border-red-400" : ""}`}
          />
          {errors.currentPassword ? <p className="field-error">{errors.currentPassword}</p> : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="new-password" className="label">
              New password
            </label>
            <input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              className={`input ${errors.newPassword ? "!border-red-400" : ""}`}
            />
            {errors.newPassword ? <p className="field-error">{errors.newPassword}</p> : null}
          </div>
          <div>
            <label htmlFor="confirm-password" className="label">
              Confirm new password
            </label>
            <input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="Repeat new password"
              className={`input ${errors.confirmPassword ? "!border-red-400" : ""}`}
            />
            {errors.confirmPassword ? <p className="field-error">{errors.confirmPassword}</p> : null}
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving || !newPassword || !confirmPassword} className="btn btn-primary btn-md">
            {saving ? <Spinner /> : null} Update password
          </button>
        </div>
      </form>
    </section>
  );
}
