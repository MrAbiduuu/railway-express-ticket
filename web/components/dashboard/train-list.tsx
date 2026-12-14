"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  CircleAlert,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Ticket,
  TrainFront,
  Trash2,
} from "lucide-react"
import { cn } from "cn"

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
import { authClient } from "@/lib/auth-client"
import { displayRole } from "@/lib/roles"
import { listTrains, type ManagedTrain } from "@/lib/trains"

function formatFare(amountMinor: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amountMinor / 100)
}

function getAvailableSeats(train: ManagedTrain) {
  const capacity = Number.isFinite(train.capacity) ? train.capacity : 0
  const confirmed = Number.isFinite(train.confirmedCount)
    ? train.confirmedCount
    : 0

  return Math.max(0, capacity - confirmed)
}

function getSeatBadgeClassName(available: number, capacity: number) {
  if (available <= 0) {
    return "border-destructive/25 bg-destructive/10 text-destructive"
  }

  if (available <= Math.max(1, Math.round(capacity * 0.1))) {
    return "border-amber-200 bg-amber-50 text-amber-900"
  }

  return "border-signal/25 bg-signal/10 text-signal-strong"
}

function TrainRowActions({ train }: { train: ManagedTrain }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        render={<Link href={`/dashboard/trains/${train.id}/tickets`} />}
        nativeButton={false}
        variant="ghost"
        size="icon-sm"
        title={`View tickets for ${train.name}`}
      >
        <Ticket aria-hidden="true" className="size-4" strokeWidth={1.8} />
        <span className="sr-only">View tickets for {train.name}</span>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled
        title="View details — coming soon"
      >
        <Eye aria-hidden="true" className="size-4" strokeWidth={1.8} />
        <span className="sr-only">View {train.name}</span>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled
        title="Update train — coming soon"
      >
        <Pencil aria-hidden="true" className="size-4" strokeWidth={1.8} />
        <span className="sr-only">Update {train.name}</span>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled
        title="Delete train — coming soon"
        className="text-destructive/70 disabled:opacity-40"
      >
        <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.8} />
        <span className="sr-only">Delete {train.name}</span>
      </Button>
    </div>
  )
}

function TrainList() {
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const user = session?.user
  const role = displayRole(user?.role)

  const [trains, setTrains] = useState<ManagedTrain[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    async function loadTrains() {
      setIsLoading(true)
      setLoadError("")

      try {
        const nextTrains = await listTrains()
        if (!active) return
        setTrains(nextTrains)
      } catch (error) {
        if (!active) return
        setLoadError(
          error instanceof Error
            ? error.message
            : "Couldn't load trains. Please try again."
        )
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadTrains()

    return () => {
      active = false
    }
  }, [reloadKey])

  const visibleTrains = useMemo(() => {
    if (!user) {
      return []
    }

    if (role === "ADMIN") {
      return trains
    }

    return trains.filter((train) => train.createdBy === user.id)
  }, [trains, user, role])

  const showLoading = isLoading || isSessionPending
  const listTitle = role === "ADMIN" ? "All trains" : "Your trains"
  const listDescription =
    role === "ADMIN"
      ? "Every train in the catalog. Only administrators can edit trains."
      : "Trains you created. You can view the schedule and fare for each one."

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-signal-strong uppercase">
            Operator tools
          </p>
          <h1 className="mt-3 font-heading text-[clamp(2rem,4.5vw,3rem)] leading-[1] font-extrabold tracking-[-0.05em] text-foreground">
            Trains
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">
            Review the train catalog, then add a new train with its schedule and
            fare. Capacity stays fixed at 100.
          </p>
        </div>

        <Button
          render={<Link href="/dashboard/trains/new" />}
          nativeButton={false}
          className="h-10 px-4 text-[13px] font-semibold"
        >
          <Plus aria-hidden="true" className="size-4" strokeWidth={2} />
          New train
        </Button>
      </div>

      <Card className="mt-8 gap-0 py-0">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="font-heading text-lg font-extrabold tracking-[-0.03em]">
                {listTitle}
              </CardTitle>
              <Badge
                variant="ghost"
                className="bg-signal/10 px-2 text-[11px] font-semibold text-signal-strong"
              >
                {showLoading ? "…" : visibleTrains.length}
              </Badge>
            </div>
            <CardDescription className="mt-1 text-[13px]">
              {listDescription}
            </CardDescription>
          </div>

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
        </CardHeader>

        {loadError ? (
          <div className="space-y-3 px-5 py-10 sm:px-6">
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
        ) : showLoading ? (
          <div className="space-y-3 px-5 py-6 sm:px-6" aria-busy="true">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-14 rounded-md" />
            ))}
          </div>
        ) : visibleTrains.length === 0 ? (
          <div className="px-5 py-12 text-center sm:px-6">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <TrainFront
                aria-hidden="true"
                className="size-5"
                strokeWidth={1.8}
              />
            </div>
            <p className="mt-4 text-sm font-medium text-foreground">
              No trains yet
            </p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {role === "ADMIN"
                ? "Create the first train to start building the catalog."
                : "Create your first train to see it listed here."}
            </p>
            <Button
              render={<Link href="/dashboard/trains/new" />}
              nativeButton={false}
              className="mt-5 h-10 px-4 text-[13px] font-semibold"
            >
              <Plus aria-hidden="true" className="size-4" strokeWidth={2} />
              New train
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="px-5 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase sm:px-6">
                  Train
                </TableHead>
                <TableHead className="px-4 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase">
                  Route
                </TableHead>
                <TableHead className="px-4 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase">
                  Schedule
                </TableHead>
                <TableHead className="px-4 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase">
                  Fare
                </TableHead>
                <TableHead className="px-4 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase">
                  Seats available
                </TableHead>
                <TableHead className="px-4 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase">
                  Created by
                </TableHead>
                <TableHead className="px-5 py-3 text-right text-[11px] font-semibold tracking-[0.14em] uppercase sm:px-6">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleTrains.map((train) => (
                <TableRow key={train.id}>
                  <TableCell className="px-5 py-4 sm:px-6">
                    <div className="font-semibold text-foreground">
                      {train.name}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      #{train.number}
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-4">
                    <span className="inline-flex items-center gap-1.5 text-[13px] text-track-strong">
                      {train.origin}
                      <ArrowRight
                        aria-hidden="true"
                        className="size-3.5 text-signal-strong"
                        strokeWidth={2}
                      />
                      {train.destination}
                    </span>
                  </TableCell>
                  <TableCell className="px-4 py-4">
                    <div className="text-[13px] font-medium text-foreground">
                      {train.departureTime} → {train.arrivalTime}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Bangladesh time
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-4 text-[13px] font-medium text-foreground">
                    {formatFare(train.fare.amountMinor)}
                  </TableCell>
                  <TableCell className="px-4 py-4">
                    <Badge
                      variant="outline"
                      className={cn(
                        "h-auto rounded-md px-2 py-0.5 text-[11px] font-semibold",
                        getSeatBadgeClassName(
                          getAvailableSeats(train),
                          train.capacity
                        )
                      )}
                    >
                      {getAvailableSeats(train)} left
                    </Badge>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {train.confirmedCount} booked of {train.capacity}
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-4">
                    <div className="text-[13px] text-foreground">
                      {train.createdByName ?? "—"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {train.createdByEmail ?? ""}
                    </div>
                  </TableCell>
                  <TableCell className="px-5 py-4 sm:px-6">
                    <TrainRowActions train={train} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <p className="mt-4 text-xs leading-6 text-muted-foreground">
        Seats available are read live from the database (
        <span className="font-medium text-foreground">
          capacity − confirmed bookings
        </span>
        ) and decrease when a payment is confirmed. View, update, and delete
        actions are placeholders and will be connected later.
      </p>
    </div>
  )
}

export { TrainList }
