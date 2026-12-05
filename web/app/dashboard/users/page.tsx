import type { Metadata } from "next"

import { UserRoleManager } from "@/components/dashboard/user-role-manager"

export const metadata: Metadata = {
  title: "Users & roles | Trackline",
  description: "Manage Trackline user roles.",
}

export default function DashboardUsersPage() {
  return <UserRoleManager />
}
