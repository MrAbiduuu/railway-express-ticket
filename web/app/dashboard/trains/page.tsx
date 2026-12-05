import type { Metadata } from "next"
import { TrainFront } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export const metadata: Metadata = {
  title: "Trains | Trackline",
  description: "Train management area for Trackline.",
}

const upcomingFeatures = [
  "Train list",
  "Create / edit train",
  "Fixed capacity (100)",
]

export default function DashboardTrainsPage() {
  return (
    <div>
      <p className="text-[11px] font-semibold tracking-[0.22em] text-signal-strong uppercase">
        Trains
      </p>
      <h1 className="mt-3 font-heading text-[clamp(2rem,4.5vw,3rem)] leading-[1] font-extrabold tracking-[-0.05em] text-foreground">
        Train management
      </h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">
        This page will let staff create and update trains. Capacity will remain
        fixed at 100, as defined by the product rules.
      </p>

      <Card className="mt-8 gap-0 py-0">
        <CardHeader className="px-6 pt-6 sm:px-8">
          <div className="flex size-12 items-center justify-center rounded-sm bg-primary text-signal">
            <TrainFront
              aria-hidden="true"
              className="size-5"
              strokeWidth={1.8}
            />
          </div>
          <CardTitle className="mt-5 font-heading text-xl font-extrabold tracking-[-0.03em]">
            Train tools will be added here
          </CardTitle>
          <CardDescription className="mt-2 max-w-xl text-sm leading-7">
            The next train-management step can add the train list, create form,
            and schedule/fare editing while keeping capacity read-only.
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
