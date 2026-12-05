import { DashboardRoleGuard } from "@/components/dashboard/dashboard-role-guard"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <DashboardShell>
      <DashboardRoleGuard>{children}</DashboardRoleGuard>
    </DashboardShell>
  )
}
