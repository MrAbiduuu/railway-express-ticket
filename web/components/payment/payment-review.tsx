"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CircleAlert,
  Clock,
  CreditCard,
  LoaderCircle,
  MapPin,
  ShieldCheck,
  Ticket,
  TrainFront,
  Users,
} from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { getBooking, type BookingDetail } from "@/lib/bookings"
import { getTrain, type ManagedTrain } from "@/lib/trains"

type PaymentReviewProps = {
  bookingId: string
}

function formatFare(amountMinor: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amountMinor / 100)
}

function formatDateTime(value: string | null) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(date)
}

function formatStatus(status: string) {
  const label = status.toLowerCase().replaceAll("_", " ")
  return label.replace(/^\w/, (character) => character.toUpperCase())
}

export function PaymentReview({ bookingId }: PaymentReviewProps) {
  const [booking, setBooking] = useState<BookingDetail | null>(null)
  const [train, setTrain] = useState<ManagedTrain | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [paymentNotice, setPaymentNotice] = useState("")
  const [isStartingPayment, setIsStartingPayment] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadBooking() {
      try {
        const nextBooking = await getBooking(bookingId)
        let nextTrain: ManagedTrain | null = null

        try {
          nextTrain = await getTrain(nextBooking.trainId)
        } catch {
          nextTrain = null
        }

        if (cancelled) return

        setBooking(nextBooking)
        setTrain(nextTrain)
        setError("")
      } catch (loadError) {
        if (cancelled) return

        setBooking(null)
        setTrain(null)
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Couldn't load this booking. Please try again."
        )
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void loadBooking()

    return () => {
      cancelled = true
    }
  }, [bookingId])

  const totalMinor = booking
    ? (booking.totalPaid?.amountMinor ??
      (train ? train.fare.amountMinor * booking.quantity : null))
    : null

  if (isLoading) {
    return (
      <Card className="mt-8 max-w-2xl gap-0 py-0">
        <CardContent className="flex items-center gap-3 px-6 py-10 text-sm text-muted-foreground">
          <LoaderCircle
            aria-hidden="true"
            className="size-5 animate-spin text-signal-strong"
            strokeWidth={1.8}
          />
          Loading booking details…
        </CardContent>
      </Card>
    )
  }

  if (error || !booking) {
    return (
      <div className="mt-8 max-w-2xl space-y-4">
        <Alert role="alert" variant="destructive">
          <CircleAlert aria-hidden="true" strokeWidth={2} />
          <AlertDescription>
            {error || "This booking could not be found."}
          </AlertDescription>
        </Alert>
        <div className="flex flex-wrap gap-2">
          <Button
            render={
              <Link
                href={`/sign-in?next=${encodeURIComponent(`/payment/${bookingId}`)}`}
              />
            }
            nativeButton={false}
            variant="outline"
            className="font-semibold"
          >
            Sign in
          </Button>
          <Button
            render={<Link href="/search" />}
            nativeButton={false}
            variant="outline"
            className="font-semibold"
          >
            <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.8} />
            Back to search
          </Button>
        </div>
      </div>
    )
  }

  const isPending = booking.status === "PENDING_PAYMENT"

  async function handlePayNow() {
    if (!booking) return

    setPaymentNotice("")
    setIsStartingPayment(true)

    try {
      const apiUrl =
        process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
      const response = await fetch(`${apiUrl}/api/v1/payments/init`, {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: booking.id }),
      })

      const payload = (await response.json().catch(() => null)) as {
        success?: unknown
        url?: unknown
        message?: unknown
      } | null

      const message =
        payload && typeof payload.message === "string" && payload.message
          ? payload.message
          : null

      if (!response.ok) {
        throw new Error(message ?? `Payment request failed (${response.status}).`)
      }

      if (payload?.success !== true) {
        throw new Error(message ?? "The payment server did not start a checkout.")
      }

      if (typeof payload.url === "string" && payload.url) {
        window.location.assign(payload.url)
        return
      }

      throw new Error(message ?? "The payment server did not return a checkout URL.")
    } catch (payError) {
      setPaymentNotice(
        payError instanceof Error
          ? payError.message
          : "Couldn't start payment. Please try again."
      )
      setIsStartingPayment(false)
    }
  }

  return (
    <div>
      <Button
        render={<Link href="/search" />}
        nativeButton={false}
        variant="ghost"
        size="sm"
        className="mb-4 -ml-2 h-8 px-2 text-[13px] font-semibold text-muted-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={2} />
        Back to search results
      </Button>

      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-signal-strong uppercase">
            Payment
          </p>
          <h1 className="mt-3 font-heading text-[clamp(2rem,4.5vw,3rem)] leading-[1] font-extrabold tracking-[-0.05em] text-foreground">
            Review your booking
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">
            Check the journey and passenger details below before continuing to
            payment.
          </p>
        </div>

        <Badge
          variant="outline"
          className="h-auto rounded-md border-signal/20 bg-signal/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-signal-strong uppercase"
        >
          <Ticket aria-hidden="true" className="size-3.5" strokeWidth={2} />
          {formatStatus(booking.status)}
        </Badge>
      </div>

      {booking.refundNotice ? (
        <Alert role="alert" variant="destructive" className="mt-4 max-w-4xl">
          <CircleAlert aria-hidden="true" strokeWidth={2} />
          <AlertDescription>{booking.refundNotice.message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="space-y-6">
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <CardTitle className="font-heading text-xl font-extrabold tracking-[-0.03em]">
                    {train ? train.name : "Journey details"}
                  </CardTitle>
                  <CardDescription className="mt-1 text-[13px] leading-6">
                    {train
                      ? `Train #${train.number} · ${train.timezone || "Asia/Dhaka"}`
                      : "Train details are unavailable, but your booking is saved."}
                  </CardDescription>
                </div>
                <Badge
                  variant="outline"
                  className="h-auto rounded-md border-line bg-muted/50 px-3 py-1 text-[11px] font-semibold text-track-strong"
                >
                  <TrainFront aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
                  {train ? `Train #${train.number}` : "Train unavailable"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 px-5 py-6 sm:px-7">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-muted-foreground">
                    <MapPin aria-hidden="true" className="size-4" strokeWidth={1.8} />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                      Route
                    </p>
                    <p className="mt-1 text-sm font-medium text-foreground">
                      {train ? (
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          <span>{train.origin}</span>
                          <ArrowRight
                            aria-hidden="true"
                            className="size-3.5 text-signal-strong"
                            strokeWidth={2}
                          />
                          <span>{train.destination}</span>
                        </span>
                      ) : (
                        "Unavailable"
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-muted-foreground">
                    <CalendarDays
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={1.8}
                    />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                      Booked on
                    </p>
                    <p className="mt-1 text-sm font-medium text-foreground">
                      {formatDateTime(booking.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-muted-foreground">
                    <Clock aria-hidden="true" className="size-4" strokeWidth={1.8} />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                      Departure / arrival
                    </p>
                    <p className="mt-1 text-sm font-medium text-foreground">
                      {train
                        ? `${train.departureTime} → ${train.arrivalTime}`
                        : "Unavailable"}
                    </p>
                    <p className="mt-1 text-[12px] text-muted-foreground">
                      Bangladesh time
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-muted-foreground">
                    <Ticket aria-hidden="true" className="size-4" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                      Booking ID
                    </p>
                    <p className="mt-1 font-mono text-xs font-semibold break-all text-foreground">
                      {booking.id}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
              <div className="flex items-center gap-2">
                <Users
                  aria-hidden="true"
                  className="size-4 text-signal-strong"
                  strokeWidth={1.8}
                />
                <CardTitle className="font-heading text-xl font-extrabold tracking-[-0.03em]">
                  Passengers
                </CardTitle>
              </div>
              <CardDescription className="mt-1 text-[13px] leading-6">
                {booking.quantity}{" "}
                {booking.quantity === 1 ? "ticket" : "tickets"} in this booking.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-5 py-5 sm:px-7">
              <ol className="space-y-3">
                {booking.tickets.map((ticket, index) => (
                  <li
                    key={`${ticket.passengerName}-${index}`}
                    className="flex items-center gap-3 rounded-lg border border-line bg-platform/60 px-4 py-3"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-signal/10 text-[11px] font-bold text-signal-strong">
                      {index + 1}
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {ticket.passengerName}
                    </span>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>

          <Alert className="border-signal/20 bg-signal/5 text-signal-strong">
            <ShieldCheck aria-hidden="true" strokeWidth={2} />
            <AlertDescription className="text-[13px] leading-6 text-current">
              No seat is held yet. Availability is checked again when payment
              succeeds.
            </AlertDescription>
          </Alert>
        </div>

        <div className="space-y-4 lg:sticky lg:top-24">
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b border-border px-5 py-5">
              <div className="flex items-center gap-2">
                <CreditCard
                  aria-hidden="true"
                  className="size-4 text-signal-strong"
                  strokeWidth={1.8}
                />
                <CardTitle className="font-heading text-lg font-extrabold tracking-[-0.03em]">
                  Payment summary
                </CardTitle>
              </div>
              <CardDescription className="mt-1 text-[13px]">
                Review the amount before paying.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 px-5 py-5">
              <div className="flex items-baseline justify-between gap-4">
                <p className="text-sm text-muted-foreground">Fare per ticket</p>
                <p className="text-sm font-medium text-foreground">
                  {train ? formatFare(train.fare.amountMinor) : "—"}
                </p>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <p className="text-sm text-muted-foreground">Tickets</p>
                <p className="text-sm font-medium text-foreground">
                  {booking.quantity}
                </p>
              </div>

              <Separator />

              <div className="flex items-baseline justify-between gap-4">
                <p className="text-[13px] font-semibold text-foreground">
                  {booking.totalPaid ? "Paid" : "Total (est.)"}
                </p>
                <p className="font-heading text-xl font-extrabold tracking-[-0.02em] text-midnight">
                  {typeof totalMinor === "number" ? formatFare(totalMinor) : "—"}
                </p>
              </div>

              {isPending ? (
                <>
                  <Button
                    type="button"
                    disabled={
                      typeof totalMinor !== "number" || isStartingPayment
                    }
                    onClick={handlePayNow}
                    className="mt-1 h-11 w-full text-[14px] font-semibold"
                  >
                    {isStartingPayment ? "Starting payment…" : "Pay now"}
                    {isStartingPayment ? (
                      <LoaderCircle
                        aria-hidden="true"
                        className="size-4 animate-spin"
                        strokeWidth={1.8}
                      />
                    ) : (
                      <ArrowRight
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={1.8}
                      />
                    )}
                  </Button>
                  {paymentNotice ? (
                    <p
                      role="status"
                      className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-[12px] leading-5 text-amber-900"
                    >
                      {paymentNotice}
                    </p>
                  ) : null}
                  <p className="text-[11px] leading-5 text-muted-foreground">
                    Payment uses SSLCommerz hosted checkout. Card details are
                    never collected on this page.
                  </p>
                </>
              ) : (
                <p className="rounded-lg border border-line bg-muted/40 px-3 py-2 text-[12px] leading-5 text-track-strong">
                  This booking is {formatStatus(booking.status).toLowerCase()}.
                  Payment is no longer available.
                </p>
              )}

              {booking.bookingReference ? (
                <div className="rounded-lg border border-line bg-platform/60 px-3 py-2">
                  <p className="text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                    Booking reference
                  </p>
                  <p className="mt-1 font-mono text-xs font-semibold break-all text-foreground">
                    {booking.bookingReference}
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          <div className="rounded-xl border border-line bg-white px-4 py-4">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-track-strong uppercase">
              What happens next
            </p>
            <ul className="mt-3 space-y-2 text-[13px] leading-6 text-track-strong">
              <li className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-signal" />
                <span>Pay through SSLCommerz hosted checkout.</span>
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-signal/50" />
                <span>
                  If a seat is still available, your booking is confirmed and a
                  reference is issued.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
