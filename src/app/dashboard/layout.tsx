import type { ReactNode } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { RoleGuard } from "@/components/RoleGuard";

export default function PatientDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard role="patient">
      <DashboardShell role="patient">{children}</DashboardShell>
    </RoleGuard>
  );
}
