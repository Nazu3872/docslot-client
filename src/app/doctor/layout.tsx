import type { ReactNode } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { RoleGuard } from "@/components/RoleGuard";

export default function DoctorLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard role="doctor">
      <DashboardShell role="doctor">{children}</DashboardShell>
    </RoleGuard>
  );
}
