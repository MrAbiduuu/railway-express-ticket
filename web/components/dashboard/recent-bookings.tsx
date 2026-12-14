"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  CircleAlert,
  RefreshCw,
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
import { Skeleton } from "@/components/ui/skeleton"
import {
  bookingStatusStyles,
  bookingTotal,
  formatBookingDate,
  formatBookingStatus,
  formatFare,
} from "@/lib/booking-display"
import { listBookings, type BookingDetail } from "@/lib/bookings"
import type { UserRole } from "@/lib/roles"
import { listTrains, type ManagedTrain } from "@/lib/trains"
import { cn } from "@/lib/utils"

const RECENT_LIMIT = 3

type RecentBookingsCardProps = {
  userId: string
  role: UserRole
}

function RecentBookingsCard({ userId, role }: RecentBookingsCardProps) {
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
  }, [userId, reloadKey])

  const recentBookings = bookings.slice(0, RECENT_LIMIT)

  return (
    <Card className="mt-5 gap-0 overflow-hidden py-0">
      <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-signal-strong uppercase">
              {isStaff ? "Bookings" : "Your trips"}
            </p>
            <CardTitle className="mt-2 font-heading text-2xl font-extrabold tracking-[-0.04em]">
              {isStaff ? "Latest bookings" : "Recent bookings"}
            </CardTitle>
            <CardDescription className="mt-1 max-w-xl text-[13px] leading-6">
              {isStaff
                ? "The most recent bookings made by passengers."
                : "Your latest tickets, including any booking still waiting for payment."}
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isLoading && bookings.length > 0 ? (
              <Badge
                variant="ghost"
                className="h-8 bg-signal/10 px-3 text-[11px] font-semibold text-signal-strong"
              >
                {bookings.length}{" "}
                {bookings.length === 1 ? "booking" : "bookings"}
              </Badge>
            ) : null}
            <Button
              render={<Link href="/dashboard/bookings" />}
              nativeButton={false}
              variant="outline"
              size="sm"
              className="h-9 px-3.5 text-[12.5px] font-semibold"
            >
              View all bookings
              <ArrowRight
                aria-hidden="true"
                className="size-4"
                strokeWidth={2}
              />
            </Button>
          </div>
        </div>
      </CardHeader>

      {loadError ? (
        <CardContent className="px-5 py-8 sm:px-7">
          <Alert variant="destructive" className="max-w-md">
            <CircleAlert aria-hidden="true" strokeWidth={2} />
            <AlertDescription>{loadError}</AlertDescription>
          </Alert>
          <Button
            type="button"
            size="sm"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-3 font-semibold"
          >
            <RefreshCw
              aria-hidden="true"
              className="size-4"
              strokeWidth={1.8}
            />
            Try again
          </Button>
        </CardContent>
      ) : isLoading ? (
        <CardContent
          className="space-y-3 px-5 py-5 sm:px-7"
          aria-busy="true"
          aria-label="Loading bookings"
        >
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} className="h-16 rounded-md" />
          ))}
        </CardContent>
      ) : recentBookings.length === 0 ? (
        <CardContent className="px-5 py-12 text-center sm:px-7">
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
      ) : (
        <ul className="divide-y divide-border">
          {recentBookings.map((booking) => {
            const train = trains[booking.trainId]
            const totalMinor = bookingTotal(booking, train)
            const isPending = booking.status === "PENDING_PAYMENT"

            return (
              <li key={booking.id}>
                <Link
                  href={`/payment/${booking.id}`}
                  className="group flex flex-wrap items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none sm:px-7"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-primary text-signal">
                    <TrainFront
                      aria-hidden="true"
                      className="size-5"
                      strokeWidth={1.8}
                    />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {train ? train.name : "Train journey"}
                      </p>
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

                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                      <span>
                        {train
                          ? `${train.origin} → ${train.destination}`
                          : "Route unavailable"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {train
                          ? `${train.departureTime} → ${train.arrivalTime}`
                          : "Schedule unavailable"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {booking.quantity}{" "}
                        {booking.quantity === 1 ? "ticket" : "tickets"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Booked {formatBookingDate(booking.createdAt)}</span>
                    </p>

                    {booking.tickets.length > 0 ? (
                      <p className="mt-1 flex items-start gap-1.5 text-[12.5px] leading-5 text-track-strong">
                        <Users
                          aria-hidden="true"
                          className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                          strokeWidth={1.8}
                        />
                        <span className="line-clamp-1">
                          {booking.tickets
                            .map((ticket) => ticket.passengerName)
                            .join(", ")}
                        </span>
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="sm:text-right">
                      <p className="font-heading text-base font-extrabold tracking-[-0.02em] text-foreground">
                        {typeof totalMinor === "number"
                          ? formatFare(totalMinor)
                          : "—"}
                      </p>
                      <p className="text-[11px] font-medium text-muted-foreground">
                        {isPending ? "Complete payment" : "View details"}
                      </p>
                    </div>
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line text-muted-foreground transition-colors group-hover:border-signal/40 group-hover:text-signal-strong">
                      <ArrowRight
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={2}
                      />
                    </span>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

export { RecentBookingsCard }
