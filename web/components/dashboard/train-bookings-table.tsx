"use client"

import { useEffect, useState } from "react"
import { ArrowLeft, CircleAlert, RefreshCw } from "lucide-react"
import Link from "next/link"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  bookingStatusStyles,
  formatBookingStatus,
  formatDateTime,
  formatFare,
} from "@/lib/booking-display"
import { listTrainBookings, type BookingDetail } from "@/lib/bookings"
import { cn } from "@/lib/utils"

type TrainBookingsTableProps = {
  trainId: string
}

function TrainBookingsTable({ trainId }: TrainBookingsTableProps) {
  const [bookings, setBookings] = useState<BookingDetail[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    async function load() {
      setIsLoading(true)
      setLoadError("")

      try {
        const nextBookings = await listTrainBookings(trainId)
        if (!active) return
        setBookings(nextBookings)
      } catch (error) {
        if (!active) return
        setBookings([])
        setLoadError(
          error instanceof Error ? error.message : "Couldn't load bookings."
        )
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [trainId, reloadKey])

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <Button
            render={<Link href="/dashboard/trains" />}
            nativeButton={false}
            variant="ghost"
            size="sm"
            className="mb-4 -ml-2 h-8 px-2 text-[13px] font-semibold text-muted-foreground"
          >
            <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={2} />
            Back to trains
          </Button>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-signal-strong uppercase">
            Tickets
          </p>
          <h1 className="mt-3 font-heading text-[clamp(2rem,4.5vw,3rem)] leading-[1] font-extrabold tracking-[-0.05em] text-foreground">
            Train bookings
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">
            Bookings made for this train.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setReloadKey((key) => key + 1)}
          disabled={isLoading}
          className="font-semibold"
        >
          <RefreshCw
            aria-hidden="true"
            className={cn("size-4", isLoading && "animate-spin")}
            strokeWidth={1.8}
          />
          Refresh
        </Button>
      </div>

      <Card className="mt-8 gap-0 py-0">
        <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
          <div>
            <CardTitle className="font-heading text-lg font-extrabold tracking-[-0.03em]">
              Bookings
            </CardTitle>
            <CardDescription className="mt-1 text-[13px]">
              Train ID:{" "}
              <span className="font-mono text-foreground">{trainId}</span>
            </CardDescription>
          </div>
          <Badge
            variant="ghost"
            className="bg-signal/10 px-2 text-[11px] font-semibold text-signal-strong"
          >
            {isLoading ? "…" : bookings.length}
          </Badge>
        </CardHeader>

        {loadError ? (
          <div className="space-y-3 px-5 py-8 sm:px-6">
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
          </div>
        ) : isLoading ? (
          <div className="space-y-3 px-5 py-6 sm:px-6" aria-busy="true">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-12 rounded-md" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="px-5 py-10 text-center text-[13px] text-muted-foreground sm:px-6">
            No bookings for this train yet.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="px-5 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase sm:px-6">
                  Reference
                </TableHead>
                <TableHead className="px-4 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase">
                  Passengers
                </TableHead>
                <TableHead className="px-4 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase">
                  Tickets
                </TableHead>
                <TableHead className="px-4 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase">
                  Status
                </TableHead>
                <TableHead className="px-4 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase">
                  Total paid
                </TableHead>
                <TableHead className="px-5 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase sm:px-6">
                  Booked
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.map((booking) => (
                <TableRow key={booking.id}>
                  <TableCell className="px-5 py-4 sm:px-6">
                    <div className="font-mono text-xs font-semibold text-foreground">
                      {booking.bookingReference ?? "—"}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                      {booking.id}
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-4 text-[13px] text-foreground">
                    {booking.tickets.length > 0
                      ? booking.tickets.map((t) => t.passengerName).join(", ")
                      : "—"}
                  </TableCell>
                  <TableCell className="px-4 py-4 text-[13px] text-foreground">
                    {booking.quantity}
                  </TableCell>
                  <TableCell className="px-4 py-4">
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
                  <TableCell className="px-4 py-4 text-[13px] font-medium text-foreground">
                    {booking.totalPaid
                      ? formatFare(booking.totalPaid.amountMinor)
                      : "—"}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-[13px] text-muted-foreground sm:px-6">
                    {formatDateTime(booking.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  )
}

export { TrainBookingsTable }
