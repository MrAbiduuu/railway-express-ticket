"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  Clock,
  MapPin,
  RefreshCw,
  Ticket,
  TrainFront,
  Users,
} from "lucide-react"
import { cn } from "cn"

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
import { Skeleton } from "@/components/ui/skeleton"
import { authClient } from "@/lib/auth-client"
import { listBookings, type BookingDetail } from "@/lib/bookings"
import { displayRole } from "@/lib/roles"
import { listTrains, type ManagedTrain } from "@/lib/trains"

function formatFare(amountMinor: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amountMinor / 100)
}

function formatDateTime(value: string | null) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(date)
}

function formatStatus(status: string) {
  return status
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/^\w/, (character) => character.toUpperCase())
}

const statusStyles: Record<string, string> = {
  CONFIRMED: "border-signal/25 bg-signal/10 text-signal-strong",
  PENDING_PAYMENT: "border-amber-200 bg-amber-50 text-amber-900",
  PAID_UNCONFIRMED: "border-destructive/25 bg-destructive/10 text-destructive",
}

function bookingTotal(booking: BookingDetail, train?: ManagedTrain) {
  if (booking.totalPaid) {
    return booking.totalPaid.amountMinor
  }

  return train ? train.fare.amountMinor * booking.quantity : null
}

function BookingList() {
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const role = displayRole(session?.user?.role)
  const isStaff = role === "OPERATOR" || role === "ADMIN"

  const [bookings, setBookings] = useState<BookingDetail[]>([])
  const [trains, setTrains] = useState<Record<string, ManagedTrain>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    async function load() {
      setIsLoading(true)
      setLoadError("")

      try {
        const [nextBookings, nextTrains] = await Promise.all([
          listBookings(),
          listTrains().catch(() => [] as ManagedTrain[]),
        ])

        if (!active) return

        setBookings(nextBookings)
        setTrains(
          Object.fromEntries(nextTrains.map((train) => [train.id, train]))
        )
      } catch (error) {
        if (!active) return

        setBookings([])
        setTrains({})
        setLoadError(
          error instanceof Error
            ? error.message
            : "Couldn't load your bookings. Please try again."
        )
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [reloadKey])

  const confirmedCount = useMemo(
    () => bookings.filter((booking) => booking.status === "CONFIRMED").length,
    [bookings]
  )
  const pendingCount = useMemo(
    () =>
      bookings.filter((booking) => booking.status === "PENDING_PAYMENT").length,
    [bookings]
  )
  const showLoading = isLoading || isSessionPending

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-signal-strong uppercase">
            Bookings
          </p>
          <h1 className="mt-3 font-heading text-[clamp(2rem,4.5vw,3rem)] leading-[1] font-extrabold tracking-[-0.05em] text-foreground">
            {isStaff ? "All bookings" : "My bookings"}
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">
            {isStaff
              ? "Every booking made on Trackline. Passengers only see their own records."
              : "Every trip you have booked on Trackline, including tickets that are still waiting for payment."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!showLoading && bookings.length > 0 ? (
            <Badge
              variant="ghost"
              className="h-8 bg-signal/10 px-3 text-[11px] font-semibold text-signal-strong"
            >
              {bookings.length} {bookings.length === 1 ? "booking" : "bookings"}
            </Badge>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={showLoading}
            className="font-semibold"
          >
            <RefreshCw
              aria-hidden="true"
              className={cn("size-4", showLoading && "animate-spin")}
              strokeWidth={1.8}
            />
            Refresh
          </Button>
          {!isStaff ? (
            <Button
              render={<Link href="/search" />}
              nativeButton={false}
              className="h-9 px-4 text-[13px] font-semibold"
            >
              <Ticket aria-hidden="true" className="size-4" strokeWidth={1.8} />
              Book a trip
            </Button>
          ) : null}
        </div>
      </div>

      {loadError ? (
        <Card className="mt-8 gap-0 py-0">
          <CardContent className="space-y-3 px-5 py-10 sm:px-6">
            <Alert variant="destructive" className="max-w-md">
              <CircleAlert aria-hidden="true" strokeWidth={2} />
              <AlertDescription>{loadError}</AlertDescription>
            </Alert>
            <Button
              type="button"
              size="sm"
              onClick={() => setReloadKey((key) => key + 1)}
              className="font-semibold"
            >
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : showLoading ? (
        <div
          className="mt-8 space-y-4"
          aria-busy="true"
          aria-label="Loading bookings"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className="h-24 rounded-lg" />
            ))}
          </div>
          {[0, 1].map((item) => (
            <Skeleton key={item} className="h-64 rounded-lg" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <Card className="mt-8 gap-0 py-0">
          <CardContent className="px-5 py-14 text-center sm:px-6">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Ticket aria-hidden="true" className="size-5" strokeWidth={1.8} />
            </div>
            <p className="mt-4 text-sm font-medium text-foreground">
              {isStaff ? "No bookings yet" : "You haven't booked a trip yet"}
            </p>
            <p className="mx-auto mt-1 max-w-md text-[13px] leading-6 text-muted-foreground">
              {isStaff
                ? "Bookings will appear here as soon as passengers start paying."
                : "Find a train, choose your seats, and your tickets will show up here after payment."}
            </p>
            {!isStaff ? (
              <Button
                render={<Link href="/search" />}
                nativeButton={false}
                className="mt-5 h-10 px-4 text-[13px] font-semibold"
              >
                Find trains
                <ArrowRight
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={2}
                />
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <div className="mt-8 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-border bg-card px-4 py-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                <Ticket
                  aria-hidden="true"
                  className="size-3.5"
                  strokeWidth={2}
                />
                Bookings
              </p>
              <p className="mt-2 font-heading text-2xl font-extrabold tracking-[-0.03em] text-foreground">
                {bookings.length}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-card px-4 py-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                <CircleCheck
                  aria-hidden="true"
                  className="size-3.5"
                  strokeWidth={2}
                />
                Confirmed
              </p>
              <p className="mt-2 font-heading text-2xl font-extrabold tracking-[-0.03em] text-signal-strong">
                {confirmedCount}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-card px-4 py-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                <Clock
                  aria-hidden="true"
                  className="size-3.5"
                  strokeWidth={2}
                />
                Awaiting payment
              </p>
              <p className="mt-2 font-heading text-2xl font-extrabold tracking-[-0.03em] text-amber-900">
                {pendingCount}
              </p>
            </div>
          </div>

          {bookings.map((booking) => {
            const train = trains[booking.trainId]
            const totalMinor = bookingTotal(booking, train)
            const isPending = booking.status === "PENDING_PAYMENT"

            return (
              <Card key={booking.id} className="gap-0 overflow-hidden py-0">
                <CardHeader className="border-b border-border px-5 py-5 sm:px-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-primary text-signal">
                        <TrainFront
                          aria-hidden="true"
                          className="size-5"
                          strokeWidth={1.8}
                        />
                      </span>
                      <div className="min-w-0">
                        <CardTitle className="font-heading text-xl font-extrabold tracking-[-0.03em]">
                          {train ? train.name : "Train journey"}
                        </CardTitle>
                        <CardDescription className="mt-1 text-[13px] leading-6">
                          {train
                            ? `Train #${train.number} · ${booking.quantity} ${
                                booking.quantity === 1 ? "ticket" : "tickets"
                              }`
                            : "Train details are unavailable for this booking."}
                        </CardDescription>
                      </div>
                    </div>

                    <Badge
                      variant="outline"
                      className={cn(
                        "h-auto rounded-md px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase",
                        statusStyles[booking.status] ??
                          "border-line bg-muted/50 text-track-strong"
                      )}
                    >
                      {formatStatus(booking.status)}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="px-5 py-5 sm:px-6">
                  {booking.refundNotice ? (
                    <Alert role="alert" variant="destructive" className="mb-5">
                      <CircleAlert aria-hidden="true" strokeWidth={2} />
                      <AlertDescription>
                        {booking.refundNotice.message}
                      </AlertDescription>
                    </Alert>
                  ) : null}

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="flex items-start gap-2.5">
                      <MapPin
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                        strokeWidth={1.8}
                      />
                      <div>
                        <p className="text-[10.5px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                          Route
                        </p>
                        <p className="mt-1 text-[13px] font-medium text-foreground">
                          {train ? (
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
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Clock
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                        strokeWidth={1.8}
                      />
                      <div>
                        <p className="text-[10.5px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                          Schedule
                        </p>
                        <p className="mt-1 text-[13px] font-medium text-foreground">
                          {train
                            ? `${train.departureTime} → ${train.arrivalTime}`
                            : "Unavailable"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Users
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                        strokeWidth={1.8}
                      />
                      <div className="min-w-0">
                        <p className="text-[10.5px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                          Passengers
                        </p>
                        <p className="mt-1 truncate text-[13px] font-medium text-foreground">
                          {booking.tickets.length > 0
                            ? booking.tickets
                                .map((ticket) => ticket.passengerName)
                                .join(", ")
                            : `${booking.quantity} ${
                                booking.quantity === 1 ? "ticket" : "tickets"
                              }`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <CalendarDays
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                        strokeWidth={1.8}
                      />
                      <div>
                        <p className="text-[10.5px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                          Booked on
                        </p>
                        <p className="mt-1 text-[13px] font-medium text-foreground">
                          {formatDateTime(booking.createdAt)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-border pt-4">
                    <div className="space-y-1">
                      <p className="text-[10.5px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                        {booking.bookingReference
                          ? "Booking reference"
                          : "Booking ID"}
                      </p>
                      <p className="font-mono text-xs font-semibold break-all text-foreground">
                        {booking.bookingReference ?? booking.id}
                      </p>
                      <p className="text-[13px] text-muted-foreground">
                        Total{" "}
                        <span className="font-semibold text-foreground">
                          {typeof totalMinor === "number"
                            ? formatFare(totalMinor)
                            : "—"}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        render={<Link href={`/payment/${booking.id}`} />}
                        nativeButton={false}
                        variant={isPending ? "default" : "outline"}
                        className="h-9 px-4 text-[13px] font-semibold"
                      >
                        {isPending ? "Complete payment" : "View details"}
                        <ArrowRight
                          aria-hidden="true"
                          className="size-4"
                          strokeWidth={1.8}
                        />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

export { BookingList }
