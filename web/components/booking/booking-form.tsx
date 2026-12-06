"use client"

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CircleAlert,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Ticket,
  TrainFront,
  UserRound,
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

type Passenger = {
  fullName: string
  age: string
  gender: "male" | "female" | "other" | ""
  berthPreference: "none" | "lower" | "upper" | "window" | "aisle"
  idType: "nid" | "passport" | "birth_certificate" | ""
  idNumber: string
}

type ContactDetails = {
  email: string
  phone: string
  notes: string
  agreeToTerms: boolean
}

type BookingFormProps = {
  trainId?: string
  from?: string
  to?: string
  date?: string
  passengerCount: number
  ticketClassId?: string
  ticketClassName?: string
  fareAmountMinor?: number
  returnTo: string
}

type FieldErrors = Record<string, string>

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^[0-9+()\-\s]{8,20}$/

function makePassenger(): Passenger {
  return {
    fullName: "",
    age: "",
    gender: "",
    berthPreference: "none",
    idType: "",
    idNumber: "",
  }
}

function formatFare(amountMinor: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(amountMinor / 100)
}

function formatDateLabel(date: string | undefined) {
  if (!date) return "Not selected"
  const parsed = new Date(`${date}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return date
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed)
}

export function BookingForm({
  trainId,
  from,
  to,
  date,
  passengerCount,
  ticketClassId,
  ticketClassName,
  fareAmountMinor,
  returnTo,
}: BookingFormProps) {
  const { data: session } = authClient.useSession()
  const didPrefillRef = useRef(false)
  const [passengers, setPassengers] = useState<Passenger[]>(() =>
    Array.from({ length: passengerCount }, () => makePassenger())
  )
  const [contact, setContact] = useState<ContactDetails>({
    email: "",
    phone: "",
    notes: "",
    agreeToTerms: false,
  })
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitted, setSubmitted] = useState<{
    passengers: Passenger[]
    contact: ContactDetails
  } | null>(null)

  useEffect(() => {
    if (didPrefillRef.current) return
    const user = session?.user
    if (!user) return

    const name = typeof user.name === "string" ? user.name.trim() : ""
    const email = typeof user.email === "string" ? user.email.trim() : ""
    if (!name && !email) {
      didPrefillRef.current = true
      return
    }

    setPassengers((current) => {
      if (current.length === 0) return current
      const first = current[0]
      if (first.fullName.trim()) return current
      const next = [...current]
      next[0] = { ...first, fullName: name || first.fullName }
      return next
    })

    setContact((current) => {
      if (current.email.trim()) return current
      return { ...current, email: email || current.email }
    })

    didPrefillRef.current = true
  }, [session])

  const hasJourneyContext = Boolean(trainId || (from && to))

  const perSeatFareLabel = useMemo(() => {
    if (typeof fareAmountMinor !== "number" || !Number.isFinite(fareAmountMinor)) {
      return null
    }
    return formatFare(fareAmountMinor)
  }, [fareAmountMinor])

  const totalFareLabel = useMemo(() => {
    if (typeof fareAmountMinor !== "number" || !Number.isFinite(fareAmountMinor)) {
      return null
    }
    return formatFare(fareAmountMinor * passengers.length)
  }, [fareAmountMinor, passengers.length])

  function updatePassenger(index: number, field: keyof Passenger, value: string) {
    setPassengers((current) => {
      const next = [...current]
      next[index] = { ...next[index], [field]: value }
      return next
    })
    const key = `p.${index}.${field}`
    setErrors((current) => {
      if (!current[key]) return current
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  function updateContact<K extends keyof ContactDetails>(field: K, value: ContactDetails[K]) {
    setContact((current) => ({ ...current, [field]: value }))
    const key = `c.${field}`
    setErrors((current) => {
      if (!current[key]) return current
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  function validate(): FieldErrors {
    const next: FieldErrors = {}

    passengers.forEach((p, index) => {
      const name = p.fullName.trim()
      if (!name) next[`p.${index}.fullName`] = "Enter the passenger's full name."
      else if (name.length < 2) next[`p.${index}.fullName`] = "Use at least 2 characters."

      const ageRaw = p.age.trim()
      if (!ageRaw) next[`p.${index}.age`] = "Enter age."
      else {
        const age = Number(ageRaw)
        if (!Number.isFinite(age) || !Number.isInteger(age) || age < 1 || age > 120) {
          next[`p.${index}.age`] = "Enter a valid age (1–120)."
        }
      }

      if (!p.gender) next[`p.${index}.gender`] = "Select a gender."
      if (!p.idType) next[`p.${index}.idType`] = "Select an ID type."

      const idNumber = p.idNumber.trim()
      if (!idNumber) next[`p.${index}.idNumber`] = "Enter the ID number."
      else if (idNumber.length < 4) next[`p.${index}.idNumber`] = "ID number looks too short."
    })

    const email = contact.email.trim()
    if (!email) next["c.email"] = "Enter a contact email address."
    else if (!emailPattern.test(email)) next["c.email"] = "Enter a valid email address."

    const phone = contact.phone.trim()
    if (!phone) next["c.phone"] = "Enter a contact phone number."
    else if (!phonePattern.test(phone)) next["c.phone"] = "Enter a valid phone number."

    if (!contact.agreeToTerms) {
      next["c.agreeToTerms"] = "Confirm the passenger details before continuing."
    }

    return next
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate()
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setSubmitted(null)
      const firstErrorKey = Object.keys(nextErrors)[0]
      const el = document.querySelector<HTMLElement>(`[data-field="${CSS.escape(firstErrorKey)}"]`)
      el?.focus?.()
      return
    }

    setErrors({})
    const payload = {
      passengers: passengers.map((p) => ({
        ...p,
        fullName: p.fullName.trim(),
        age: p.age.trim(),
        idNumber: p.idNumber.trim(),
      })),
      contact: {
        ...contact,
        email: contact.email.trim(),
        phone: contact.phone.trim(),
        notes: contact.notes.trim(),
      },
    }

    // No API call for now. This handler is the integration point for booking submission.
    console.log("Booking form submitted (no API call):", {
      journey: { trainId, from, to, date, ticketClassId, ticketClassName, fareAmountMinor },
      ...payload,
    })
    setSubmitted(payload)
  }

  function handleReset() {
    setPassengers(Array.from({ length: passengerCount }, () => makePassenger()))
    setContact({ email: "", phone: "", notes: "", agreeToTerms: false })
    setErrors({})
    setSubmitted(null)
  }

  const fieldError = (key: string) => errors[key]

  return (
    <div>
      <Button
        render={<Link href={returnTo} />}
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
            Passenger details
          </p>
          <h1 className="mt-3 font-heading text-[clamp(2rem,4.5vw,3rem)] leading-[1] font-extrabold tracking-[-0.05em] text-foreground">
            Complete your booking
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">
            Enter passenger information and a contact number so we can confirm
            your ticket. Review the journey details before continuing.
          </p>
        </div>

        <Badge
          variant="outline"
          className="h-auto rounded-md border-signal/20 bg-signal/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-signal-strong uppercase"
        >
          <Ticket aria-hidden="true" className="size-3.5" strokeWidth={2} />
          {passengers.length} {passengers.length === 1 ? "passenger" : "passengers"}
        </Badge>
      </div>

      {!hasJourneyContext ? (
        <Alert className="mt-6 max-w-4xl border-amber-200 bg-amber-50/70 text-amber-950">
          <CircleAlert aria-hidden="true" strokeWidth={2} className="text-amber-700" />
          <AlertDescription className="text-[13px] leading-6 text-amber-900">
            No journey was selected. You can still fill out the form, but it’s
            best to{" "}
            <Link href="/search" className="font-semibold underline underline-offset-4">
              pick a train from search
            </Link>{" "}
            so the booking is attached to a trip.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {passengers.map((passenger, index) => (
            <Card key={index} className="gap-0 overflow-hidden py-0">
              <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="font-heading text-xl font-extrabold tracking-[-0.03em]">
                        Passenger {index + 1}
                      </CardTitle>
                      {index === 0 && session?.user ? (
                        <Badge
                          variant="outline"
                          className="h-auto rounded-md border-signal/20 bg-signal/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-signal-strong uppercase"
                        >
                          You
                        </Badge>
                      ) : null}
                    </div>
                    <CardDescription className="mt-1 text-[13px] leading-6">
                      {index === 0 && session?.user
                        ? "Signed-in passenger. You can change the name if someone else is travelling."
                        : "As shown on the passenger's ID."}
                    </CardDescription>
                  </div>
                  <div className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <UserRound aria-hidden="true" className="size-4" strokeWidth={1.8} />
                  </div>
                </div>
              </CardHeader>

              <CardContent className="px-5 py-6 sm:px-7">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor={`p-${index}-fullName`}>
                      Full name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id={`p-${index}-fullName`}
                      data-field={`p.${index}.fullName`}
                      value={passenger.fullName}
                      onChange={(e) => updatePassenger(index, "fullName", e.target.value)}
                      placeholder="e.g. Rahim Uddin"
                      autoComplete={index === 0 ? "name" : "off"}
                      aria-invalid={Boolean(fieldError(`p.${index}.fullName`)) || undefined}
                      aria-describedby={fieldError(`p.${index}.fullName`) ? `p-${index}-fullName-error` : undefined}
                      className="h-10"
                    />
                    <FieldError id={`p-${index}-fullName-error`} message={fieldError(`p.${index}.fullName`)} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`p-${index}-age`}>
                      Age <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id={`p-${index}-age`}
                      data-field={`p.${index}.age`}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={120}
                      value={passenger.age}
                      onChange={(e) => updatePassenger(index, "age", e.target.value)}
                      placeholder="28"
                      aria-invalid={Boolean(fieldError(`p.${index}.age`)) || undefined}
                      aria-describedby={fieldError(`p.${index}.age`) ? `p-${index}-age-error` : undefined}
                      className="h-10"
                    />
                    <FieldError id={`p-${index}-age-error`} message={fieldError(`p.${index}.age`)} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`p-${index}-gender`}>
                      Gender <span className="text-destructive">*</span>
                    </Label>
                    <select
                      id={`p-${index}-gender`}
                      data-field={`p.${index}.gender`}
                      value={passenger.gender}
                      onChange={(e) => updatePassenger(index, "gender", e.target.value)}
                      aria-invalid={Boolean(fieldError(`p.${index}.gender`)) || undefined}
                      aria-describedby={fieldError(`p.${index}.gender`) ? `p-${index}-gender-error` : undefined}
                      className={cn(
                        "h-10 w-full rounded-lg border border-input bg-transparent px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
                        !passenger.gender && "text-muted-foreground",
                        fieldError(`p.${index}.gender`) && "border-destructive"
                      )}
                    >
                      <option value="">Select gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                    <FieldError id={`p-${index}-gender-error`} message={fieldError(`p.${index}.gender`)} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`p-${index}-idType`}>
                      ID type <span className="text-destructive">*</span>
                    </Label>
                    <select
                      id={`p-${index}-idType`}
                      data-field={`p.${index}.idType`}
                      value={passenger.idType}
                      onChange={(e) => updatePassenger(index, "idType", e.target.value)}
                      aria-invalid={Boolean(fieldError(`p.${index}.idType`)) || undefined}
                      aria-describedby={fieldError(`p.${index}.idType`) ? `p-${index}-idType-error` : undefined}
                      className={cn(
                        "h-10 w-full rounded-lg border border-input bg-transparent px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
                        !passenger.idType && "text-muted-foreground",
                        fieldError(`p.${index}.idType`) && "border-destructive"
                      )}
                    >
                      <option value="">Select ID type</option>
                      <option value="nid">National ID (NID)</option>
                      <option value="passport">Passport</option>
                      <option value="birth_certificate">Birth certificate</option>
                    </select>
                    <FieldError id={`p-${index}-idType-error`} message={fieldError(`p.${index}.idType`)} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`p-${index}-idNumber`}>
                      ID number <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id={`p-${index}-idNumber`}
                      data-field={`p.${index}.idNumber`}
                      value={passenger.idNumber}
                      onChange={(e) => updatePassenger(index, "idNumber", e.target.value)}
                      placeholder="Enter ID number"
                      autoComplete="off"
                      aria-invalid={Boolean(fieldError(`p.${index}.idNumber`)) || undefined}
                      aria-describedby={fieldError(`p.${index}.idNumber`) ? `p-${index}-idNumber-error` : undefined}
                      className="h-10"
                    />
                    <FieldError id={`p-${index}-idNumber-error`} message={fieldError(`p.${index}.idNumber`)} />
                  </div>

                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor={`p-${index}-berth`}>
                      Berth preference <span className="text-muted-foreground">(optional)</span>
                    </Label>
                    <select
                      id={`p-${index}-berth`}
                      value={passenger.berthPreference}
                      onChange={(e) => updatePassenger(index, "berthPreference", e.target.value)}
                      className="h-10 w-full rounded-lg border border-input bg-transparent px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:max-w-xs"
                    >
                      <option value="none">No preference</option>
                      <option value="lower">Lower berth</option>
                      <option value="upper">Upper berth</option>
                      <option value="window">Window seat</option>
                      <option value="aisle">Aisle seat</option>
                    </select>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
              <div>
                <CardTitle className="font-heading text-xl font-extrabold tracking-[-0.03em]">
                  Contact details
                </CardTitle>
                <CardDescription className="mt-1 text-[13px] leading-6">
                  We&apos;ll use these to send your ticket and booking updates.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="px-5 py-6 sm:px-7">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="contact-email">
                    Email address <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Mail
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                      strokeWidth={1.8}
                    />
                    <Input
                      id="contact-email"
                      data-field="c.email"
                      type="email"
                      value={contact.email}
                      onChange={(e) => updateContact("email", e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      spellCheck={false}
                      aria-invalid={Boolean(fieldError("c.email")) || undefined}
                      aria-describedby={fieldError("c.email") ? "contact-email-error" : undefined}
                      className="h-10 pl-9"
                    />
                  </div>
                  <FieldError id="contact-email-error" message={fieldError("c.email")} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contact-phone">
                    Phone number <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Phone
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                      strokeWidth={1.8}
                    />
                    <Input
                      id="contact-phone"
                      data-field="c.phone"
                      type="tel"
                      value={contact.phone}
                      onChange={(e) => updateContact("phone", e.target.value)}
                      placeholder="+880 1XXX-XXXXXX"
                      autoComplete="tel"
                      aria-invalid={Boolean(fieldError("c.phone")) || undefined}
                      aria-describedby={fieldError("c.phone") ? "contact-phone-error" : undefined}
                      className="h-10 pl-9"
                    />
                  </div>
                  <FieldError id="contact-phone-error" message={fieldError("c.phone")} />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="contact-notes">
                    Notes for the operator <span className="text-muted-foreground">(optional)</span>
                  </Label>
                  <textarea
                    id="contact-notes"
                    value={contact.notes}
                    onChange={(e) => updateContact("notes", e.target.value)}
                    placeholder="Any special request or note (optional)"
                    rows={3}
                    className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="flex items-start gap-3 text-sm text-foreground">
                    <input
                      type="checkbox"
                      data-field="c.agreeToTerms"
                      checked={contact.agreeToTerms}
                      onChange={(e) => updateContact("agreeToTerms", e.target.checked)}
                      aria-invalid={Boolean(fieldError("c.agreeToTerms")) || undefined}
                      aria-describedby={fieldError("c.agreeToTerms") ? "contact-terms-error" : undefined}
                      className="mt-0.5 size-4 rounded border-input accent-[var(--color-signal)]"
                    />
                    <span className="leading-6 text-track-strong">
                      I confirm the passenger details are correct.{" "}
                      <span className="text-destructive">*</span>
                    </span>
                  </label>
                  <div className="mt-2">
                    <FieldError id="contact-terms-error" message={fieldError("c.agreeToTerms")} />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {Object.keys(errors).length > 0 ? (
            <Alert role="alert" variant="destructive">
              <CircleAlert aria-hidden="true" strokeWidth={2} />
              <AlertDescription>
                Please fix the highlighted fields before continuing.
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-5 py-4">
            <p className="text-xs leading-5 text-muted-foreground">
              Fields marked <span className="text-destructive">*</span> are required.
              No payment is collected on this step.
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                className="h-10 px-4 text-[13px] font-semibold"
              >
                <RotateCcw aria-hidden="true" className="size-4" strokeWidth={1.8} />
                Clear
              </Button>
              <Button type="submit" className="h-10 px-5 text-[13px] font-semibold">
                Continue
                <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
              </Button>
            </div>
          </div>
        </form>

        <div className="space-y-4 lg:sticky lg:top-24">
          <Card className="gap-0 overflow-hidden py-0">
            <CardHeader className="border-b border-border px-5 py-5">
              <CardTitle className="font-heading text-lg font-extrabold tracking-[-0.03em]">
                Journey summary
              </CardTitle>
              <CardDescription className="mt-1 text-[13px]">
                Review your selection before submitting.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 px-5 py-5">
              <SummaryRow
                icon={<MapPin aria-hidden="true" className="size-4" strokeWidth={1.8} />}
                label="Route"
                value={
                  from || to ? (
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      <span>{from || "Any"}</span>
                      <ArrowRight aria-hidden="true" className="size-3.5 text-signal-strong" strokeWidth={2} />
                      <span>{to || "Any"}</span>
                    </span>
                  ) : (
                    "Not selected"
                  )
                }
              />
              <SummaryRow
                icon={<CalendarDays aria-hidden="true" className="size-4" strokeWidth={1.8} />}
                label="Date"
                value={formatDateLabel(date)}
              />
              <SummaryRow
                icon={<TrainFront aria-hidden="true" className="size-4" strokeWidth={1.8} />}
                label="Train"
                value={trainId ? `Selected (ID: ${trainId.slice(-8)})` : "Not selected"}
              />
              <SummaryRow
                icon={<Ticket aria-hidden="true" className="size-4" strokeWidth={1.8} />}
                label="Class"
                value={ticketClassName || "Not selected"}
              />
              <SummaryRow
                icon={<Users aria-hidden="true" className="size-4" strokeWidth={1.8} />}
                label="Passengers"
                value={`${passengers.length} ${passengers.length === 1 ? "person" : "people"}`}
              />

              <Separator />

              <div className="flex items-baseline justify-between gap-4">
                <p className="text-sm text-muted-foreground">Fare per seat</p>
                <p className="text-sm font-medium text-foreground">{perSeatFareLabel ?? "—"}</p>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <p className="text-[13px] font-semibold text-foreground">Total (est.)</p>
                <p className="font-heading text-xl font-extrabold tracking-[-0.02em] text-midnight">
                  {totalFareLabel ?? "—"}
                </p>
              </div>
              <p className="text-[11px] leading-5 text-muted-foreground">
                Final amount is confirmed during booking. No payment is taken now.
              </p>
            </CardContent>
          </Card>

          <div className="rounded-xl border border-line bg-white px-4 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-track-strong">
              What happens next
            </p>
            <ul className="mt-3 space-y-2 text-[13px] leading-6 text-track-strong">
              <li className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-signal" />
                <span>Review passenger details on this page.</span>
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-signal/50" />
                <span>Seat selection and payment come next (not connected yet).</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {submitted ? (
        <Card className="mt-8 max-w-4xl gap-0 border-t-[3px] border-t-signal py-0">
          <CardHeader className="border-b border-border px-5 py-4 sm:px-7">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-signal/10 text-signal-strong">
                <Check aria-hidden="true" className="size-4" strokeWidth={2.4} />
              </span>
              <div>
                <CardTitle className="font-heading text-lg font-extrabold tracking-[-0.03em]">
                  Passenger details captured
                </CardTitle>
                <CardDescription className="mt-0.5 text-[13px]">
                  Form is ready. API submission is not connected yet.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-5 py-5 sm:px-7">
            <div className="space-y-5">
              {submitted.passengers.map((p, i) => (
                <div key={i} className="rounded-lg border border-line bg-platform/60 px-4 py-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Passenger {i + 1}
                  </p>
                  <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                    <SummaryItem label="Name">{p.fullName}</SummaryItem>
                    <SummaryItem label="Age / Gender">
                      {p.age} · {p.gender || "—"}
                    </SummaryItem>
                    <SummaryItem label="ID">
                      {(p.idType || "id").replace("_", " ")} — {p.idNumber}
                    </SummaryItem>
                    <SummaryItem label="Berth preference">{p.berthPreference}</SummaryItem>
                  </dl>
                </div>
              ))}
              <div className="rounded-lg border border-line bg-platform/60 px-4 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Contact
                </p>
                <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                  <SummaryItem label="Email">{submitted.contact.email}</SummaryItem>
                  <SummaryItem label="Phone">{submitted.contact.phone}</SummaryItem>
                  {submitted.contact.notes ? (
                    <div className="sm:col-span-2">
                      <SummaryItem label="Notes">{submitted.contact.notes}</SummaryItem>
                    </div>
                  ) : null}
                </dl>
              </div>
            </div>
            <p className="mt-5 text-[12px] leading-5 text-muted-foreground">
              The payload was also logged to the browser console as{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-[11px]">
                Booking form submitted (no API call)
              </code>
              .
            </p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
      <CircleAlert aria-hidden="true" className="size-3.5" strokeWidth={2} />
      {message}
    </p>
  )
}

function SummaryRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: ReactNode
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-muted-foreground">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {label}
        </p>
        <p className="mt-1 text-sm font-medium text-foreground">{value}</p>
      </div>
    </div>
  )
}

function SummaryItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-1.5 text-sm font-medium text-foreground">{children}</dd>
    </div>
  )
}
