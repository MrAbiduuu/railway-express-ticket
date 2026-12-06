"use client"

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react"
import {
  ArrowRight,
  ArrowRightLeft,
  CalendarDays,
  CircleAlert,
  Minus,
  Plus,
} from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { cn } from "cn"

import { PopularRoutes } from "@/components/hero/popular-routes"
import {
  popularRoutes,
  stations,
  type PopularRoute,
} from "@/lib/stations"

const ease = [0.16, 1, 0.3, 1] as const

const fieldLabel = "text-xs font-medium text-track-strong"
const fieldFocus =
  "transition-colors hover:bg-platform/60 focus-within:bg-platform focus-within:ring-1 focus-within:ring-inset focus-within:ring-signal/60"

function normalizeStation(value: string) {
  return value.trim().toLowerCase()
}

type SwapStationsButtonProps = {
  className?: string
  turns: number
  onClick: () => void
}

function SwapStationsButton({
  className,
  turns,
  onClick,
}: SwapStationsButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex size-10 items-center justify-center rounded-full border border-line bg-surface text-midnight shadow-[0_2px_8px_rgba(20,43,59,0.08)] transition-colors hover:border-signal hover:bg-platform hover:text-signal-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
        className
      )}
    >
      <motion.span
        className="inline-flex"
        initial={false}
        animate={{ rotate: turns * 180 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
      >
        <ArrowRightLeft
          aria-hidden="true"
          className="size-4"
          strokeWidth={1.8}
        />
      </motion.span>
      <span className="sr-only">Swap from and to stations</span>
    </button>
  )
}

type JourneySearchValues = {
  from: string
  to: string
  date: string
  passengers: number
}

type JourneySearchProps = {
  className?: string
  initialFrom?: string
  initialTo?: string
  initialDate?: string
  initialPassengers?: number
  onSearch?: (values: JourneySearchValues) => void
}

function JourneySearch({
  className,
  initialFrom,
  initialTo,
  initialDate,
  initialPassengers,
  onSearch,
}: JourneySearchProps) {
  const [from, setFrom] = useState(initialFrom?.trim() || "Dhaka")
  const [to, setTo] = useState(initialTo?.trim() || "Chattogram")
  const [date, setDate] = useState(initialDate ?? "")
  const [passengers, setPassengers] = useState(() => {
    const value = initialPassengers ?? 1
    return Number.isFinite(value) && value >= 1 ? Math.floor(value) : 1
  })
  const [swapTurns, setSwapTurns] = useState(0)
  const [error, setError] = useState("")
  const [status, setStatus] = useState("")

  const reduceMotion = useReducedMotion()

  const dateInputRef = useRef<HTMLInputElement>(null)
  const fromInputRef = useRef<HTMLInputElement>(null)

  const fieldId = useId()
  const stationListId = `${fieldId}-stations`
  const fromId = `${fieldId}-from`
  const toId = `${fieldId}-to`
  const dateId = `${fieldId}-date`
  const passengerLabelId = `${fieldId}-passengers`
  const errorId = `${fieldId}-error`

  useEffect(() => {
    const today = new Date()
    const localToday = new Date(
      today.getTime() - today.getTimezoneOffset() * 60_000
    )
      .toISOString()
      .slice(0, 10)

    if (dateInputRef.current) {
      dateInputRef.current.min = localToday
    }
  }, [])

  const activeRoute =
    popularRoutes.find(
      (route) =>
        normalizeStation(route.from) === normalizeStation(from) &&
        normalizeStation(route.to) === normalizeStation(to)
    ) ?? null

  function clearError() {
    if (error) {
      setError("")
    }
  }

  function swapStations() {
    setFrom(to)
    setTo(from)
    setSwapTurns((turns) => turns + 1)
    clearError()
    setStatus("Origin and destination swapped.")
  }

  function selectRoute(route: PopularRoute) {
    setFrom(route.from)
    setTo(route.to)
    clearError()
    setStatus(
      `${route.from} to ${route.to} selected. Choose a journey date to continue.`
    )
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (normalizeStation(from) === normalizeStation(to)) {
      event.preventDefault()
      setError("Choose two different stations to continue.")
      fromInputRef.current?.focus()
      return
    }

    if (onSearch) {
      event.preventDefault()
      onSearch({ from, to, date, passengers })
    }
  }

  return (
    <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
      <motion.div
        id="search"
        initial={{ opacity: 0, y: 44 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          reduceMotion ? { duration: 0 } : { duration: 0.85, delay: 0.5, ease }
        }
        className={cn(
          "relative z-10 scroll-mt-28",
          className ?? "-mt-24 sm:-mt-28 lg:-mt-32"
        )}
      >
        <div className="overflow-hidden rounded-[6px] border border-line border-t-[3px] border-t-signal bg-surface shadow-[0_30px_80px_-34px_rgba(20,43,59,0.62)]">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line px-5 py-3 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="flex size-5 items-center justify-center rounded-full bg-signal/10">
                <span className="size-2 rounded-full bg-signal" />
              </span>
              <h2 className="font-heading text-sm font-bold tracking-[-0.01em] text-midnight">
                Find your train
              </h2>
            </div>
            <p className="hidden items-center gap-2 text-xs font-medium text-track-strong sm:flex">
              <span aria-hidden="true" className="h-px w-5 bg-line" />
              One-way journey
            </p>
          </div>

          <form
            action="/search"
            method="get"
            onSubmit={handleSubmit}
            className="grid lg:grid-cols-[minmax(0,1fr)_336px_160px]"
          >
            <div className="relative grid grid-cols-1 border-b border-line lg:grid-cols-[minmax(0,1fr)_52px_minmax(0,1fr)] lg:border-b-0 lg:border-r">
              <label
                htmlFor={fromId}
                className={cn(
                  "group/from flex cursor-text flex-col justify-center border-b border-line px-5 py-4 pr-16 lg:border-b-0 lg:py-5 lg:pr-4 lg:pl-6",
                  fieldFocus
                )}
              >
                <span className={fieldLabel}>From station</span>
                <span className="mt-1.5 flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="size-2.5 shrink-0 rounded-full border-[1.5px] border-signal bg-surface"
                  />
                  <input
                    ref={fromInputRef}
                    id={fromId}
                    name="from"
                    value={from}
                    onChange={(event) => {
                      setFrom(event.target.value)
                      clearError()
                    }}
                    list={stationListId}
                    placeholder="Choose a station"
                    autoComplete="off"
                    spellCheck={false}
                    required
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    className="w-full min-w-0 truncate bg-transparent font-heading text-[18px] font-bold leading-6 tracking-[-0.01em] text-midnight outline-none placeholder:font-sans placeholder:text-[15px] placeholder:font-normal placeholder:text-track-strong"
                  />
                </span>
              </label>

              <div className="hidden items-center justify-center lg:flex">
                <SwapStationsButton
                  onClick={swapStations}
                  turns={swapTurns}
                />
              </div>

              <label
                htmlFor={toId}
                className={cn(
                  "flex cursor-text flex-col justify-center px-5 py-4 pr-16 lg:py-5 lg:pr-6 lg:pl-4",
                  fieldFocus
                )}
              >
                <span className={fieldLabel}>To station</span>
                <span className="mt-1.5 flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="size-2.5 shrink-0 rounded-full bg-signal"
                  />
                  <input
                    id={toId}
                    name="to"
                    value={to}
                    onChange={(event) => {
                      setTo(event.target.value)
                      clearError()
                    }}
                    list={stationListId}
                    placeholder="Choose a station"
                    autoComplete="off"
                    spellCheck={false}
                    required
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    className="w-full min-w-0 truncate bg-transparent font-heading text-[18px] font-bold leading-6 tracking-[-0.01em] text-midnight outline-none placeholder:font-sans placeholder:text-[15px] placeholder:font-normal placeholder:text-track-strong"
                  />
                </span>
              </label>

              <SwapStationsButton
                onClick={swapStations}
                turns={swapTurns}
                className="absolute right-4 top-1/2 -translate-y-1/2 lg:hidden"
              />
            </div>

            <div className="grid grid-cols-2 border-b border-line lg:border-b-0 lg:border-r">
              <label
                htmlFor={dateId}
                className={cn(
                  "group/date flex cursor-text flex-col justify-center border-r border-line px-4 py-4 sm:px-5 lg:py-5",
                  fieldFocus
                )}
              >
                <span className={fieldLabel}>Journey date</span>
                <span className="relative mt-1.5 flex items-center gap-2">
                  <CalendarDays
                    aria-hidden="true"
                    className="size-4 shrink-0 text-track"
                    strokeWidth={1.8}
                  />
                  <input
                    ref={dateInputRef}
                    id={dateId}
                    name="date"
                    type="date"
                    value={date}
                    onChange={(event) => {
                      setDate(event.target.value)
                      clearError()
                    }}
                    required
                    className={cn(
                      "w-full min-w-0 bg-transparent font-sans text-sm font-medium text-midnight outline-none [color-scheme:light]",
                      !date && "text-transparent focus:text-midnight"
                    )}
                  />
                  {!date ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-6 top-1/2 -translate-y-1/2 text-sm font-medium text-track-strong transition-opacity group-focus-within/date:opacity-0"
                    >
                      Select date
                    </span>
                  ) : null}
                </span>
              </label>

              <div
                role="group"
                aria-labelledby={passengerLabelId}
                className="flex flex-col justify-center px-4 py-4 sm:px-5 lg:py-5"
              >
                <span id={passengerLabelId} className={fieldLabel}>
                  Passengers
                </span>
                <div className="mt-1.5 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setPassengers((count) => Math.max(1, count - 1))
                    }
                    disabled={passengers <= 1}
                    aria-label="Remove one passenger"
                    className="inline-flex size-8 items-center justify-center rounded-[3px] border border-line text-midnight transition-colors hover:border-signal hover:text-signal-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-35"
                  >
                    <Minus
                      aria-hidden="true"
                      className="size-3.5"
                      strokeWidth={2}
                    />
                  </button>

                  <span
                    aria-live="polite"
                    aria-atomic="true"
                    className="relative flex h-6 w-6 items-center justify-center overflow-hidden font-heading text-lg font-bold text-midnight"
                  >
                    <AnimatePresence initial={false}>
                      <motion.span
                        key={passengers}
                        initial={{ y: 16, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: -16, opacity: 0 }}
                        transition={{ duration: 0.18, ease: "easeOut" }}
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        {passengers}
                      </motion.span>
                    </AnimatePresence>
                  </span>

                  <button
                    type="button"
                    onClick={() => setPassengers((count) => count + 1)}
                    aria-label="Add one passenger"
                    className="inline-flex size-8 items-center justify-center rounded-[3px] border border-line text-midnight transition-colors hover:border-signal hover:text-signal-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-inset"
                  >
                    <Plus
                      aria-hidden="true"
                      className="size-3.5"
                      strokeWidth={2}
                    />
                  </button>
                </div>
                <input type="hidden" name="passengers" value={passengers} />
              </div>
            </div>

            <button
              type="submit"
              className="group inline-flex min-h-14 items-center justify-center gap-2.5 bg-signal px-6 text-[15px] font-bold text-midnight transition-colors hover:bg-[#27b878] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-midnight lg:min-h-full"
            >
              Find trains
              <ArrowRight
                aria-hidden="true"
                className="size-4 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
                strokeWidth={2.2}
              />
            </button>
          </form>

          {error ? (
            <div
              id={errorId}
              role="alert"
              className="flex items-start gap-2 border-t border-line bg-[#fdf4f3] px-5 py-3 text-sm font-medium text-alert sm:px-6"
            >
              <CircleAlert
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={2}
              />
              <span>{error}</span>
            </div>
          ) : null}
        </div>

        <datalist id={stationListId}>
          {stations.map((station) => (
            <option key={station} value={station} />
          ))}
        </datalist>

        <p aria-live="polite" className="sr-only">
          {status}
        </p>
      </motion.div>

      <PopularRoutes
        routes={popularRoutes}
        activeRoute={activeRoute}
        onSelect={selectRoute}
      />
    </div>
  )
}

export { JourneySearch }
