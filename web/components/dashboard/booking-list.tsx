"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  CircleAlert,
  CircleCheck,
  Clock,
  RefreshCw,
  Ticket,
} from "lucide-react"
import { cn } from "cn"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { authClient } from "@/lib/auth-client"
import {
  bookingStatusStyles,
  bookingTotal,
  formatBookingDate,
  formatBookingStatus,
  formatFare,
} from "@/lib/booking-display"
import { listBookings, type BookingDetail } from "@/lib/bookings"
import { displayRole } from "@/lib/roles"
import { listTrains, type ManagedTrain } from "@/lib/trains"

type BookingListProps = {
  /** When true, show all bookings as a simple table (operator/admin). */
  staffView?: boolean
}

function BookingList({ staffView = false }: BookingListProps) {
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const role = displayRole(session?.user?.role)
  const isStaff = staffView || role === "OPERATOR" || role === "ADMIN"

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
        setTrains(Object.fromEntries(nextTrains.map((train) => [train.id, train])))
      } catch (error) {
        if (!active) return
        setBookings([])
        setTrains({})
        setLoadError(
          error instanceof Error ? error.message : "Couldn't load bookings. Please try again."
        )
      } finally {
        if (active) setIsLoading(false)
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
    () => bookings.filter((booking) => booking.status === "PENDING_PAYMENT").length,
    [bookings]
  )
  const paidUnconfirmedCount = useMemo(
    () => bookings.filter((booking) => booking.status === "PAID_UNCONFIRMED").length,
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
              ? "All passenger bookings on Trackline, loaded in one list with no pagination."
              : "Every trip you have booked on Trackline, including tickets still waiting for payment."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!showLoading && bookings.length > 0 ? (
            <Badge variant="ghost" className="h-8 bg-signal/10 px-3 text-[11px] font-semibold text-signal-strong">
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
            <RefreshCw aria-hidden="true" className={cn("size-4", showLoading && "animate-spin")} strokeWidth={1.8} />
            Refresh
          </Button>
          {!isStaff ? (
            <Button render={<Link href="/search" />} nativeButton={false} className="h-9 px-4 text-[13px] font-semibold">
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
            <Button type="button" size="sm" onClick={() => setReloadKey((key) => key + 1)} className="font-semibold">
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : showLoading ? (
        <div className="mt-8 space-y-4" aria-busy="true" aria-label="Loading bookings">
          <div className="grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <Skeleton key={item} className="h-24 rounded-lg" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-lg" />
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
                ? "Bookings will appear here as soon as passengers create them."
                : "Find a train, choose your seats, and your tickets will show up here after payment."}
            </p>
            {!isStaff ? (
              <Button render={<Link href="/search" />} nativeButton={false} className="mt-5 h-10 px-4 text-[13px] font-semibold">
                Find trains
                <ArrowRight aria-hidden="true" className="size-4" strokeWidth={2} />
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <div className="mt-8 space-y-4">
          <div className={cn("grid gap-4", isStaff ? "sm:grid-cols-4" : "sm:grid-cols-3")}>
            <div className="rounded-lg border border-border bg-card px-4 py-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                <Ticket aria-hidden="true" className="size-3.5" strokeWidth={2} />
                Bookings
              </p>
              <p className="mt-2 font-heading text-2xl font-extrabold tracking-[-0.03em] text-foreground">
                {bookings.length}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-card px-4 py-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                <CircleCheck aria-hidden="true" className="size-3.5" strokeWidth={2} />
                Confirmed
              </p>
              <p className="mt-2 font-heading text-2xl font-extrabold tracking-[-0.03em] text-signal-strong">
                {confirmedCount}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-card px-4 py-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                <Clock aria-hidden="true" className="size-3.5" strokeWidth={2} />
                Awaiting payment
              </p>
              <p className="mt-2 font-heading text-2xl font-extrabold tracking-[-0.03em] text-amber-900">
                {pendingCount}
              </p>
            </div>
            {isStaff ? (
              <div className="rounded-lg border border-border bg-card px-4 py-4">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  <CircleAlert aria-hidden="true" className="size-3.5" strokeWidth={2} />
                  Paid / unconfirmed
                </p>
                <p className="mt-2 font-heading text-2xl font-extrabold tracking-[-0.03em] text-destructive">
                  {paidUnconfirmedCount}
                </p>
              </div>
            ) : null}
          </div>

          {isStaff ? (
            <Card className="gap-0 overflow-hidden py-0">
              <CardHeader className="border-b border-border px-5 py-4 sm:px-6">
                <CardTitle className="font-heading text-lg font-extrabold tracking-[-0.02em]">
                  Booking records
                </CardTitle>
                <CardDescription className="text-[13px] leading-6">
                  All records from the API in a single table — no pagination.
                </CardDescription>
              </CardHeader>
              <CardContent className="px-0 py-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-5 sm:pl-6">Reference / ID</TableHead>
                      <TableHead>Passengers</TableHead>
                      <TableHead>User ID</TableHead>
                      <TableHead>Train</TableHead>
                      <TableHead>Route</TableHead>
                      <TableHead className="text-center">Tickets</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="pr-5 sm:pr-6">Booked</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bookings.map((booking) => {
                      const train = trains[booking.trainId]
                      const totalMinor = bookingTotal(booking, train)
                      const passengerLabel =
                        booking.tickets.length > 0
                          ? booking.tickets.map((t) => t.passengerName).join(", ")
                          : "—"

                      return (
                        <TableRow key={booking.id}>
                          <TableCell className="pl-5 align-top sm:pl-6">
                            <div className="max-w-[180px]">
                              <p className="font-mono text-[11px] font-semibold break-all text-foreground">
                                {booking.bookingReference ?? booking.id}
                              </p>
                              {booking.bookingReference ? (
                                <p className="mt-1 font-mono text-[10px] break-all text-muted-foreground">
                                  {booking.id}
                                </p>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell className="align-top text-[13px] text-foreground">
                            <span className="block max-w-[220px] truncate" title={passengerLabel}>
                              {passengerLabel}
                            </span>
                          </TableCell>
                          <TableCell className="align-top">
                            <span className="block max-w-[160px] truncate font-mono text-[10px] text-muted-foreground" title={booking.userId}>
                              {booking.userId || "—"}
                            </span>
                          </TableCell>
                          <TableCell className="align-top text-[13px] font-medium text-foreground">
                            {train ? train.name : "Unknown train"}
                            <span className="mt-1 block text-[11px] font-normal text-muted-foreground">
                              {train ? `#${train.number}` : booking.trainId}
                            </span>
                          </TableCell>
                          <TableCell className="align-top text-[13px] text-muted-foreground">
                            {train ? `${train.origin} → ${train.destination}` : "—"}
                          </TableCell>
                          <TableCell className="align-top text-center text-[13px] font-medium text-foreground">
                            {booking.quantity}
                          </TableCell>
                          <TableCell className="align-top text-[13px] font-medium text-foreground">
                            {typeof totalMinor === "number" ? formatFare(totalMinor) : "—"}
                          </TableCell>
                          <TableCell className="align-top">
                            <Badge
                              variant="outline"
                              className={cn(
                                "h-auto rounded-md px-2 py-0.5 text-[10px] font-semibold tracking-[0.1em] uppercase",
                                bookingStatusStyles[booking.status] ??
                                  "border-line bg-muted/50 text-track-strong"
                              )}
                            >
                              {formatBookingStatus(booking.status)}
                            </Badge>
                          </TableCell>
                          <TableCell className="pr-5 align-top text-[12px] text-muted-foreground sm:pr-6">
                            {formatBookingDate(booking.createdAt)}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {bookings.map((booking) => {
                const train = trains[booking.trainId]
                const totalMinor = bookingTotal(booking, train)
                const isPending = booking.status === "PENDING_PAYMENT"
                const passengerLabel =
                  booking.tickets.length > 0
                    ? booking.tickets.map((ticket) => ticket.passengerName).join(", ")
                    : "—"

                return (
                  <Card key={booking.id} className="gap-0 overflow-hidden py-0">
                    <CardHeader className="border-b border-border px-5 py-4 sm:px-6">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <CardTitle className="font-heading text-lg font-extrabold tracking-[-0.02em]">
                            {train ? train.name : "Train journey"}
                          </CardTitle>
                          <CardDescription className="mt-1 text-[13px] leading-6">
                            {train
                              ? `Train #${train.number} · ${train.origin} → ${train.destination}`
                              : "Train details are unavailable for this booking."}
                          </CardDescription>
                        </div>
                        <Badge
                          variant="outline"
                          className={cn(
                            "h-auto rounded-md px-2 py-0.5 text-[10px] font-semibold tracking-[0.1em] uppercase",
                            bookingStatusStyles[booking.status] ??
                              "border-line bg-muted/50 text-track-strong"
                          )}
                        >
                          {formatBookingStatus(booking.status)}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="px-5 py-4 sm:px-6">
                      {booking.refundNotice ? (
                        <Alert role="alert" variant="destructive" className="mb-4">
                          <CircleAlert aria-hidden="true" strokeWidth={2} />
                          <AlertDescription>{booking.refundNotice.message}</AlertDescription>
                        </Alert>
                      ) : null}
                      <div className="grid gap-3 text-[13px] sm:grid-cols-2 lg:grid-cols-4">
                        <p>
                          <span className="block text-[10.5px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                            Passengers
                          </span>
                          <span className="mt-1 block truncate text-foreground" title={passengerLabel}>
                            {passengerLabel}
                          </span>
                        </p>
                        <p>
                          <span className="block text-[10.5px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                            Booked on
                          </span>
                          <span className="mt-1 block text-foreground">{formatBookingDate(booking.createdAt)}</span>
                        </p>
                        <p>
                          <span className="block text-[10.5px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                            Tickets
                          </span>
                          <span className="mt-1 block text-foreground">{booking.quantity}</span>
                        </p>
                        <p>
                          <span className="block text-[10.5px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                            Total
                          </span>
                          <span className="mt-1 block font-semibold text-foreground">
                            {typeof totalMinor === "number" ? formatFare(totalMinor) : "—"}
                          </span>
                        </p>
                      </div>
                      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-border pt-4">
                        <div className="space-y-1">
                          <p className="text-[10.5px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                            {booking.bookingReference ? "Booking reference" : "Booking ID"}
                          </p>
                          <p className="font-mono text-xs font-semibold break-all text-foreground">
                            {booking.bookingReference ?? booking.id}
                          </p>
                        </div>
                        <Button
                          render={<Link href={`/payment/${booking.id}`} />}
                          nativeButton={false}
                          variant={isPending ? "default" : "outline"}
                          className="h-9 px-4 text-[13px] font-semibold"
                        >
                          {isPending ? "Complete payment" : "View booking"}
                          <ArrowRight aria-hidden="true" className="size-4" strokeWidth={2} />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export { BookingList }
