"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Search, Stethoscope, Trash2, UserRound, X } from "lucide-react";
import { PageHeading } from "@/components/DashboardShell";
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Modal,
  Pagination,
  Spinner,
  TableSkeleton,
} from "@/components/ui";
import { api, qs, type ApiFieldError } from "@/lib/api";
import { doctorName, formatMoney } from "@/lib/format";
import type { AdminDoctor, Pagination as PaginationType, SpecializationStat } from "@/lib/types";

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

type DoctorForm = {
  name: string;
  email: string;
  phone: string;
  specialization: string;
  clinic: string;
  fee: string;
  experienceYears: string;
  bio: string;
  password: string;
};

const EMPTY_FORM: DoctorForm = {
  name: "",
  email: "",
  phone: "",
  specialization: "",
  clinic: "",
  fee: "40",
  experienceYears: "5",
  bio: "",
  password: "",
};

function toFieldMap(errors?: ApiFieldError[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const err of errors || []) {
    const key = String(err.path || "").split(".").pop() || "form";
    if (!map[key]) map[key] = err.message;
  }
  return map;
}

export default function AdminDoctorsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<AdminDoctor[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);
  const [specializations, setSpecializations] = useState<SpecializationStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminDoctor | null>(null);
  const [form, setForm] = useState<DoctorForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminDoctor | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (searchInput === search) return;
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput, search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const [listRes, specRes] = await Promise.all([
      api<AdminDoctor[]>(`/api/admin/doctors${qs({ search, specialization, sort, page, limit: 8 })}`),
      api<SpecializationStat[]>("/api/public/specializations"),
    ]);
    if (listRes.ok && listRes.data) {
      setItems(listRes.data);
      setPagination(listRes.pagination || null);
    } else {
      setItems([]);
      setError(listRes.message);
    }
    if (specRes.ok && specRes.data) setSpecializations(specRes.data);
    setLoading(false);
  }, [search, specialization, sort, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const hasFilters = Boolean(searchInput || specialization || sort !== "newest");
  const clear = () => {
    setSearchInput("");
    setSearch("");
    setSpecialization("");
    setSort("newest");
    setPage(1);
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (doctor: AdminDoctor) => {
    setEditing(doctor);
    setForm({
      name: doctor.name || "",
      email: doctor.email || "",
      phone: doctor.phone || "",
      specialization: doctor.specialization || "",
      clinic: doctor.clinic || "",
      fee: String(doctor.fee ?? ""),
      experienceYears: String(doctor.experienceYears ?? ""),
      bio: doctor.bio || "",
      password: "",
    });
    setErrors({});
    setFormError("");
    setModalOpen(true);
  };

  const setField = (key: keyof DoctorForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    setFormError("");

    const local: Record<string, string> = {};
    if (form.name.trim().length < 2) local.name = "Full name must be at least 2 characters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) local.email = "Please enter a valid email address.";
    if (form.phone.trim() && !/^[0-9+\-\s()]{6,20}$/.test(form.phone.trim())) local.phone = "Please enter a valid phone number.";
    if (form.specialization.trim().length < 2) local.specialization = "Specialization is required.";
    if (form.clinic.trim().length < 2) local.clinic = "Clinic or hospital name is required.";
    const feeNum = Number(form.fee);
    if (!form.fee || Number.isNaN(feeNum) || feeNum < 1) local.fee = "Fee must be at least $1.";
    else if (feeNum > 5000) local.fee = "Fee looks too high.";
    const expNum = Number(form.experienceYears);
    if (form.experienceYears === "" || Number.isNaN(expNum) || expNum < 0) local.experienceYears = "Experience must be 0 or more.";
    else if (expNum > 60) local.experienceYears = "Experience must be 60 years or less.";
    if (!editing && form.password.length < 8) local.password = "Temporary password must be at least 8 characters.";
    if (editing && form.password && form.password.length < 8) local.password = "Password must be at least 8 characters.";
    if (Object.keys(local).length > 0) {
      setErrors(local);
      return;
    }

    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      specialization: form.specialization.trim(),
      clinic: form.clinic.trim(),
      fee: feeNum,
      experienceYears: expNum,
      bio: form.bio.trim(),
    };
    if (form.password) payload.password = form.password;

    setSaving(true);
    const res = editing
      ? await api<AdminDoctor>(`/api/admin/doctors/${editing._id}`, { method: "PATCH", body: payload })
      : await api<AdminDoctor>("/api/admin/doctors", { method: "POST", body: payload });
    setSaving(false);

    if (res.ok) {
      toast.success(res.message);
      setModalOpen(false);
      if (!editing) setPage(1);
      void load();
      return;
    }
    setErrors(toFieldMap(res.errors));
    setFormError(res.message);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError("");
    const res = await api<{ id: string }>(`/api/admin/doctors/${deleteTarget._id}`, { method: "DELETE" });
    setDeleting(false);
    if (res.ok) {
      toast.success(res.message);
      setDeleteTarget(null);
      if (items.length === 1 && page > 1) setPage(page - 1);
      else void load();
      return;
    }
    setDeleteError(res.message);
  };

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="Doctor management"
        title="The care team."
        subtitle="Add new specialists, keep their public profiles accurate and remove doctors who haven't started seeing patients yet."
        actions={
          <button type="button" onClick={openCreate} className="btn btn-primary btn-md">
            <Plus className="h-4 w-4" /> Add doctor
          </button>
        }
      />

      <div className="card p-4">
        <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-[1fr_210px_190px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name, email, specialty or clinic…"
              aria-label="Search doctors"
              className="input pl-10 pr-9"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-cream-deep hover:text-ink"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
          <select
            value={specialization}
            onChange={(e) => {
              setSpecialization(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by specialization"
            className="select"
          >
            <option value="">All specialties</option>
            {specializations.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name} ({s.doctors})
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="Sort doctors"
            className="select"
          >
            <option value="newest">Newest first</option>
            <option value="name_asc">Name A–Z</option>
            <option value="experience_desc">Most experienced</option>
            <option value="fee_asc">Fee: low to high</option>
            <option value="fee_desc">Fee: high to low</option>
          </select>
        </div>
        {hasFilters ? (
          <div className="mt-3 flex items-center gap-3 px-1">
            <span className="text-xs text-muted">{pagination ? `${pagination.total} doctor(s) match` : "Filtering…"}</span>
            <button type="button" onClick={clear} className="text-xs font-semibold text-coral-600 underline-offset-2 hover:underline">
              Clear filters
            </button>
          </div>
        ) : null}
      </div>

      {loading ? (
        <div className="card overflow-hidden">
          <TableSkeleton rows={6} cols={6} />
        </div>
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={() => void load()} />
        </div>
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Stethoscope}
            title={hasFilters ? "No doctors match these filters" : "No doctors yet"}
            description={
              hasFilters
                ? "Try a different specialty or clear the search to see the whole care team."
                : "Add your first specialist and they will appear on the public doctors page right away."
            }
            action={
              hasFilters ? (
                <button type="button" onClick={clear} className="btn btn-outline btn-md">
                  Clear filters
                </button>
              ) : (
                <button type="button" onClick={openCreate} className="btn btn-primary btn-md">
                  <Plus className="h-4 w-4" /> Add doctor
                </button>
              )
            }
          />
        </div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left">
                <thead className="border-b border-line bg-cream/60">
                  <tr>
                    <th className="table-th">Doctor</th>
                    <th className="table-th">Specialty &amp; clinic</th>
                    <th className="table-th">Fee</th>
                    <th className="table-th">Visits</th>
                    <th className="table-th">Revenue</th>
                    <th className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {items.map((doc) => (
                    <tr key={doc._id} className="transition hover:bg-cream/50">
                      <td className="table-td">
                        <div className="flex items-center gap-3">
                          <Avatar name={doc.name} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{doctorName(doc.name)}</p>
                            <p className="truncate text-xs text-muted">{doc.email}</p>
                            {doc.isBlocked ? (
                              <span className="mt-1 inline-flex rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-red-700">
                                Blocked
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="table-td">
                        <p className="font-semibold text-ink-soft">{doc.specialization || "—"}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {doc.clinic || "—"} · {doc.experienceYears ?? 0} yrs
                        </p>
                      </td>
                      <td className="table-td font-semibold text-ink">{formatMoney(doc.fee)}</td>
                      <td className="table-td">
                        <p className="font-semibold text-ink">{doc.stats.total} total</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {doc.stats.active} active · {doc.stats.completed} completed
                        </p>
                      </td>
                      <td className="table-td font-semibold text-brand-800">{formatMoney(doc.stats.revenue)}</td>
                      <td className="table-td">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(doc)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white px-3 py-1.5 text-[12.5px] font-semibold text-ink-soft transition hover:border-brand-600 hover:text-brand-700"
                          >
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError("");
                              setDeleteTarget(doc);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-[12.5px] font-semibold text-red-700 transition hover:bg-red-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {pagination ? (
            <Pagination
              pagination={pagination}
              onPage={(p) => {
                setPage(p);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          ) : null}
        </>
      )}

      {/* Create / edit modal */}
      <Modal
        open={modalOpen}
        onClose={saving ? () => undefined : () => setModalOpen(false)}
        title={editing ? `Edit ${doctorName(editing.name)}` : "Add a new doctor"}
        description={
          editing
            ? "Update the doctor's public profile. Leave the password blank to keep their current one."
            : "This creates a doctor account that can sign in immediately with the temporary password you set."
        }
        size="lg"
      >
        <form onSubmit={(e) => void submit(e)} noValidate className="space-y-5">
          {formError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-red-700">
              {formError}
            </div>
          ) : null}

          <div className="flex items-center gap-2">
            <UserRound className="h-4 w-4 text-brand-700" />
            <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-muted">Basic information</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="doctor-name" className="label">
                Full name
              </label>
              <input
                id="doctor-name"
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                placeholder="e.g. Farhana Rahman"
                maxLength={80}
                className={`input ${errors.name ? "!border-red-400" : ""}`}
              />
              {errors.name ? <p className="field-error">{errors.name}</p> : null}
            </div>
            <div>
              <label htmlFor="doctor-email" className="label">
                Email address
              </label>
              <input
                id="doctor-email"
                type="email"
                value={form.email}
                onChange={(e) => setField("email", e.target.value)}
                placeholder="doctor@docslot.com"
                autoComplete="off"
                className={`input ${errors.email ? "!border-red-400" : ""}`}
              />
              {errors.email ? <p className="field-error">{errors.email}</p> : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="doctor-phone" className="label">
                Phone number <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id="doctor-phone"
                value={form.phone}
                onChange={(e) => setField("phone", e.target.value)}
                placeholder="+880 1712 345678"
                className={`input ${errors.phone ? "!border-red-400" : ""}`}
              />
              {errors.phone ? <p className="field-error">{errors.phone}</p> : null}
            </div>
            <div>
              <label htmlFor="doctor-password" className="label">
                {editing ? "New password" : "Temporary password"}
                {editing ? <span className="font-normal text-muted"> (optional)</span> : null}
              </label>
              <input
                id="doctor-password"
                type="password"
                value={form.password}
                onChange={(e) => setField("password", e.target.value)}
                placeholder={editing ? "Leave blank to keep current" : "At least 8 characters"}
                autoComplete="new-password"
                className={`input ${errors.password ? "!border-red-400" : ""}`}
              />
              {errors.password ? <p className="field-error">{errors.password}</p> : null}
            </div>
          </div>

          <div className="soft-divider" />

          <div className="flex items-center gap-2">
            <Stethoscope className="h-4 w-4 text-brand-700" />
            <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-muted">Practice details</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="doctor-specialization" className="label">
                Specialization
              </label>
              <input
                id="doctor-specialization"
                list="admin-specialization-suggestions"
                value={form.specialization}
                onChange={(e) => setField("specialization", e.target.value)}
                placeholder="e.g. Cardiologist"
                className={`input ${errors.specialization ? "!border-red-400" : ""}`}
              />
              <datalist id="admin-specialization-suggestions">
                {[...new Set([...SPECIALIZATION_SUGGESTIONS, ...specializations.map((s) => s.name)])].map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
              {errors.specialization ? <p className="field-error">{errors.specialization}</p> : null}
            </div>
            <div>
              <label htmlFor="doctor-clinic" className="label">
                Clinic or hospital
              </label>
              <input
                id="doctor-clinic"
                value={form.clinic}
                onChange={(e) => setField("clinic", e.target.value)}
                placeholder="e.g. DocSlot Heart Centre"
                className={`input ${errors.clinic ? "!border-red-400" : ""}`}
              />
              {errors.clinic ? <p className="field-error">{errors.clinic}</p> : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="doctor-fee" className="label">
                Consultation fee (USD)
              </label>
              <input
                id="doctor-fee"
                type="number"
                min={1}
                max={5000}
                value={form.fee}
                onChange={(e) => setField("fee", e.target.value)}
                className={`input ${errors.fee ? "!border-red-400" : ""}`}
              />
              {errors.fee ? <p className="field-error">{errors.fee}</p> : null}
            </div>
            <div>
              <label htmlFor="doctor-experience" className="label">
                Years of experience
              </label>
              <input
                id="doctor-experience"
                type="number"
                min={0}
                max={60}
                value={form.experienceYears}
                onChange={(e) => setField("experienceYears", e.target.value)}
                className={`input ${errors.experienceYears ? "!border-red-400" : ""}`}
              />
              {errors.experienceYears ? <p className="field-error">{errors.experienceYears}</p> : null}
            </div>
          </div>

          <div>
            <label htmlFor="doctor-bio" className="label">
              About the doctor
            </label>
            <textarea
              id="doctor-bio"
              rows={4}
              maxLength={1200}
              value={form.bio}
              onChange={(e) => setField("bio", e.target.value)}
              placeholder="Short introduction shown on the doctor's public profile…"
              className={`textarea resize-none ${errors.bio ? "!border-red-400" : ""}`}
            />
            <div className="mt-1.5 flex items-center justify-between gap-3">
              {errors.bio ? <p className="field-error !mt-0">{errors.bio}</p> : <span />}
              <span className="text-[11px] text-muted">{form.bio.length}/1200</span>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-5 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setModalOpen(false)} disabled={saving} className="btn btn-outline btn-md">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary btn-md">
              {saving ? <Spinner /> : null} {editing ? "Save changes" : "Create doctor account"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
        title="Delete this doctor?"
        description={
          <div className="space-y-3">
            <p>
              <span className="font-semibold text-ink">{doctorName(deleteTarget?.name)}</span> will be permanently removed
              from the platform. This only works when the doctor has no appointment history.
            </p>
            {deleteError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-red-700">
                {deleteError}
              </div>
            ) : null}
          </div>
        }
        confirmLabel="Delete doctor"
        cancelLabel="Keep doctor"
        tone="danger"
        loading={deleting}
      />
    </div>
  );
}
