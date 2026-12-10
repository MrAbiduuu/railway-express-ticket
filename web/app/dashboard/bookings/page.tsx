import type { Metadata } from "next"

import { BookingList } from "@/components/dashboard/booking-list"

export const metadata: Metadata = {
  title: "Bookings | Trackline",
  description: "Your Trackline bookings and ticket history.",
}

export default function DashboardBookingsPage() {
  return <BookingList />
}
