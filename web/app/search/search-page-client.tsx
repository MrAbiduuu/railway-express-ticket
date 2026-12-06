"use client"

import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { TrainFront } from "lucide-react"

import { JourneySearch } from "@/components/hero/journey-search"
import { TrainSearchCard } from "@/components/search/train-search-card"
import { authClient } from "@/lib/auth-client"
import { listTrains, type ManagedTrain, type TrainTicketClass } from "@/lib/trains"

type SearchValues = {
  from: string
  to: string
  date: string
  passengers: number
}

type SearchPageClientProps = {
  initialFrom?: string
  initialTo?: string
  initialDate?: string
  initialPassengers?: number
}

export function SearchPageClient({
  initialFrom,
  initialTo,
  initialDate,
  initialPassengers,
}: SearchPageClientProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { data: session, isPending: isSessionPending } = authClient.useSession()
  const [trains, setTrains] = useState<ManagedTrain[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [hasSearched, setHasSearched] = useState(false)
  const [searchValues, setSearchValues] = useState<SearchValues>({
    from: initialFrom ?? "",
    to: initialTo ?? "",
    date: initialDate ?? "",
    passengers: initialPassengers ?? 1,
  })

  async function loadTrains(values: SearchValues) {
    setIsLoading(true)
    setError("")
    setHasSearched(true)
    setSearchValues(values)

    const params = new URLSearchParams()
    if (values.from.trim()) params.set("from", values.from.trim())
    if (values.to.trim()) params.set("to", values.to.trim())
    if (values.date.trim()) params.set("date", values.date.trim())
    if (values.passengers > 0) params.set("passengers", String(values.passengers))
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })

    try {
      const nextTrains = await listTrains({
        from: values.from,
        to: values.to,
        date: values.date,
        passengers: values.passengers,
      })
      setTrains(nextTrains)
    } catch (err) {
      setTrains([])
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't load trains. Please try again."
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (initialFrom || initialTo || initialDate || initialPassengers) {
      void loadTrains({
        from: initialFrom ?? "",
        to: initialTo ?? "",
        date: initialDate ?? "",
        passengers: initialPassengers ?? 1,
      })
    }
    // Load once on mount when arriving from home page with search params.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleSelectSeats(selection: { train: ManagedTrain; ticketClass: TrainTicketClass }) {
    const { train, ticketClass } = selection
    const params = new URLSearchParams()
    if (searchValues.from.trim()) params.set("from", searchValues.from.trim())
    if (searchValues.to.trim()) params.set("to", searchValues.to.trim())
    if (searchValues.date.trim()) params.set("date", searchValues.date.trim())
    if (searchValues.passengers > 0) {
      params.set("passengers", String(searchValues.passengers))
    }
    params.set("trainId", train.id)
    params.set("ticketClassId", ticketClass.id)
    params.set("ticketClassName", ticketClass.name)
    params.set("fareAmountMinor", String(ticketClass.fareAmountMinor))

    const searchQuery = new URLSearchParams()
    if (searchValues.from.trim()) searchQuery.set("from", searchValues.from.trim())
    if (searchValues.to.trim()) searchQuery.set("to", searchValues.to.trim())
    if (searchValues.date.trim()) searchQuery.set("date", searchValues.date.trim())
    if (searchValues.passengers > 0) {
      searchQuery.set("passengers", String(searchValues.passengers))
    }
    const returnTo = `${pathname}${searchQuery.toString() ? `?${searchQuery.toString()}` : ""}`
    params.set("returnTo", returnTo)

    const bookingPath = `/book?${params.toString()}`

    if (isSessionPending) {
      return
    }

    if (!session?.user) {
      const signInParams = new URLSearchParams()
      signInParams.set("next", bookingPath)
      router.push(`/sign-in?${signInParams.toString()}`)
      return
    }

    router.push(bookingPath)
  }

  return (
    <>
      <JourneySearch
        className="mt-0"
        initialFrom={initialFrom}
        initialTo={initialTo}
        initialDate={initialDate}
        initialPassengers={initialPassengers}
        onSearch={(values) => {
          void loadTrains(values)
        }}
      />

      <div className="mx-auto max-w-[1280px] px-5 pt-6 sm:px-8 lg:px-10">
        {isLoading ? (
          <div className="rounded-[6px] border border-line bg-surface px-5 py-6">
            <p className="text-sm font-medium text-track-strong">Loading trains…</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Fetching available trains for your search.
            </p>
          </div>
        ) : error ? (
          <div className="rounded-[6px] border border-red-200 bg-red-50/60 px-5 py-4" role="alert">
            <p className="text-sm font-semibold text-alert">Couldn&apos;t load trains</p>
            <p className="mt-1 text-sm text-red-900/80">{error}</p>
          </div>
        ) : hasSearched ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm font-medium text-midnight">
                {trains.length} {trains.length === 1 ? "train" : "trains"} found
              </p>
              {searchValues.date ? (
                <p className="text-xs text-muted-foreground">
                  Search date: {searchValues.date}
                </p>
              ) : null}
            </div>

            {trains.length > 0 ? (
              <div className="space-y-4">
                {trains.map((train) => (
                  <TrainSearchCard
                    key={train.id}
                    train={train}
                    onSelectSeats={handleSelectSeats}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-[6px] border border-line bg-surface px-6 py-10 text-center">
                <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <TrainFront
                    aria-hidden="true"
                    className="size-5"
                    strokeWidth={1.8}
                  />
                </div>
                <p className="mt-4 text-sm font-medium text-foreground">
                  No trains found
                </p>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  Try different stations, date, or passenger count.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-[6px] border border-line bg-surface px-5 py-6">
            <p className="text-sm font-medium text-track-strong">
              Search to see available trains.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Enter your route and date, then select a train and ticket class.
            </p>
          </div>
        )}
      </div>
    </>
  )
}


