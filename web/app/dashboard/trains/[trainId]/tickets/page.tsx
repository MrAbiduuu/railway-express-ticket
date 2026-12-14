import type { Metadata } from "next"

import { TrainBookingsTable } from "@/components/dashboard/train-bookings-table"

export const metadata: Metadata = {
  title: "Train tickets | Trackline",
  description: "Tickets for a train.",
}

type TrainTicketsPageProps = {
  params: Promise<{
    trainId: string
  }>
}

export default async function TrainTicketsPage({
  params,
}: TrainTicketsPageProps) {
  const { trainId } = await params

  return <TrainBookingsTable trainId={trainId} />
}
