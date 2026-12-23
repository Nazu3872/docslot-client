import Link from "next/link";
import { cn } from "@/lib/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("h-9 w-9 shrink-0", className)} aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#0B5D54" />
      <rect x="17" y="10" width="6" height="20" rx="3" fill="#FBF8F2" />
      <rect x="10" y="17" width="20" height="6" rx="3" fill="#FBF8F2" />
      <circle cx="30.5" cy="9.5" r="4" fill="#EE6A45" stroke="#0B5D54" strokeWidth="1.5" />
    </svg>
  );
}

export function Logo({
  href = "/",
  theme = "dark",
  className,
  markClassName,
}: {
  href?: string;
  theme?: "dark" | "light";
  className?: string;
  markClassName?: string;
}) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5", className)} aria-label="DocSlot home">
      <LogoMark className={cn("transition-transform duration-300 group-hover:-rotate-6", markClassName)} />
      <span
        className={cn(
          "font-display text-[23px] font-semibold leading-none tracking-[-0.03em]",
          theme === "light" ? "text-cream" : "text-ink"
        )}
      >
        DocSlot<span className="text-coral-500">.</span>
      </span>
    </Link>
  );
}
