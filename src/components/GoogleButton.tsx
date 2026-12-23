"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

type GoogleCredentialResponse = { credential?: string };

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
            ux_mode?: "popup" | "redirect";
          }) => void;
          renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
  }
}

export function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("h-4 w-4", className)} aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.63h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.8Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.93l-3.88-3c-1.08.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.72-4.96H1.27v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.28 14.26A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.55.38-2.26v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.36l4.01-3.1Z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.64l4.01 3.1C6.22 6.88 8.87 4.77 12 4.77Z" />
    </svg>
  );
}

/**
 * Renders Google's official "Continue with Google" button using Google Identity
 * Services. On success Google returns an ID token (credential) which we send
 * to our Express API — the server verifies it with Google and issues our own JWT.
 */
export function GoogleButton({
  onCredential,
  disabled = false,
}: {
  onCredential: (credential: string) => void;
  disabled?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    callbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!CLIENT_ID) {
      setFailed(true);
      return;
    }
    let cancelled = false;

    const render = () => {
      if (cancelled || !containerRef.current || !window.google?.accounts?.id) return;
      try {
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          ux_mode: "popup",
          callback: (response) => {
            if (response.credential) callbackRef.current(response.credential);
          },
        });
        // Google renders the button at a fixed pixel width, so keep it inside the
        // card on narrow phones (the card loses 90px to page + card padding).
        const cardWidth = Math.max(200, (typeof window !== "undefined" ? window.innerWidth : 390) - 90);
        const width = Math.min(360, Math.max(200, Math.min(containerRef.current.clientWidth || 320, cardWidth)));
        containerRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(containerRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "continue_with",
          logo_alignment: "center",
          width,
        });
        setReady(true);
      } catch {
        setFailed(true);
      }
    };

    if (window.google?.accounts?.id) {
      render();
      return () => {
        cancelled = true;
      };
    }

    const existing = document.getElementById("google-gsi-script") as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", render);
      return () => {
        cancelled = true;
        existing.removeEventListener("load", render);
      };
    }

    const script = document.createElement("script");
    script.id = "google-gsi-script";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = render;
    script.onerror = () => {
      if (!cancelled) setFailed(true);
    };
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) {
    return (
      <div className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-dashed border-line-strong bg-cream px-4 py-2.5 text-center text-[12.5px] font-medium leading-snug text-muted">
        <GoogleIcon className="shrink-0 opacity-60" /> Google sign-in isn&apos;t available right now — please use email and password.
      </div>
    );
  }

  return (
    <div className="relative flex min-h-11 w-full items-center justify-center">
      {!ready ? (
        <div className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-line-strong bg-white text-sm font-semibold text-ink-soft">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink-soft/30 border-t-ink-soft" />
          Loading Google sign-in…
        </div>
      ) : null}
      {/* The GSI widget is positioned out of flow so its fixed pixel width can never
          stretch the parent grid column on small screens. */}
      <div
        ref={containerRef}
        className={cn(
          "absolute inset-0 flex items-center justify-center overflow-hidden rounded-full",
          !ready && "pointer-events-none opacity-0",
          disabled && "pointer-events-none opacity-60"
        )}
      />
    </div>
  );
}
