import type { Metadata } from "next"

import { DashboardOverview } from "@/components/dashboard/dashboard-overview"

export const metadata: Metadata = {
  title: "Dashboard | Trackline",
  description: "Your Trackline account dashboard.",
}

export default function DashboardPage() {
  return <DashboardOverview />
}
