import type { Metadata } from "next"

import { PaymentSuccess } from "@/components/payment/payment-success"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = {
  title: "Payment successful | Trackline",
  description: "Your payment was completed successfully.",
}

type PaymentSuccessPageProps = {
  searchParams: Promise<{
    bookingId?: string | string[]
    tran_id?: string | string[]
  }>
}

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

export default async function PaymentSuccessPage({
  searchParams,
}: PaymentSuccessPageProps) {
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
              Payment successful
            </h1>
            <p className="mt-4 text-[15px] leading-7 text-muted-foreground">
              Your payment was received. Review the booking details below or
              find them again from your bookings page.
            </p>

            <PaymentSuccess
              key={bookingId}
              bookingId={bookingId}
              tranId={tranId}
            />
          </div>
        </div>
      </main>
    </div>
  )
}
