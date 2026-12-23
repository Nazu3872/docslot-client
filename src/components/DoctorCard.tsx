import Link from "next/link";
import { ArrowUpRight, BriefcaseMedical, MapPin } from "lucide-react";
import { Avatar } from "@/components/ui";
import { doctorName, formatMoney } from "@/lib/format";
import type { Doctor } from "@/lib/types";

export function DoctorCard({ doctor }: { doctor: Doctor }) {
  return (
    <article className="card group flex flex-col p-5 transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift">
      <div className="flex items-start gap-4">
        <Avatar name={doctor.name} size="lg" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-[19px] font-semibold leading-tight text-ink">
            {doctorName(doctor.name)}
          </h3>
          <p className="mt-1 text-[13px] font-semibold text-brand-700">{doctor.specialization || "General Physician"}</p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{doctor.clinic || "DocSlot Clinic"}</span>
          </p>
        </div>
      </div>

      <p className="mt-4 line-clamp-2 min-h-[42px] text-[13.5px] leading-relaxed text-ink-soft">
        {doctor.bio || "Verified specialist available for online booking through DocSlot."}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-2.5 py-1 text-[11.5px] font-semibold text-ink-soft">
          <BriefcaseMedical className="h-3.5 w-3.5 text-brand-600" />
          {doctor.experienceYears || 0} yrs experience
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-brand-100 bg-brand-50 px-2.5 py-1 text-[11.5px] font-semibold text-brand-800">
          <span className="font-display text-[13px] font-semibold">{formatMoney(doctor.fee)}</span> / visit
        </span>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-line/80 pt-4">
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
          {doctor.isBlocked ? "Unavailable" : "Accepting bookings"}
        </div>
        <Link
          href={`/doctors/${doctor._id}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-700 px-4 py-2 text-[13px] font-semibold text-cream transition group-hover:bg-brand-800"
        >
          Book now <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
