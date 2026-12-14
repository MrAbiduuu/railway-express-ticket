import type { BookingDetail } from "@/lib/bookings"
import type { ManagedTrain } from "@/lib/trains"

export function formatFare(amountMinor: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amountMinor / 100)
}

export function formatDateTime(value: string | null) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(date)
}

export function formatBookingDate(value: string | null) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(date)
}

export function formatBookingStatus(status: string) {
  return status
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/^\w/, (character) => character.toUpperCase())
}

export const bookingStatusStyles: Record<string, string> = {
  CONFIRMED: "border-signal/25 bg-signal/10 text-signal-strong",
  PENDING_PAYMENT: "border-amber-200 bg-amber-50 text-amber-900",
  PAID_UNCONFIRMED: "border-destructive/25 bg-destructive/10 text-destructive",
}

export function bookingTotal(booking: BookingDetail, train?: ManagedTrain) {
  if (booking.totalPaid) {
    return booking.totalPaid.amountMinor
  }

  return train ? train.fare.amountMinor * booking.quantity : null
}
