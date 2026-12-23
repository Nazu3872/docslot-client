"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronRight, Search, SlidersHorizontal, Stethoscope, X } from "lucide-react";
import { DoctorCard } from "@/components/DoctorCard";
import { CardGridSkeleton, EmptyState, ErrorState, Pagination } from "@/components/ui";
import { api, qs } from "@/lib/api";
import type { Doctor, Pagination as PaginationType, SpecializationStat } from "@/lib/types";

const SORT_OPTIONS = [
  { value: "name_asc", label: "Name (A–Z)" },
  { value: "experience_desc", label: "Most experienced" },
  { value: "fee_asc", label: "Fee: low to high" },
  { value: "fee_desc", label: "Fee: high to low" },
  { value: "newest", label: "Recently joined" },
];

function DoctorsDirectory() {
  const searchParams = useSearchParams();

  const [specialization, setSpecialization] = useState(() => searchParams.get("specialization") || "");
  const [sort, setSort] = useState(() => searchParams.get("sort") || "name_asc");
  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get("page") || 1)));
  const [searchInput, setSearchInput] = useState(() => searchParams.get("search") || "");
  const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get("search") || "");

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);
  const [specializations, setSpecializations] = useState<SpecializationStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api<SpecializationStat[]>("/api/public/specializations").then((res) => {
      if (res.ok && res.data) setSpecializations(res.data);
    });
  }, []);

  // Debounce typing so we don't hit the API on every keystroke.
  useEffect(() => {
    if (searchInput === debouncedSearch) return;
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput, debouncedSearch]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const res = await api<Doctor[]>(
      `/api/doctors${qs({ search: debouncedSearch, specialization, sort, page, limit: 6 })}`
    );
    if (res.ok && res.data) {
      setDoctors(res.data);
      setPagination(res.pagination || null);
    } else {
      setError(res.message);
      setDoctors([]);
    }
    setLoading(false);
  }, [debouncedSearch, specialization, sort, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const hasFilters = Boolean(searchInput || specialization || sort !== "name_asc");
  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setSpecialization("");
    setSort("name_asc");
    setPage(1);
  };

  return (
    <div>
      {/* Header band */}
      <section className="relative overflow-hidden border-b border-line bg-white">
        <div
          className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-brand-100/80 blur-3xl"
          aria-hidden="true"
        />
        <div className="container-x relative py-10 sm:py-14">
          <nav className="flex items-center gap-1.5 text-xs text-muted" aria-label="Breadcrumb">
            <Link href="/" className="transition hover:text-brand-700">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-ink-soft">Find doctors</span>
          </nav>
          <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <span className="eyebrow">
                <Stethoscope className="h-3.5 w-3.5" /> Doctor directory
              </span>
              <h1 className="mt-3 max-w-2xl font-display text-4xl font-semibold leading-[1.05] text-ink sm:text-[52px]">
                Find a doctor who <span className="italic text-brand-700">listens.</span>
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-soft">
                Every specialist on DocSlot is verified, with transparent fees and live slot availability. Search,
                filter and book in a couple of clicks.
              </p>
            </div>
            <div className="hidden items-center gap-3 rounded-2xl border border-line bg-cream px-4 py-3 text-sm text-ink-soft lg:flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-cream">
                <SlidersHorizontal className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Tip</span>
                Filter by specialty, then sort by fee or experience
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Toolbar + results */}
      <section className="container-x py-8 sm:py-10">
        <div className="card p-3 sm:p-4">
          <div className="grid gap-2.5 lg:grid-cols-[1fr_230px_210px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by doctor name, specialty or clinic…"
                aria-label="Search doctors"
                className="input h-12 pl-10 pr-10"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-cream-deep hover:text-ink"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            <div>
              <select
                value={specialization}
                onChange={(e) => {
                  setSpecialization(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by specialty"
                className="select h-12"
              >
                <option value="">All specialties</option>
                {specializations.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name} ({s.doctors})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                aria-label="Sort doctors"
                className="select h-12"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Sort: {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hasFilters ? (
            <div className="mt-3 flex flex-wrap items-center gap-2 px-1">
              <span className="text-xs text-muted">Active filters:</span>
              {specialization ? (
                <button
                  type="button"
                  onClick={() => {
                    setSpecialization("");
                    setPage(1);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800 transition hover:bg-brand-100"
                >
                  {specialization} <X className="h-3 w-3" />
                </button>
              ) : null}
              {debouncedSearch ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setDebouncedSearch("");
                    setPage(1);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800 transition hover:bg-brand-100"
                >
                  “{debouncedSearch}” <X className="h-3 w-3" />
                </button>
              ) : null}
              <button type="button" onClick={clearFilters} className="text-xs font-semibold text-coral-600 underline-offset-2 hover:underline">
                Clear all
              </button>
            </div>
          ) : null}
        </div>

        <div className="mt-7 flex items-center justify-between gap-3">
          <p className="text-sm text-muted">
            {loading ? (
              "Finding doctors…"
            ) : pagination ? (
              <>
                <span className="font-semibold text-ink">{pagination.total}</span> doctor
                {pagination.total === 1 ? "" : "s"} found
                {specialization ? (
                  <>
                    {" "}
                    in <span className="font-semibold text-brand-700">{specialization}</span>
                  </>
                ) : null}
              </>
            ) : null}
          </p>
        </div>

        <div className="mt-4">
          {loading ? (
            <CardGridSkeleton count={6} />
          ) : error ? (
            <div className="card">
              <ErrorState message={error} onRetry={() => void load()} />
            </div>
          ) : doctors.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={Stethoscope}
                title="No doctors match your search"
                description="Try a different specialty or a shorter search term. New specialists join DocSlot regularly."
                action={
                  hasFilters ? (
                    <button type="button" onClick={clearFilters} className="btn btn-primary btn-md">
                      Clear filters
                    </button>
                  ) : null
                }
              />
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doctor) => (
                <DoctorCard key={doctor._id} doctor={doctor} />
              ))}
            </div>
          )}
        </div>

        {pagination && pagination.totalPages > 1 && !loading && !error ? (
          <Pagination
            pagination={pagination}
            onPage={(p) => {
              setPage(p);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="mt-10"
          />
        ) : null}
      </section>
    </div>
  );
}

export default function DoctorsPage() {
  return (
    <Suspense fallback={<div className="container-x py-16"><CardGridSkeleton count={6} /></div>}>
      <DoctorsDirectory />
    </Suspense>
  );
}
