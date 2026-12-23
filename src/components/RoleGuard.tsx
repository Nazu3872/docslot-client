"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useAuth } from "@/components/auth";
import { FullScreenLoader } from "@/components/ui";
import { getToken } from "@/lib/api";
import { roleHome } from "@/lib/format";
import type { UserRole } from "@/lib/types";

/**
 * Client-side guard for private dashboard routes.
 * - Not signed in -> /login?next=<the page they wanted>
 * - Signed in with the wrong role -> their own dashboard
 * - Token valid but session could not be loaded (server unreachable) -> retry screen
 */
export function RoleGuard({ role, children }: { role: UserRole; children: ReactNode }) {
  const { user, loading, refresh } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      if (!getToken()) {
        const next = pathname && pathname !== "/" ? pathname : "";
        router.replace(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
      }
      return;
    }
    if (user.role !== role) {
      router.replace(roleHome(user.role));
    }
  }, [user, loading, role, router, pathname]);

  if (loading) return <FullScreenLoader label="Checking your access…" />;

  if (!user) {
    if (getToken()) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-cream px-6 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <AlertTriangle className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold text-ink">We couldn&apos;t verify your session</h1>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
            The server may be waking up or your connection dropped. Your sign-in is still saved — try again.
          </p>
          <button
            type="button"
            onClick={() => {
              void refresh().then((u) => {
                if (!u && !getToken()) router.replace(`/login?next=${encodeURIComponent(pathname || "")}`);
              });
            }}
            className="btn btn-primary btn-md mt-6"
          >
            <RefreshCw className="h-4 w-4" /> Try again
          </button>
        </div>
      );
    }
    return <FullScreenLoader label="Redirecting to sign in…" />;
  }

  if (user.role !== role) {
    return <FullScreenLoader label="Taking you to your dashboard…" />;
  }

  return <>{children}</>;
}
