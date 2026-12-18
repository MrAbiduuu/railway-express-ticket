import type { Metadata } from "next"

import { BookingList } from "@/components/dashboard/booking-list"

export const metadata: Metadata = {
  title: "Manage bookings | Trackline",
  description: "Operator and admin view of all Trackline bookings.",
}

export default function ManageBookingsPage() {
  return <BookingList staffView />
}
