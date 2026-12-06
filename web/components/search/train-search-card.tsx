"use client"

import { useMemo, useState } from "react"
import { ArrowRight, Clock3, TrainFront } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { ManagedTrain, TrainTicketClass } from "@/lib/trains"

type TrainSearchCardProps = {
  train: ManagedTrain
  onSelectSeats: (selection: { train: ManagedTrain; ticketClass: TrainTicketClass }) => void
}

function formatFare(amountMinor: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amountMinor / 100)
}

function parseTimeToMinutes(value: string): number | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
  if (!match) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null
  return hours * 60 + minutes
}

function formatDuration(minutes: number): string {
  const hrs = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hrs <= 0) return `${mins}m`
  if (mins <= 0) return `${hrs}h`
  return `${hrs}h ${mins}m`
}

function getJourneyDurationLabel(departureTime: string, arrivalTime: string) {
  const dep = parseTimeToMinutes(departureTime)
  const arr = parseTimeToMinutes(arrivalTime)
  if (dep === null || arr === null) return null
  let diff = arr - dep
  if (diff <= 0) diff += 24 * 60 // overnight journeys
  return formatDuration(diff)
}

function getAvailableSeats(ticketClass: TrainTicketClass) {
  return typeof ticketClass.availableSeats === "number" && Number.isFinite(ticketClass.availableSeats)
    ? Math.max(0, Math.floor(ticketClass.availableSeats))
    : null
}

function isLowAvailability(seats: number | null) {
  return seats !== null && seats > 0 && seats <= 10
}

export function TrainSearchCard({ train, onSelectSeats }: TrainSearchCardProps) {
  const selectableClasses = useMemo(
    () => train.ticketClasses.filter((item) => (getAvailableSeats(item) ?? 1) > 0),
    [train.ticketClasses]
  )

  const [selectedClassId, setSelectedClassId] = useState<string | null>(() => {
    const first = selectableClasses[0] ?? train.ticketClasses[0]
    return first?.id ?? null
  })

  const selectedClass =
    train.ticketClasses.find((item) => item.id === selectedClassId) ??
    selectableClasses[0] ??
    train.ticketClasses[0] ??
    null

  const selectedSeats = selectedClass ? getAvailableSeats(selectedClass) : null
  const canSelectSeats = !!selectedClass && (selectedSeats === null || selectedSeats > 0)

  const durationLabel = getJourneyDurationLabel(train.departureTime, train.arrivalTime)
  const journeyTypeLabel = train.journeyType?.trim() || "—"

  const lowSeatClass = train.ticketClasses.find((item) => isLowAvailability(getAvailableSeats(item)))
  const lowSeatCount = lowSeatClass ? getAvailableSeats(lowSeatClass) : null

  return (
    <article className="overflow-hidden rounded-xl border border-line bg-white shadow-[0_6px_18px_rgba(20,43,59,0.06)]">
      <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-stretch lg:gap-6 lg:p-6">
        {/* Left: train + journey */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-md bg-signal/10 text-signal-strong">
                  <TrainFront aria-hidden="true" className="size-4" strokeWidth={1.8} />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-heading text-[1.05rem] font-extrabold tracking-[-0.02em] text-midnight">
                    {train.name || "Unnamed train"}
                  </h3>
                  <p className="text-xs font-medium text-track-strong">
                    Train no. {train.number || "—"}
                  </p>
                </div>
              </div>
            </div>

            <div className="text-right">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-track-strong">
                Off day
              </p>
              <p className="mt-1 text-sm font-semibold text-midnight">
                {train.offDay || "—"}
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-center">
            <div className="min-w-0">
              <p className="font-heading text-2xl font-extrabold tracking-[-0.03em] text-midnight">
                {train.departureTime || "—"}
              </p>
              <p className="mt-1 truncate text-sm text-track-strong">
                {train.origin || "—"}
              </p>
            </div>

            <div className="min-w-[180px] px-1">
              <div className="flex items-center gap-3">
                <span className="size-2.5 shrink-0 rounded-full border-2 border-emerald-700 bg-white" />
                <div className="relative h-px flex-1 bg-emerald-700/35">
                  <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-dashed border-emerald-700/35" />
                </div>
                <span className="size-2.5 shrink-0 rounded-full bg-emerald-700" />
              </div>
              <div className="mt-2 flex items-center justify-center gap-2 text-xs font-medium text-track-strong">
                {durationLabel ? (
                  <span className="inline-flex items-center gap-1">
                    <Clock3 aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
                    {durationLabel}
                  </span>
                ) : null}
                {durationLabel ? <span aria-hidden="true" className="text-line">•</span> : null}
                <span className="text-emerald-800">{journeyTypeLabel}</span>
              </div>
            </div>

            <div className="min-w-0 md:text-right">
              <p className="font-heading text-2xl font-extrabold tracking-[-0.03em] text-midnight">
                {train.arrivalTime || "—"}
              </p>
              <p className="mt-1 truncate text-sm text-track-strong">
                {train.destination || "—"}
              </p>
            </div>
          </div>

          {lowSeatClass && lowSeatCount !== null ? (
            <div className="mt-5">
              <Badge
                variant="outline"
                className="border-amber-200 bg-amber-50 px-3 py-1 text-[12px] font-medium text-amber-900"
              >
                Only {lowSeatCount} {lowSeatClass.name} {lowSeatCount === 1 ? "seat" : "seats"} left on this train
              </Badge>
            </div>
          ) : null}

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-track-strong">
                Ticket classes
              </p>
              <p className="text-xs text-muted-foreground">Select a class to continue</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {train.ticketClasses.map((ticketClass) => {
                const seats = getAvailableSeats(ticketClass)
                const soldOut = seats !== null && seats <= 0
                const isSelected = selectedClass?.id === ticketClass.id
                const low = isLowAvailability(seats)

                return (
                  <button
                    key={ticketClass.id}
                    type="button"
                    disabled={soldOut}
                    onClick={() => setSelectedClassId(ticketClass.id)}
                    className={cn(
                      "rounded-lg border px-3 py-3 text-left transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/40 focus-visible:ring-offset-2",
                      soldOut
                        ? "cursor-not-allowed border-line bg-muted/40 text-muted-foreground opacity-70"
                        : isSelected
                          ? "border-emerald-700 bg-emerald-50/60 ring-1 ring-emerald-700/20"
                          : "border-line bg-[#fbfaf7] hover:border-emerald-700/40 hover:bg-white"
                    )}
                    aria-pressed={isSelected}
                    aria-label={`Select ${ticketClass.name} class`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className={cn("text-sm font-semibold", soldOut ? "text-muted-foreground" : "text-midnight")}>
                        {ticketClass.name}
                      </p>
                      {isSelected && !soldOut ? (
                        <span className="mt-0.5 size-2 rounded-full bg-emerald-700" aria-hidden="true" />
                      ) : null}
                    </div>

                    <p className={cn("mt-2 text-[15px] font-bold", soldOut ? "text-muted-foreground" : "text-midnight")}>
                      {formatFare(ticketClass.fareAmountMinor)}
                    </p>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <p className={cn("text-xs", low ? "font-medium text-amber-800" : "text-track-strong")}>
                        {seats === null
                          ? "Seats info unavailable"
                          : soldOut
                            ? "Sold out"
                            : `${seats} ${seats === 1 ? "seat" : "seats"} left`}
                      </p>
                      {low ? <span className="size-1.5 rounded-full bg-amber-500" aria-hidden="true" /> : null}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Right: CTA */}
        <div className="flex shrink-0 flex-col justify-end border-t border-line pt-4 lg:w-[220px] lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <div className="mb-4 hidden lg:block">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-track-strong">
              Selected class
            </p>
            <p className="mt-2 text-sm font-semibold text-midnight">
              {selectedClass?.name ?? "—"}
            </p>
            <p className="mt-1 text-sm text-track-strong">
              {selectedClass ? formatFare(selectedClass.fareAmountMinor) : "—"}
            </p>
          </div>

          <Button
            type="button"
            onClick={() => {
              if (selectedClass) onSelectSeats({ train, ticketClass: selectedClass })
            }}
            disabled={!canSelectSeats}
            className="h-11 w-full justify-between bg-emerald-800 px-4 text-sm font-semibold text-white hover:bg-emerald-900 disabled:bg-muted disabled:text-muted-foreground"
          >
            Select Seats
            <ArrowRight aria-hidden="true" className="size-4" strokeWidth={2} />
          </Button>

          {!canSelectSeats ? (
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Select an available ticket class to continue.
            </p>
          ) : null}
        </div>
      </div>
    </article>
  )
}
