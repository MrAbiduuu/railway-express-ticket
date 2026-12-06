"use client"

import { useId, useState, type FormEvent } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CircleAlert,
  Clock,
  LoaderCircle,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Ticket,
  TrainFront,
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
import { createTrain, type ManagedTrain } from "@/lib/trains"

const FIXED_CAPACITY = 100

type TrainFormValues = {
  name: string
  number: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  fare: string
}

type TrainField = keyof TrainFormValues

type FieldErrors = Partial<Record<TrainField, string>>

const emptyValues: TrainFormValues = {
  name: "",
  number: "",
  origin: "",
  destination: "",
  departureTime: "",
  arrivalTime: "",
  fare: "",
}

function validateTrain(values: TrainFormValues): FieldErrors {
  const errors: FieldErrors = {}
  const name = values.name.trim()
  const number = values.number.trim()
  const origin = values.origin.trim()
  const destination = values.destination.trim()
  const fare = Number(values.fare)

  if (!name) {
    errors.name = "Enter the train name."
  } else if (name.length < 2) {
    errors.name = "Use at least 2 characters."
  }

  if (!number) {
    errors.number = "Enter the train number."
  }

  if (!origin) {
    errors.origin = "Enter the origin station."
  }

  if (!destination) {
    errors.destination = "Enter the destination station."
  } else if (origin && destination.toLowerCase() === origin.toLowerCase()) {
    errors.destination = "Destination must differ from origin."
  }

  if (!values.departureTime) {
    errors.departureTime = "Choose a departure time."
  }

  if (!values.arrivalTime) {
    errors.arrivalTime = "Choose an arrival time."
  } else if (
    values.departureTime &&
    values.arrivalTime === values.departureTime
  ) {
    errors.arrivalTime = "Arrival must differ from departure."
  }

  if (!values.fare.trim()) {
    errors.fare = "Enter the fare in BDT."
  } else if (!Number.isFinite(fare) || fare <= 0) {
    errors.fare = "Fare must be greater than 0."
  }

  return errors
}

function formatFare(amountMinor: number) {
  if (!Number.isFinite(amountMinor) || amountMinor <= 0) {
    return "—"
  }

  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(amountMinor / 100)
}

function TrainForm() {
  const formId = useId()
  const [values, setValues] = useState<TrainFormValues>(emptyValues)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitted, setSubmitted] = useState<ManagedTrain | null>(null)
  const [submitError, setSubmitError] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  function updateField(field: TrainField, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) {
        return current
      }

      const next = { ...current }
      delete next[field]
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validateTrain(values)

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setSubmitted(null)
      setSubmitError("")
      return
    }

    setErrors({})
    setSubmitError("")
    setIsSaving(true)

    try {
      const train = await createTrain({
        name: values.name.trim(),
        number: values.number.trim(),
        origin: values.origin.trim(),
        destination: values.destination.trim(),
        departureTime: values.departureTime,
        arrivalTime: values.arrivalTime,
        fare: {
          amountMinor: Math.round(Number(values.fare) * 100),
          currency: "BDT",
        },
      })

      setSubmitted(train)
      setValues(emptyValues)
    } catch (error) {
      setSubmitted(null)
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Couldn't save the train. Please try again."
      )
    } finally {
      setIsSaving(false)
    }
  }

  function handleReset() {
    setValues(emptyValues)
    setErrors({})
    setSubmitted(null)
    setSubmitError("")
  }

  const fieldId = (field: TrainField) => `${formId}-${field}`
  const errorId = (field: TrainField) => `${formId}-${field}-error`
  const capacityId = `${formId}-capacity`
  const describedBy = (field: TrainField) =>
    errors[field] ? errorId(field) : undefined

  return (
    <div>
      <Button
        render={<Link href="/dashboard/trains" />}
        nativeButton={false}
        variant="ghost"
        size="sm"
        className="mb-4 -ml-2 h-8 px-2 text-[13px] font-semibold text-muted-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={2} />
        Back to trains
      </Button>

      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-signal-strong uppercase">
            Operator tools
          </p>
          <h1 className="mt-3 font-heading text-[clamp(2rem,4.5vw,3rem)] leading-[1] font-extrabold tracking-[-0.05em] text-foreground">
            Add a train
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">
            Enter the schedule and fare for a train. Capacity is always fixed at{" "}
            {FIXED_CAPACITY} and cannot be edited.
          </p>
        </div>

        <Badge
          variant="outline"
          className="h-auto rounded-md border-signal/20 bg-signal/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-signal-strong uppercase"
        >
          <TrainFront aria-hidden="true" className="size-3.5" strokeWidth={2} />
          Saves to database
        </Badge>
      </div>

      <Alert className="mt-6 max-w-3xl border-signal/20 bg-signal/5 text-signal-strong">
        <ShieldCheck aria-hidden="true" strokeWidth={2} />
        <AlertDescription className="text-[13px] leading-6 text-current">
          New trains are linked to the operator who created them. Administrators
          can view and edit every train.
        </AlertDescription>
      </Alert>

      {submitError ? (
        <Alert role="alert" variant="destructive" className="mt-4 max-w-3xl">
          <CircleAlert aria-hidden="true" strokeWidth={2} />
          <AlertDescription>{submitError}</AlertDescription>
        </Alert>
      ) : null}

      <Card className="mt-6 max-w-3xl gap-0 py-0">
        <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
          <CardTitle className="font-heading text-xl font-extrabold tracking-[-0.03em]">
            Train details
          </CardTitle>
          <CardDescription className="mt-1 text-[13px] leading-6">
            All times are in Bangladesh time (UTC+6) and fares are in BDT.
          </CardDescription>
        </CardHeader>

        <CardContent className="px-5 py-6 sm:px-7">
          <form onSubmit={handleSubmit} noValidate>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor={fieldId("name")}>
                  Train name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id={fieldId("name")}
                  value={values.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  placeholder="Subarna Express"
                  autoComplete="off"
                  aria-invalid={Boolean(errors.name) || undefined}
                  aria-describedby={describedBy("name")}
                  className="h-10"
                />
                <FieldError error={errors.name} id={errorId("name")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor={fieldId("number")}>
                  Train number <span className="text-destructive">*</span>
                </Label>
                <Input
                  id={fieldId("number")}
                  value={values.number}
                  onChange={(event) =>
                    updateField("number", event.target.value)
                  }
                  placeholder="701"
                  autoComplete="off"
                  aria-invalid={Boolean(errors.number) || undefined}
                  aria-describedby={describedBy("number")}
                  className="h-10"
                />
                <FieldError error={errors.number} id={errorId("number")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor={fieldId("origin")}>
                  Origin station <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <MapPin
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    strokeWidth={1.8}
                  />
                  <Input
                    id={fieldId("origin")}
                    value={values.origin}
                    onChange={(event) =>
                      updateField("origin", event.target.value)
                    }
                    placeholder="Dhaka"
                    autoComplete="off"
                    aria-invalid={Boolean(errors.origin) || undefined}
                    aria-describedby={describedBy("origin")}
                    className="h-10 pl-9"
                  />
                </div>
                <FieldError error={errors.origin} id={errorId("origin")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor={fieldId("destination")}>
                  Destination station{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <MapPin
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    strokeWidth={1.8}
                  />
                  <Input
                    id={fieldId("destination")}
                    value={values.destination}
                    onChange={(event) =>
                      updateField("destination", event.target.value)
                    }
                    placeholder="Chattogram"
                    autoComplete="off"
                    aria-invalid={Boolean(errors.destination) || undefined}
                    aria-describedby={describedBy("destination")}
                    className="h-10 pl-9"
                  />
                </div>
                <FieldError
                  error={errors.destination}
                  id={errorId("destination")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={fieldId("departureTime")}>
                  Departure time <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Clock
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    strokeWidth={1.8}
                  />
                  <Input
                    id={fieldId("departureTime")}
                    type="time"
                    value={values.departureTime}
                    onChange={(event) =>
                      updateField("departureTime", event.target.value)
                    }
                    aria-invalid={Boolean(errors.departureTime) || undefined}
                    aria-describedby={describedBy("departureTime")}
                    className="h-10 pl-9"
                  />
                </div>
                <FieldError
                  error={errors.departureTime}
                  id={errorId("departureTime")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={fieldId("arrivalTime")}>
                  Arrival time <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Clock
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    strokeWidth={1.8}
                  />
                  <Input
                    id={fieldId("arrivalTime")}
                    type="time"
                    value={values.arrivalTime}
                    onChange={(event) =>
                      updateField("arrivalTime", event.target.value)
                    }
                    aria-invalid={Boolean(errors.arrivalTime) || undefined}
                    aria-describedby={describedBy("arrivalTime")}
                    className="h-10 pl-9"
                  />
                </div>
                <FieldError
                  error={errors.arrivalTime}
                  id={errorId("arrivalTime")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={fieldId("fare")}>
                  Fare (BDT) <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Banknote
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    strokeWidth={1.8}
                  />
                  <Input
                    id={fieldId("fare")}
                    type="number"
                    inputMode="decimal"
                    min="1"
                    step="0.01"
                    value={values.fare}
                    onChange={(event) =>
                      updateField("fare", event.target.value)
                    }
                    placeholder="450"
                    aria-invalid={Boolean(errors.fare) || undefined}
                    aria-describedby={describedBy("fare")}
                    className="h-10 pl-9"
                  />
                </div>
                <FieldError error={errors.fare} id={errorId("fare")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor={capacityId}>Capacity</Label>
                <div className="relative">
                  <Ticket
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    strokeWidth={1.8}
                  />
                  <Input
                    id={capacityId}
                    value={FIXED_CAPACITY}
                    readOnly
                    disabled
                    className="h-10 pl-9"
                  />
                </div>
                <p className="text-xs leading-5 text-muted-foreground">
                  Fixed at {FIXED_CAPACITY} seats. Capacity changes are rejected
                  by the product rules.
                </p>
              </div>
            </div>

            <Separator className="my-6" />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs leading-5 text-muted-foreground">
                Fields marked <span className="text-destructive">*</span> are
                required.
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleReset}
                  className="h-10 px-4 text-[13px] font-semibold"
                >
                  <RotateCcw
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={1.8}
                  />
                  Clear
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="h-10 px-5 text-[13px] font-semibold"
                >
                  {isSaving ? (
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-4 animate-spin"
                      strokeWidth={1.8}
                    />
                  ) : (
                    <TrainFront
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={1.8}
                    />
                  )}
                  {isSaving ? "Saving…" : "Save train"}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {submitted ? (
        <Card className="mt-6 max-w-3xl gap-0 border-t-[3px] border-t-signal py-0">
          <CardHeader className="border-b border-border px-5 py-4 sm:px-7">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-full bg-signal/10 text-signal-strong">
                <Check
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={2.4}
                />
              </span>
              <div>
                <CardTitle className="font-heading text-lg font-extrabold tracking-[-0.03em]">
                  Train saved
                </CardTitle>
                <CardDescription className="mt-0.5 text-[13px]">
                  Saved to the database
                  {submitted.createdByName
                    ? ` by ${submitted.createdByName}`
                    : ""}
                  .
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-5 py-5 sm:px-7">
            <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
              <SummaryItem label="Train">
                {submitted.name}
                <span className="ml-2 text-muted-foreground">
                  #{submitted.number}
                </span>
              </SummaryItem>

              <SummaryItem label="Capacity">{FIXED_CAPACITY} seats</SummaryItem>

              <SummaryItem label="Route">
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  {submitted.origin}
                  <ArrowRight
                    aria-hidden="true"
                    className="size-3.5 text-signal-strong"
                    strokeWidth={2}
                  />
                  {submitted.destination}
                </span>
              </SummaryItem>

              <SummaryItem label="Fare">
                {formatFare(submitted.fare.amountMinor)}
              </SummaryItem>

              <SummaryItem label="Departure">
                {submitted.departureTime} (Bangladesh time)
              </SummaryItem>

              <SummaryItem label="Arrival">
                {submitted.arrivalTime} (Bangladesh time)
              </SummaryItem>
            </dl>

            <div className="mt-6">
              <Button
                render={<Link href="/dashboard/trains" />}
                nativeButton={false}
                variant="outline"
                className="h-10 px-4 text-[13px] font-semibold"
              >
                <ArrowLeft
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={2}
                />
                Back to trains
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}

function FieldError({ error, id }: { error?: string; id: string }) {
  if (!error) {
    return null
  }

  return (
    <p
      id={id}
      role="alert"
      className="flex items-center gap-1.5 text-xs text-destructive"
    >
      <CircleAlert aria-hidden="true" className="size-3.5" strokeWidth={2} />
      {error}
    </p>
  )
}

function SummaryItem({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <dt className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-1.5 text-sm font-medium text-foreground">{children}</dd>
    </div>
  )
}

export { TrainForm }
