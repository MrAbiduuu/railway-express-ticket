import type { Metadata } from "next"

import { PaymentReview } from "@/components/payment/payment-review"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = {
  title: "Review and pay | Trackline",
  description: "Review your saved booking and continue to payment.",
}

type PaymentPageProps = {
  params: Promise<{
    bookingId: string
  }>
}

export default async function PaymentPage({ params }: PaymentPageProps) {
  const { bookingId } = await params

  return (
    <div className="min-h-svh bg-platform">
      <SiteHeader />
      <main id="main-content" className="pt-10 pb-16 sm:pt-14">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
          <PaymentReview key={bookingId} bookingId={bookingId} />
        </div>
      </main>
    </div>
  )
}
