import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Ban, RotateCcw, Search } from "lucide-react"

import { SiteHeader } from "@/components/site-header"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export const metadata: Metadata = {
  title: "Payment cancelled | Trackline",
  description: "Your payment was cancelled.",
}

type PaymentCancelPageProps = {
  searchParams: Promise<{
    bookingId?: string | string[]
    tran_id?: string | string[]
  }>
}

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function PaymentCancelPage({
  searchParams,
}: PaymentCancelPageProps) {
  const params = await searchParams
  const bookingId = firstParam(params.bookingId)
  const tranId = firstParam(params.tran_id)

  return (
    <div className="min-h-svh bg-platform">
      <SiteHeader />
      <main id="main-content" className="pt-10 pb-16 sm:pt-14">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-2xl">
            <p className="text-[11px] font-semibold tracking-[0.22em] text-signal-strong uppercase">
              Payment
            </p>
            <h1 className="mt-3 font-heading text-[clamp(2rem,4.5vw,3rem)] leading-[1] font-extrabold tracking-[-0.05em] text-foreground">
              Payment cancelled
            </h1>
            <p className="mt-4 text-[15px] leading-7 text-muted-foreground">
              You cancelled the payment. No ticket was confirmed. If you still
              want to travel, you can return to your booking and pay when
              you&apos;re ready.
            </p>

            <Card className="mt-8 gap-0 overflow-hidden py-0">
              <CardHeader className="border-b border-border px-6 py-6">
                <div className="flex items-start gap-4">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Ban
                      aria-hidden="true"
                      className="size-6"
                      strokeWidth={1.8}
                    />
                  </div>
                  <div>
                    <CardTitle className="font-heading text-xl font-extrabold tracking-[-0.03em]">
                      Payment not completed
                    </CardTitle>
                    <CardDescription className="mt-1 text-[13px] leading-6">
                      The checkout was cancelled before payment was completed.
                      Your booking may still be pending payment.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-5 px-6 py-6">
                {bookingId ? (
                  <div className="rounded-lg border border-line bg-platform/60 px-4 py-3">
                    <p className="text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                      Booking ID
                    </p>
                    <p className="mt-1 font-mono text-xs font-semibold break-all text-foreground">
                      {bookingId}
                    </p>
                  </div>
                ) : null}

                {tranId ? (
                  <div className="rounded-lg border border-line bg-platform/60 px-4 py-3">
                    <p className="text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                      Transaction ID
                    </p>
                    <p className="mt-1 font-mono text-xs font-semibold break-all text-foreground">
                      {tranId}
                    </p>
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-3 pt-1">
                  {bookingId ? (
                    <Button
                      render={<Link href={`/payment/${bookingId}`} />}
                      nativeButton={false}
                      className="h-10 font-semibold"
                    >
                      <RotateCcw
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={1.8}
                      />
                      Return to payment
                    </Button>
                  ) : null}
                  <Button
                    render={<Link href="/dashboard/bookings" />}
                    nativeButton={false}
                    variant={bookingId ? "outline" : "default"}
                    className="h-10 font-semibold"
                  >
                    My bookings
                    <ArrowRight
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={1.8}
                    />
                  </Button>
                  <Button
                    render={<Link href="/search" />}
                    nativeButton={false}
                    variant="outline"
                    className="h-10 font-semibold"
                  >
                    <Search
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={1.8}
                    />
                    Find trains
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
