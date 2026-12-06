import type { Metadata } from "next"

import { SiteHeader } from "@/components/site-header"
import { BookingForm } from "@/components/booking/booking-form"

export const metadata: Metadata = {
  title: "Passenger details | Trackline",
  description: "Enter passenger and contact details to continue your booking.",
}

type BookPageProps = {
  searchParams: Promise<{
    trainId?: string | string[]
    from?: string | string[]
    to?: string | string[]
    date?: string | string[]
    passengers?: string | string[]
    ticketClassId?: string | string[]
    ticketClassName?: string | string[]
    fareAmountMinor?: string | string[]
    returnTo?: string | string[]
  }>
}

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function parsePositiveInt(value: string | undefined, fallback: number) {
  if (!value) return fallback
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return fallback
  return Math.min(8, Math.max(1, Math.floor(n)))
}

export default async function BookPage({ searchParams }: BookPageProps) {
  const params = await searchParams
  const trainId = firstParam(params.trainId)
  const from = firstParam(params.from)
  const to = firstParam(params.to)
  const date = firstParam(params.date)
  const passengers = parsePositiveInt(firstParam(params.passengers), 1)
  const ticketClassId = firstParam(params.ticketClassId)
  const ticketClassName = firstParam(params.ticketClassName)
  const fareParam = firstParam(params.fareAmountMinor)
  const fareAmountMinor = fareParam ? Number(fareParam) : undefined
  const returnToParam = firstParam(params.returnTo)
  const returnTo =
    returnToParam && returnToParam.startsWith("/search") ? returnToParam : "/search"

  return (
    <div className="min-h-svh bg-platform">
      <SiteHeader />
      <main id="main-content" className="pt-10 pb-16 sm:pt-14">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
          <BookingForm
            trainId={trainId}
            from={from}
            to={to}
            date={date}
            passengerCount={passengers}
            ticketClassId={ticketClassId}
            ticketClassName={ticketClassName}
            fareAmountMinor={
              typeof fareAmountMinor === "number" && Number.isFinite(fareAmountMinor)
                ? fareAmountMinor
                : undefined
            }
            returnTo={returnTo}
          />
        </div>
      </main>
    </div>
  )
}
