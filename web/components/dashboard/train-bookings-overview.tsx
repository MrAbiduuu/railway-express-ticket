"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  RefreshCw,
  Ticket,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import type { UserRole } from "@/lib/roles"
import { listTrains, type ManagedTrain } from "@/lib/trains"
import { cn } from "@/lib/utils"

type TrainBookingsOverviewProps = {
  role: UserRole
  userId: string
}

function TrainBookingsOverview({ role, userId }: TrainBookingsOverviewProps) {
  const isStaff = role === "OPERATOR" || role === "ADMIN"

  const [trains, setTrains] = useState<ManagedTrain[]>([])
  const [trainsLoading, setTrainsLoading] = useState(true)
  const [trainsError, setTrainsError] = useState("")

  const [selectedTrainId, setSelectedTrainId] = useState<string>("")

  const [bookings, setBookings] = useState<BookingDetail[]>([])
  const [bookingsLoading, setBookingsLoading] = useState(false)
  const [bookingsError, setBookingsError] = useState("")
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!isStaff) return

    let active = true
    setTrainsLoading(true)
    setTrainsError("")

    async function loadTrains() {
      try {
        const all = await listTrains()
        if (!active) return
        const visible =
          role === "ADMIN"
            ? all
            : all.filter((t) => t.createdBy === userId)
        setTrains(visible)
        if (visible.length > 0 && !selectedTrainId) {
          setSelectedTrainId(visible[0].id)
        }
      } catch (error) {
        if (!active) return
        setTrains([])
        setTrainsError(
          error instanceof Error ? error.message : "Couldn't load trains."
        )
      } finally {
        if (active) setTrainsLoading(false)
      }
    }

    void loadTrains()

    return () => {
      active = false
    }
  }, [isStaff, role, userId])

  useEffect(() => {
    if (!isStaff || !selectedTrainId) {
      setBookings([])
      return
    }

    let active = true
    setBookingsLoading(true)
    setBookingsError("")

    async function loadBookings() {
      try {
        const rows = await listTrainBookings(selectedTrainId)
        if (!active) return
        setBookings(rows)
      } catch (error) {
        if (!active) return
        setBookings([])
        setBookingsError(
          error instanceof Error
            ? error.message
            : "Couldn't load bookings for this train."
        )
      } finally {
        if (active) setBookingsLoading(false)
      }
    }

    void loadBookings()

    return () => {
      active = false
    }
  }, [isStaff, selectedTrainId, reloadKey])

  const selectedTrain = useMemo(
    () => trains.find((t) => t.id === selectedTrainId) ?? null,
    [trains, selectedTrainId]
  )

  if (!isStaff) {
    return null
  }

  return (
    <Card className="mt-5 gap-0 overflow-hidden py-0">
      <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-signal-strong uppercase">
              Train bookings
            </p>
            <CardTitle className="mt-2 font-heading text-2xl font-extrabold tracking-[-0.04em]">
              Bookings by train
            </CardTitle>
            <CardDescription className="mt-1 max-w-xl text-[13px] leading-6">
              Select a train to view its bookings (from the API).
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              render={<Link href="/dashboard/trains" />}
              nativeButton={false}
              variant="outline"
              size="sm"
              className="h-9 px-3.5 text-[12.5px] font-semibold"
            >
              View trains
              <ArrowRight
                aria-hidden="true"
                className="size-4"
                strokeWidth={2}
              />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-5 py-5 sm:px-7">
        {trainsError ? (
          <Alert variant="destructive" className="max-w-md">
            <CircleAlert aria-hidden="true" strokeWidth={2} />
            <AlertDescription>{trainsError}</AlertDescription>
          </Alert>
        ) : trainsLoading ? (
          <div className="space-y-3" aria-busy="true">
            <Skeleton className="h-10 w-full max-w-xs rounded-md" />
            <Skeleton className="h-12 rounded-md" />
            <Skeleton className="h-12 rounded-md" />
          </div>
        ) : trains.length === 0 ? (
          <div className="py-8 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Ticket aria-hidden="true" className="size-5" strokeWidth={1.8} />
            </div>
            <p className="mt-4 text-sm font-medium text-foreground">
              No trains available
            </p>
            <p className="mx-auto mt-1 max-w-md text-[13px] leading-6 text-muted-foreground">
              Create a train first, then bookings for it will appear here.
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[240px] flex-1">
                <label className="mb-1.5 block text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Train
                </label>
                <Select
                  value={selectedTrainId}
                  onValueChange={(v) => {
                    if (typeof v === "string") setSelectedTrainId(v)
                  }}
                >
                  <SelectTrigger className="h-10 w-full">
                    <SelectValue placeholder="Select a train" />
                  </SelectTrigger>
                  <SelectContent>
                    {trains.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name} #{t.number} ({t.origin} → {t.destination})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReloadKey((k) => k + 1)}
                disabled={bookingsLoading || !selectedTrainId}
                className="h-10 font-semibold"
              >
                <RefreshCw
                  aria-hidden="true"
                  className={cn("size-4", bookingsLoading && "animate-spin")}
                  strokeWidth={1.8}
                />
                Refresh
              </Button>
            </div>

            {selectedTrain ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Showing bookings for{" "}
                <span className="font-medium text-foreground">
                  {selectedTrain.name} #{selectedTrain.number}
                </span>
                .
              </p>
            ) : null}

            {bookingsError ? (
              <div className="mt-4 space-y-3">
                <Alert variant="destructive" className="max-w-md">
                  <CircleAlert aria-hidden="true" strokeWidth={2} />
                  <AlertDescription>{bookingsError}</AlertDescription>
                </Alert>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setReloadKey((k) => k + 1)}
                  className="font-semibold"
                >
                  Try again
                </Button>
              </div>
            ) : bookingsLoading ? (
              <div className="mt-4 space-y-3" aria-busy="true">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-12 rounded-md" />
                ))}
              </div>
            ) : bookings.length === 0 ? (
              <div className="mt-4 rounded-md border border-dashed border-line px-4 py-8 text-center text-[13px] text-muted-foreground">
                No bookings for this train yet.
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-md border border-border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead className="px-4 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase">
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
                      <TableHead className="px-4 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase">
                        Booked
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bookings.map((booking) => (
                      <TableRow key={booking.id}>
                        <TableCell className="px-4 py-4">
                          <div className="font-mono text-xs font-semibold text-foreground">
                            {booking.bookingReference ?? "—"}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                            {booking.id}
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-4 text-[13px] text-foreground">
                          {booking.tickets.length > 0
                            ? booking.tickets
                                .map((t) => t.passengerName)
                                .join(", ")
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
                        <TableCell className="px-4 py-4 text-[13px] text-muted-foreground">
                          {formatDateTime(booking.createdAt)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

export { TrainBookingsOverview }
