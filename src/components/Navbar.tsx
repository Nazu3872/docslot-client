"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useAuth } from "@/components/auth";
import { Avatar } from "@/components/ui";
import { cn } from "@/lib/cn";
import { roleHome } from "@/lib/format";

const NAV_LINKS = [
  { href: "/doctors", label: "Find doctors" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#why-docslot", label: "Why DocSlot" },
];

export function Navbar() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setOpen(false);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-cream/85 backdrop-blur-xl">
      <div className="container-x flex h-[72px] items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => {
            const active = link.href === "/doctors" && pathname.startsWith("/doctors");
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition",
                  active ? "bg-brand-50 text-brand-800" : "text-ink-soft hover:bg-white/70 hover:text-brand-800"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          {loading ? (
            <div className="skeleton h-10 w-36 rounded-full" />
          ) : user ? (
            <>
              <Link href={roleHome(user.role)} className="btn btn-primary btn-sm">
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </Link>
              <Link
                href={roleHome(user.role) === "/dashboard" ? "/dashboard/profile" : `${roleHome(user.role).replace("/dashboard", "")}/profile`}
                className="flex items-center gap-2.5 rounded-full border border-line bg-white py-1 pl-1 pr-3.5 transition hover:border-brand-300"
              >
                <Avatar name={user.name} size="sm" />
                <span className="text-sm font-semibold text-ink">{user.name.split(" ")[0]}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex h-10 w-10 items-center justify-center rounded-full text-muted transition hover:bg-white hover:text-red-600"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">
                Sign in
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm">
                Get started <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-line bg-cream/95 backdrop-blur-xl lg:hidden">
          <div className="container-x flex flex-col gap-1 py-4">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 text-[15px] font-medium text-ink-soft transition hover:bg-white hover:text-brand-800"
              >
                {link.label}
              </Link>
            ))}
            <div className="my-3 h-px bg-line" />
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 px-1">
                  <Avatar name={user.name} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                    <p className="truncate text-xs capitalize text-muted">{user.role}</p>
                  </div>
                </div>
                <Link href={roleHome(user.role)} onClick={() => setOpen(false)} className="btn btn-primary btn-md w-full">
                  <LayoutDashboard className="h-4 w-4" /> Go to dashboard
                </Link>
                <button type="button" onClick={handleLogout} className="btn btn-outline btn-md w-full">
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link href="/login" onClick={() => setOpen(false)} className="btn btn-outline btn-md">
                  Sign in
                </Link>
                <Link href="/register" onClick={() => setOpen(false)} className="btn btn-primary btn-md">
                  Get started
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
