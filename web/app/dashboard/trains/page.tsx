import type { Metadata } from "next"

import { TrainList } from "@/components/dashboard/train-list"

export const metadata: Metadata = {
  title: "Trains | Trackline",
  description: "View and manage Trackline trains.",
}

export default function DashboardTrainsPage() {
  return <TrainList />
}
