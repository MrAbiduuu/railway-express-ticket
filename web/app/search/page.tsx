import type { Metadata } from "next"

import { SiteHeader } from "@/components/site-header"

import { SearchPageClient } from "./search-page-client"

export const metadata: Metadata = {
  title: "Search trains | Trackline",
  description: "Search for trains and plan your journey.",
}

type SearchPageProps = {
  searchParams: Promise<{
    from?: string | string[]
    to?: string | string[]
    date?: string | string[]
    passengers?: string | string[]
  }>
}

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams
  const from = firstParam(params.from)
  const to = firstParam(params.to)
  const date = firstParam(params.date)
  const passengersParam = firstParam(params.passengers)
  const passengers = Number(passengersParam)

  return (
    <div className="min-h-svh bg-platform">
      <SiteHeader />
      <main id="main-content" className="pt-10 pb-16 sm:pt-14">
        <SearchPageClient
          key={`${from ?? ""}|${to ?? ""}|${date ?? ""}|${passengersParam ?? ""}`}
          initialFrom={from}
          initialTo={to}
          initialDate={date}
          initialPassengers={Number.isFinite(passengers) ? passengers : undefined}
        />
      </main>
    </div>
  )
}



