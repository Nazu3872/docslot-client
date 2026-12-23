"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Stethoscope,
  UserRound,
  Users,
  Wallet,
  X,
  type LucideProps,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { useAuth } from "@/components/auth";
import { Avatar } from "@/components/ui";
import { cn } from "@/lib/cn";
import { dhakaToday, formatDate, roleHome } from "@/lib/format";
import type { UserRole } from "@/lib/types";

type NavItem = { href: string; label: string; icon: React.ComponentType<LucideProps>; exact?: boolean };

const NAV: Record<UserRole, NavItem[]> = {
  patient: [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/appointments", label: "My appointments", icon: CalendarDays },
    { href: "/dashboard/payments", label: "Payments", icon: Wallet },
    { href: "/dashboard/profile", label: "Profile", icon: UserRound },
  ],
  doctor: [
    { href: "/doctor/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/doctor/appointments", label: "Appointments", icon: CalendarDays },
    { href: "/doctor/profile", label: "Profile", icon: UserRound },
  ],
  admin: [
    { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/admin/users", label: "Users", icon: Users },
    { href: "/admin/doctors", label: "Doctors", icon: Stethoscope },
    { href: "/admin/appointments", label: "Appointments", icon: CalendarDays },
    { href: "/admin/payments", label: "Payments", icon: ReceiptText },
    { href: "/admin/profile", label: "Profile", icon: UserRound },
  ],
};

const ROLE_LABEL: Record<UserRole, string> = {
  patient: "Patient",
  doctor: "Doctor",
  admin: "Admin",
};

export function DashboardShell({ role, children }: { role: UserRole; children: ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const handleLogout = () => {
    logout();
    toast.success("Signed out. See you soon!");
    router.push("/login");
  };

  const items = NAV[role];
  const home = roleHome(role);

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  const sidebar = (
    <div className="relative flex h-full flex-col overflow-hidden bg-brand-950 text-cream">
      <div
        className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-brand-700/45 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-coral-500/15 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: "radial-gradient(#fff 1.2px, transparent 1.2px)", backgroundSize: "22px 22px" }}
        aria-hidden="true"
      />

      <div className="relative flex items-center justify-between px-6 pb-2 pt-6">
        <Logo href={home} theme="light" />
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="flex h-9 w-9 items-center justify-center rounded-full text-cream/70 transition hover:bg-white/10 hover:text-cream lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>

      <div className="relative px-6 pt-4">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-200">
          <span className="h-1.5 w-1.5 rounded-full bg-coral-400" />
          {ROLE_LABEL[role]} workspace
        </span>
      </div>

      <nav className="relative mt-7 flex-1 space-y-1 overflow-y-auto px-4" aria-label={`${ROLE_LABEL[role]} navigation`}>
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-cream/35">Menu</p>
        {items.map((item) => {
          const active = isActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition",
                active
                  ? "bg-cream text-brand-900 shadow-[0_14px_28px_-16px_rgba(0,0,0,0.6)]"
                  : "text-cream/70 hover:bg-white/[0.07] hover:text-cream"
              )}
            >
              <item.icon className={cn("h-[18px] w-[18px]", active ? "text-coral-500" : "text-cream/55")} />
              {item.label}
            </Link>
          );
        })}

        {role === "patient" ? (
          <div className="mt-6 rounded-[22px] border border-white/10 bg-white/[0.06] p-4">
            <p className="font-display text-[18px] font-semibold leading-snug text-cream">Not feeling well?</p>
            <p className="mt-1 text-xs leading-relaxed text-cream/60">
              Find a verified specialist and lock a slot in under two minutes.
            </p>
            <Link href="/doctors" className="btn btn-coral btn-sm mt-3.5 w-full">
              Book appointment
            </Link>
          </div>
        ) : null}
      </nav>

      <div className="relative border-t border-white/10 p-4">
        <div className="flex items-center gap-3 rounded-2xl bg-white/[0.05] p-3">
          <Avatar name={user?.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-cream">{user?.name || "—"}</p>
            <p className="truncate text-[11px] text-cream/55">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-cream/60 transition hover:bg-white/10 hover:text-coral-300"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[272px] shrink-0 lg:block">{sidebar}</aside>

      {/* Mobile drawer */}
      <div
        className={cn(
          "fixed inset-0 z-[60] bg-brand-950/55 backdrop-blur-sm transition-opacity lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-[70] w-[286px] max-w-[86vw] shadow-lift transition-transform duration-300 lg:hidden",
          open ? "translate-x-0" : "-translate-x-full"
        )}
        aria-hidden={!open}
      >
        {sidebar}
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-line/80 bg-cream/85 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <p className="text-sm font-bold text-ink">{ROLE_LABEL[role]} workspace</p>
                <p className="hidden text-[11.5px] text-muted sm:block">
                  {formatDate(dhakaToday(), { weekday: "long", day: "numeric", month: "long" })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {role === "patient" ? (
                <Link href="/doctors" className="btn btn-primary btn-sm hidden sm:inline-flex">
                  Book a visit
                </Link>
              ) : null}
              <Link href="/" className="btn btn-ghost btn-sm hidden md:inline-flex">
                View site
              </Link>
              <div className="flex items-center gap-2.5 rounded-full border border-line bg-white py-1 pl-1 pr-3">
                <Avatar name={user?.name} size="sm" />
                <span className="hidden max-w-[120px] truncate text-[13px] font-semibold text-ink sm:block">
                  {user?.name}
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1260px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

export function PageHeading({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="min-w-0">
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h1 className="mt-2 font-display text-[30px] font-semibold leading-[1.1] text-ink sm:text-[36px]">{title}</h1>
        {subtitle ? <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
