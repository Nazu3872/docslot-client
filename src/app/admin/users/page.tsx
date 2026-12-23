"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Ban, CheckCircle2, Search, ShieldCheck, UserCog, Users, X } from "lucide-react";
import { PageHeading } from "@/components/DashboardShell";
import { useAuth } from "@/components/auth";
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Modal,
  Pagination,
  RolePill,
  Spinner,
  TableSkeleton,
} from "@/components/ui";
import { api, qs } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import type { Pagination as PaginationType, User, UserRole } from "@/lib/types";

const ROLE_OPTIONS: { value: UserRole; label: string; hint: string }[] = [
  { value: "patient", label: "Patient", hint: "Can browse doctors, book visits and pay online." },
  { value: "doctor", label: "Doctor", hint: "Gets a doctor workspace to confirm and complete visits." },
  { value: "admin", label: "Admin", hint: "Full access to users, doctors, appointments and payments." },
];

export default function AdminUsersPage() {
  const { user: me, refresh } = useAuth();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [blocked, setBlocked] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<User[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [roleTarget, setRoleTarget] = useState<User | null>(null);
  const [roleValue, setRoleValue] = useState<UserRole>("patient");
  const [roleSaving, setRoleSaving] = useState(false);
  const [roleError, setRoleError] = useState("");

  const [blockTarget, setBlockTarget] = useState<User | null>(null);
  const [blockSaving, setBlockSaving] = useState(false);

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
    const res = await api<User[]>(`/api/admin/users${qs({ search, role, blocked, sort, page, limit: 8 })}`);
    if (res.ok && res.data) {
      setItems(res.data);
      setPagination(res.pagination || null);
    } else {
      setItems([]);
      setError(res.message);
    }
    setLoading(false);
  }, [search, role, blocked, sort, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const hasFilters = Boolean(searchInput || role || blocked || sort !== "newest");
  const clear = () => {
    setSearchInput("");
    setSearch("");
    setRole("");
    setBlocked("");
    setSort("newest");
    setPage(1);
  };

  const openRoleModal = (target: User) => {
    setRoleTarget(target);
    setRoleValue(target.role);
    setRoleError("");
  };

  const saveRole = async () => {
    if (!roleTarget) return;
    if (roleValue === roleTarget.role) {
      setRoleTarget(null);
      return;
    }
    setRoleSaving(true);
    setRoleError("");
    const res = await api<User>(`/api/admin/users/${roleTarget._id}/role`, {
      method: "PATCH",
      body: { role: roleValue },
    });
    setRoleSaving(false);
    if (res.ok) {
      toast.success(res.message);
      setRoleTarget(null);
      void load();
      if (roleTarget._id === me?._id) void refresh();
      return;
    }
    setRoleError(res.message);
  };

  const confirmBlock = async () => {
    if (!blockTarget) return;
    const nextBlocked = !blockTarget.isBlocked;
    setBlockSaving(true);
    const res = await api<User>(`/api/admin/users/${blockTarget._id}/block`, {
      method: "PATCH",
      body: { isBlocked: nextBlocked },
    });
    setBlockSaving(false);
    if (res.ok) {
      toast.success(res.message);
      setBlockTarget(null);
      void load();
      return;
    }
    toast.error(res.message);
  };

  return (
    <div className="space-y-6">
      <PageHeading
        eyebrow="User management"
        title="Everyone on DocSlot."
        subtitle="Search patients, doctors and admins. Change roles or block accounts — changes take effect immediately because the server re-checks the account on every request."
      />

      <div className="card p-4">
        <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-[1fr_160px_160px_170px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name, email or phone…"
              aria-label="Search users"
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
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by role"
            className="select"
          >
            <option value="">All roles</option>
            <option value="patient">Patients</option>
            <option value="doctor">Doctors</option>
            <option value="admin">Admins</option>
          </select>
          <select
            value={blocked}
            onChange={(e) => {
              setBlocked(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by account status"
            className="select"
          >
            <option value="">All statuses</option>
            <option value="false">Active only</option>
            <option value="true">Blocked only</option>
          </select>
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="Sort users"
            className="select"
          >
            <option value="newest">Newest first</option>
            <option value="name_asc">Name A–Z</option>
          </select>
        </div>
        {hasFilters ? (
          <div className="mt-3 flex items-center gap-3 px-1">
            <span className="text-xs text-muted">{pagination ? `${pagination.total} user(s) match` : "Filtering…"}</span>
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
            icon={Users}
            title="No users match these filters"
            description="Try a different role, status or clear the search to see everyone."
            action={
              <button type="button" onClick={clear} className="btn btn-outline btn-md">
                Clear filters
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead className="border-b border-line bg-cream/60">
                  <tr>
                    <th className="table-th">User</th>
                    <th className="table-th">Role</th>
                    <th className="table-th">Phone</th>
                    <th className="table-th">Joined</th>
                    <th className="table-th">Status</th>
                    <th className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {items.map((u) => {
                    const isSelf = u._id === me?._id;
                    return (
                      <tr key={u._id} className="transition hover:bg-cream/50">
                        <td className="table-td">
                          <div className="flex items-center gap-3">
                            <Avatar name={u.name} size="sm" />
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 truncate font-semibold text-ink">
                                {u.name}
                                {isSelf ? (
                                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-brand-700">
                                    You
                                  </span>
                                ) : null}
                              </p>
                              <p className="truncate text-xs text-muted">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="table-td">
                          <RolePill role={u.role} />
                        </td>
                        <td className="table-td">{u.phone || <span className="text-muted">—</span>}</td>
                        <td className="table-td">
                          <p className="font-medium text-ink-soft">
                            {formatDate(u.createdAt, { day: "numeric", month: "short", year: "numeric" })}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-muted">{formatDateTime(u.createdAt)}</p>
                        </td>
                        <td className="table-td">
                          {u.isBlocked ? (
                            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11.5px] font-semibold leading-none text-red-700">
                              <Ban className="h-3 w-3" /> Blocked
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11.5px] font-semibold leading-none text-emerald-800">
                              <CheckCircle2 className="h-3 w-3" /> Active
                            </span>
                          )}
                        </td>
                        <td className="table-td">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openRoleModal(u)}
                              disabled={isSelf}
                              title={isSelf ? "You cannot change your own role" : "Change role"}
                              className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-white px-3 py-1.5 text-[12.5px] font-semibold text-ink-soft transition hover:border-brand-600 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <UserCog className="h-3.5 w-3.5" /> Role
                            </button>
                            <button
                              type="button"
                              onClick={() => setBlockTarget(u)}
                              disabled={isSelf}
                              title={isSelf ? "You cannot block your own account" : u.isBlocked ? "Unblock user" : "Block user"}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                u.isBlocked
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                  : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                              }`}
                            >
                              {u.isBlocked ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                              {u.isBlocked ? "Unblock" : "Block"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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

      {/* Change role modal */}
      <Modal
        open={roleTarget !== null}
        onClose={roleSaving ? () => undefined : () => setRoleTarget(null)}
        title="Change user role"
        description={roleTarget ? `${roleTarget.name} · ${roleTarget.email}` : undefined}
        size="sm"
      >
        <div className="space-y-4">
          {roleError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-red-700">
              {roleError}
            </div>
          ) : null}

          <div className="space-y-2">
            {ROLE_OPTIONS.map((opt) => {
              const active = roleValue === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setRoleValue(opt.value);
                    setRoleError("");
                  }}
                  className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                    active ? "border-brand-600 bg-brand-50/70 ring-2 ring-brand-500/15" : "border-line bg-white hover:border-brand-300"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border-2 ${
                      active ? "border-brand-700" : "border-line-strong"
                    }`}
                  >
                    {active ? <span className="h-2 w-2 rounded-full bg-brand-700" /> : null}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-ink">{opt.label}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted">{opt.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <p className="flex items-start gap-2 rounded-xl bg-cream px-3.5 py-2.5 text-[12px] leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
            Role changes apply on the user&apos;s very next request. A doctor with active appointments cannot be demoted until
            those visits are resolved.
          </p>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setRoleTarget(null)} disabled={roleSaving} className="btn btn-outline btn-md">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void saveRole()}
              disabled={roleSaving || roleValue === roleTarget?.role}
              className="btn btn-primary btn-md"
            >
              {roleSaving ? <Spinner /> : null} Save role
            </button>
          </div>
        </div>
      </Modal>

      {/* Block / unblock confirm */}
      <ConfirmDialog
        open={blockTarget !== null}
        onClose={() => setBlockTarget(null)}
        onConfirm={() => void confirmBlock()}
        title={blockTarget?.isBlocked ? "Unblock this account?" : "Block this account?"}
        description={
          blockTarget?.isBlocked ? (
            <>
              <span className="font-semibold text-ink">{blockTarget.name}</span> will be able to sign in and use DocSlot
              again right away. Their existing appointments and payments are kept as they are.
            </>
          ) : (
            <>
              <span className="font-semibold text-ink">{blockTarget?.name}</span> will be signed out of every private page
              immediately and won&apos;t be able to sign in or book appointments until unblocked. Their records stay in the
              database.
            </>
          )
        }
        confirmLabel={blockTarget?.isBlocked ? "Yes, unblock" : "Yes, block account"}
        cancelLabel="Cancel"
        tone={blockTarget?.isBlocked ? "primary" : "danger"}
        loading={blockSaving}
      />
    </div>
  );
}
