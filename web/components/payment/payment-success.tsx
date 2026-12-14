"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock,
  MapPin,
  RefreshCw,
  Search,
  Ticket,
  TrainFront,
  Users,
} from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import {
  bookingStatusStyles,
  bookingTotal,
  formatBookingStatus,
  formatDateTime,
  formatFare,
} from "@/lib/booking-display"
import { getBooking, type BookingDetail } from "@/lib/bookings"
import { getTrain, type ManagedTrain } from "@/lib/trains"
import { cn } from "@/lib/utils"

type PaymentSuccessProps = {
  bookingId?: string
  tranId?: string
}

function PaymentSuccess({ bookingId, tranId }: PaymentSuccessProps) {
  const [booking, setBooking] = useState<BookingDetail | null>(null)
  const [train, setTrain] = useState<ManagedTrain | null>(null)
  const [isLoading, setIsLoading] = useState(Boolean(bookingId))
  const [error, setError] = useState("")
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!bookingId) return

    let cancelled = false

    async function loadBooking() {
      setIsLoading(true)
      setError("")

      try {
        const nextBooking = await getBooking(bookingId as string)
        let nextTrain: ManagedTrain | null = null

        try {
          nextTrain = await getTrain(nextBooking.trainId)
        } catch {
          nextTrain = null
        }

        if (cancelled) return

        setBooking(nextBooking)
        setTrain(nextTrain)
      } catch (loadError) {
        if (cancelled) return

        setBooking(null)
        setTrain(null)
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Couldn't load your booking details."
        )
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void loadBooking()

    return () => {
      cancelled = true
    }
  }, [bookingId, reloadKey])

  const totalMinor = booking ? bookingTotal(booking, train ?? undefined) : null
  const isPending = booking?.status === "PENDING_PAYMENT"
  const isRefunded = booking?.status === "PAID_UNCONFIRMED"

  const StatusIcon = isRefunded ? CircleAlert : isPending ? Clock : CheckCircle2

  const title = isRefunded
    ? "Payment received"
    : isPending
      ? "Confirming your booking"
      : "You're all set"

  const description = isRefunded
    ? "Your payment went through, but the ticket could not be confirmed."
    : isPending
      ? "Your payment was received and we're confirming your seats. Refresh in a moment to see the latest status."
      : "Your payment was received and your booking details are below."

  return (
    <>
      <Card className="mt-8 gap-0 overflow-hidden py-0">
        <CardHeader className="border-b border-border px-6 py-6">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                "flex size-12 shrink-0 items-center justify-center rounded-full",
                isRefunded
                  ? "bg-destructive/10 text-destructive"
                  : isPending
                    ? "bg-amber-100 text-amber-900"
                    : "bg-signal/10 text-signal-strong"
              )}
            >
              <StatusIcon
                aria-hidden="true"
                className="size-6"
                strokeWidth={1.8}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="font-heading text-xl font-extrabold tracking-[-0.03em]">
                  {title}
                </CardTitle>
                {booking ? (
                  <Badge
                    variant="outline"
                    className={cn(
                      "h-auto rounded-md px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.1em] uppercase",
                      bookingStatusStyles[booking.status] ??
                        "border-line bg-muted/50 text-track-strong"
                    )}
                  >
                    {formatBookingStatus(booking.status)}
                  </Badge>
                ) : null}
              </div>
              <CardDescription className="mt-1 text-[13px] leading-6">
                {description}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 px-6 py-6">
          {isLoading ? (
            <div
              className="space-y-4"
              aria-busy="true"
              aria-label="Loading booking details"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                {[0, 1, 2, 3].map((item) => (
                  <Skeleton key={item} className="h-14 rounded-lg" />
                ))}
              </div>
              <Skeleton className="h-20 rounded-lg" />
            </div>
          ) : error || !booking ? (
            <>
              {bookingId ? (
                <Alert variant="destructive">
                  <CircleAlert aria-hidden="true" strokeWidth={2} />
                  <AlertDescription>
                    {error ||
                      "We couldn't load this booking. You can still find it from your bookings page."}
                  </AlertDescription>
                </Alert>
              ) : (
                <p className="text-[13px] leading-6 text-muted-foreground">
                  We don&apos;t have a booking to show for this payment. Open
                  your bookings page to see your latest tickets.
                </p>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                {bookingId ? (
                  <IdBlock label="Booking ID" value={bookingId} />
                ) : null}
                {tranId ? (
                  <IdBlock label="Transaction ID" value={tranId} />
                ) : null}
              </div>

              {bookingId ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setReloadKey((key) => key + 1)}
                  className="font-semibold"
                >
                  <RefreshCw
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={1.8}
                  />
                  Try again
                </Button>
              ) : null}
            </>
          ) : (
            <>
              {booking.refundNotice ? (
                <Alert variant="destructive">
                  <CircleAlert aria-hidden="true" strokeWidth={2} />
                  <AlertDescription>
                    {booking.refundNotice.message}
                  </AlertDescription>
                </Alert>
              ) : null}

              {isPending ? (
                <Alert className="border-amber-200 bg-amber-50/70 text-amber-950">
                  <Clock
                    aria-hidden="true"
                    strokeWidth={2}
                    className="text-amber-700"
                  />
                  <AlertDescription className="text-[13px] leading-6 text-amber-900">
                    Payment confirmation is still in progress. Refresh to check
                    again.
                  </AlertDescription>
                </Alert>
              ) : null}

              <div className="grid gap-5 sm:grid-cols-2">
                <DetailRow
                  icon={
                    <TrainFront
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={1.8}
                    />
                  }
                  label="Train"
                  value={
                    train
                      ? `${train.name} · #${train.number}`
                      : "Details unavailable"
                  }
                />
                <DetailRow
                  icon={
                    <MapPin
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={1.8}
                    />
                  }
                  label="Route"
                  value={
                    train ? (
                      <span className="inline-flex flex-wrap items-center gap-1.5">
                        <span>{train.origin}</span>
                        <ArrowRight
                          aria-hidden="true"
                          className="size-3 text-signal-strong"
                          strokeWidth={2}
                        />
                        <span>{train.destination}</span>
                      </span>
                    ) : (
                      "Unavailable"
                    )
                  }
                />
                <DetailRow
                  icon={
                    <Clock
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={1.8}
                    />
                  }
                  label="Departure / arrival"
                  value={
                    train
                      ? `${train.departureTime} → ${train.arrivalTime}`
                      : "Unavailable"
                  }
                />
                <DetailRow
                  icon={
                    <CalendarDays
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={1.8}
                    />
                  }
                  label={booking.confirmedAt ? "Confirmed on" : "Booked on"}
                  value={formatDateTime(
                    booking.confirmedAt ?? booking.createdAt
                  )}
                />
              </div>

              <div className="border-t border-border pt-5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                  <Users
                    aria-hidden="true"
                    className="size-3.5"
                    strokeWidth={2}
                  />
                  Passengers
                </p>
                {booking.tickets.length > 0 ? (
                  <ol className="mt-3 grid gap-2 sm:grid-cols-2">
                    {booking.tickets.map((ticket, index) => (
                      <li
                        key={`${ticket.passengerName}-${index}`}
                        className="flex items-center gap-3 rounded-lg border border-line bg-platform/60 px-3 py-2"
                      >
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-signal/10 text-[10px] font-bold text-signal-strong">
                          {index + 1}
                        </span>
                        <span className="text-[13px] font-medium text-foreground">
                          {ticket.passengerName}
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-2 text-[13px] text-muted-foreground">
                    No passenger names are recorded for this booking.
                  </p>
                )}
              </div>

              <div className="border-t border-border pt-5">
                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-sm text-muted-foreground">
                    Fare per ticket
                  </p>
                  <p className="text-sm font-medium text-foreground">
                    {train ? formatFare(train.fare.amountMinor) : "—"}
                  </p>
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-4">
                  <p className="text-sm text-muted-foreground">Tickets</p>
                  <p className="text-sm font-medium text-foreground">
                    {booking.quantity}
                  </p>
                </div>

                <Separator className="my-4" />

                <div className="flex items-baseline justify-between gap-4">
                  <p className="text-[13px] font-semibold text-foreground">
                    {booking.totalPaid ? "Total paid" : "Total (est.)"}
                  </p>
                  <p className="font-heading text-xl font-extrabold tracking-[-0.02em] text-midnight">
                    {typeof totalMinor === "number"
                      ? formatFare(totalMinor)
                      : "—"}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 border-t border-border pt-5 sm:grid-cols-2">
                <IdBlock
                  label="Booking reference"
                  value={
                    booking.bookingReference ?? "Issued after confirmation"
                  }
                  muted={!booking.bookingReference}
                />
                <IdBlock label="Booking ID" value={booking.id} />
                {tranId ? (
                  <IdBlock label="Transaction ID" value={tranId} />
                ) : null}
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  render={<Link href={`/payment/${booking.id}`} />}
                  nativeButton={false}
                  className="h-10 font-semibold"
                >
                  <Ticket
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={1.8}
                  />
                  View booking
                </Button>
                <Button
                  render={<Link href="/dashboard/bookings" />}
                  nativeButton={false}
                  variant="outline"
                  className="h-10 font-semibold"
                >
                  My bookings
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={1.8}
                  />
                </Button>
                <Button
                  render={<Link href="/search" />}
                  nativeButton={false}
                  variant="outline"
                  className="h-10 font-semibold"
                >
                  <Search
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={1.8}
                  />
                  Find trains
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </>
  )
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: ReactNode
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 text-muted-foreground">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10.5px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          {label}
        </p>
        <p className="mt-1 text-[13px] font-medium text-foreground">{value}</p>
      </div>
    </div>
  )
}

function IdBlock({
  label,
  value,
  muted,
}: {
  label: string
  value: string
  muted?: boolean
}) {
  return (
    <div className="rounded-lg border border-line bg-platform/60 px-4 py-3">
      <p className="text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
        {label}
      </p>
      <p
        className={cn(
          "mt-1 font-mono text-xs font-semibold break-all",
          muted ? "text-muted-foreground" : "text-foreground"
        )}
      >
        {value}
      </p>
    </div>
  )
}

export { PaymentSuccess }
