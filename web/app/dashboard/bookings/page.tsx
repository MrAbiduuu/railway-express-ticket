import type { Metadata } from "next"
import { Ticket } from "lucide-react"

import { Badge } from "@/components/ui/badge"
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

export default function DashboardBookingsPage() {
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
