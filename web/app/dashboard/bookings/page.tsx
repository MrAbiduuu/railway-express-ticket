import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, Ticket } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export const metadata: Metadata = {
  title: "Bookings | Trackline",
  description: "Booking management area for Trackline.",
}

const upcomingFeatures = [
  "Passenger booking history",
  "Staff booking administration",
  "Booking detail view",
]

type DashboardBookingsPageProps = {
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

export default async function DashboardBookingsPage({
  searchParams,
}: DashboardBookingsPageProps) {
  const params = await searchParams
  const trainId = firstParam(params.trainId)
  const from = firstParam(params.from)
  const to = firstParam(params.to)
  const date = firstParam(params.date)
  const passengers = firstParam(params.passengers)
  const ticketClassName = firstParam(params.ticketClassName)
  const fareAmountMinor = firstParam(params.fareAmountMinor)
  const returnToParam = firstParam(params.returnTo)
  const returnTo =
    returnToParam && returnToParam.startsWith("/search")
      ? returnToParam
      : "/search"

  return (
    <div>
      <p className="text-[11px] font-semibold tracking-[0.22em] text-signal-strong uppercase">
        Bookings
      </p>
      <h1 className="mt-3 font-heading text-[clamp(2rem,4.5vw,3rem)] leading-[1] font-extrabold tracking-[-0.05em] text-foreground">
        Booking records
      </h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">
        This page will show confirmed bookings for passengers and all bookings
        for staff. Booking flows are not connected yet.
      </p>

      {trainId ? (
        <Card className="mt-8 gap-0 py-0">
          <CardHeader className="px-6 pt-6 sm:px-8">
            <CardTitle className="font-heading text-xl font-extrabold tracking-[-0.03em]">
              Selected train
            </CardTitle>
            <CardDescription className="mt-2 text-sm leading-7">
              You selected a train from search. Booking is not connected yet.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 px-6 pb-6 text-sm text-track-strong sm:px-8">
            <p><span className="font-medium text-foreground">Train ID:</span> {trainId}</p>
            {from || to ? (
              <p>
                <span className="font-medium text-foreground">Route:</span>{" "}
                {from || "Any"} → {to || "Any"}
              </p>
            ) : null}
            {date ? (
              <p><span className="font-medium text-foreground">Date:</span> {date}</p>
            ) : null}
            {passengers ? (
              <p><span className="font-medium text-foreground">Passengers:</span> {passengers}</p>
            ) : null}
            {ticketClassName ? (
              <p><span className="font-medium text-foreground">Ticket class:</span> {ticketClassName}</p>
            ) : null}
            {fareAmountMinor ? (
              <p>
                <span className="font-medium text-foreground">Fare:</span>{" "}
                {new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 }).format(Number(fareAmountMinor) / 100)}
              </p>
            ) : null}
            <div className="pt-3">
              <Button
                render={<Link href={returnTo} />}
                nativeButton={false}
                variant="outline"
                className="font-semibold"
              >
                <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.8} />
                Back to search results
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card className="mt-8 gap-0 py-0">
        <CardHeader className="px-6 pt-6 sm:px-8">
          <div className="flex size-12 items-center justify-center rounded-sm bg-primary text-signal">
            <Ticket aria-hidden="true" className="size-5" strokeWidth={1.8} />
          </div>
          <CardTitle className="mt-5 font-heading text-xl font-extrabold tracking-[-0.03em]">
            Booking pages are coming next
          </CardTitle>
          <CardDescription className="mt-2 max-w-xl text-sm leading-7">
            When the booking API is ready, this area will list booking
            references, train details, passenger names, totals, and confirmation
            status.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-6 pt-6 pb-6 sm:px-8">
          <div className="grid gap-3 sm:grid-cols-3">
            {upcomingFeatures.map((item) => (
              <Badge
                key={item}
                variant="outline"
                className="h-auto w-full justify-start rounded-md bg-muted/50 px-4 py-3 text-[13px] font-medium text-track-strong"
              >
                {item}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
