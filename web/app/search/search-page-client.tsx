"use client"

import { useEffect, useState } from "react"

import { JourneySearch } from "@/components/hero/journey-search"
import { listTrains, type ManagedTrain } from "@/lib/trains"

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
  const [trains, setTrains] = useState<ManagedTrain[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [hasSearched, setHasSearched] = useState(false)

  async function loadTrains(values: SearchValues) {
    setIsLoading(true)
    setError("")
    setHasSearched(true)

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
          <p className="text-sm font-medium text-track-strong">Loading trains…</p>
        ) : error ? (
          <p className="text-sm font-medium text-alert" role="alert">
            {error}
          </p>
        ) : hasSearched ? (
          <p className="text-sm font-medium text-midnight">
            {trains.length} {trains.length === 1 ? "train" : "trains"} found
          </p>
        ) : (
          <p className="text-sm font-medium text-track-strong">
            Search to see available trains.
          </p>
        )}
      </div>
    </>
  )
}

