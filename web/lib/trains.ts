export type TrainFare = {
  amountMinor: number
  currency: "BDT"
}

export type TrainTicketClass = {
  id: string
  name: string
  fareAmountMinor: number
  currency: "BDT"
  availableSeats: number | null
}

export type ManagedTrain = {
  id: string
  name: string
  number: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  timezone: string
  fare: TrainFare
  capacity: number
  confirmedCount: number
  offDay: string | null
  journeyType: string | null
  ticketClasses: TrainTicketClass[]
  createdBy: string | null
  createdByName: string | null
  createdByEmail: string | null
  createdAt: string | null
  updatedAt: string | null
}

export type CreateTrainInput = {
  name: string
  number: string
  origin: string
  destination: string
  departureTime: string
  arrivalTime: string
  fare: TrainFare
}

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"

type ApiErrorBody = {
  error?: { message?: string; code?: string } | string
  message?: string
}

async function readErrorMessage(response: Response) {
  let body: ApiErrorBody = {}

  try {
    body = (await response.json()) as ApiErrorBody
  } catch {
    return `Request failed (${response.status}).`
  }

  if (typeof body.error === "string") {
    return body.error
  }

  return (
    body.error?.message ??
    body.message ??
    `Request failed (${response.status}).`
  )
}

function toIso(input: unknown) {
  return typeof input === "string" || input instanceof Date
    ? new Date(input).toISOString()
    : null
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function readString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null
}

function readNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null
}

function normalizeTicketClasses(
  train: Record<string, unknown>,
  fareAmountMinor: number,
  overallAvailableSeats: number | null
): TrainTicketClass[] {
  const raw =
    (Array.isArray(train.ticketClasses) && train.ticketClasses) ||
    (Array.isArray(train.classes) && train.classes) ||
    (Array.isArray(train.seatClasses) && train.seatClasses) ||
    (Array.isArray(train.fares) && train.fares) ||
    null

  if (raw) {
    const mapped = raw
      .map((item, index): TrainTicketClass | null => {
        const record = asRecord(item)
        if (!record) return null

        const name =
          readString(record.name) ??
          readString(record.className) ??
          readString(record.ticketClass) ??
          readString(record.label)
        if (!name) return null

        const fareRecord = asRecord(record.fare)
        const amountMinor =
          readNumber(record.fareAmountMinor) ??
          readNumber(record.amountMinor) ??
          readNumber(record.priceMinor) ??
          readNumber(record.price) ??
          readNumber(fareRecord?.amountMinor) ??
          fareAmountMinor

        const availableSeats =
          readNumber(record.availableSeats) ??
          readNumber(record.remainingSeats) ??
          readNumber(record.seatsAvailable) ??
          readNumber(record.available) ??
          null

        const id =
          readString(record.id) ??
          readString(record._id) ??
          `${name}-${index}`

        return {
          id,
          name,
          fareAmountMinor: amountMinor,
          currency: "BDT",
          availableSeats,
        }
      })
      .filter((item): item is TrainTicketClass => item !== null)

    if (mapped.length > 0) return mapped
  }

  // Fallback derived from real API fields (fare + capacity/confirmedCount).
  return [
    {
      id: "default",
      name: readString(train.fareClassName) ?? "Standard",
      fareAmountMinor,
      currency: "BDT",
      availableSeats: overallAvailableSeats,
    },
  ]
}

function normalizeTrain(value: unknown): ManagedTrain | null {
  if (!value || typeof value !== "object") {
    return null
  }

  const train = value as Record<string, unknown>
  const id = train.id ?? train._id

  if (typeof id !== "string" || !id) {
    return null
  }

  const rawFare = asRecord(train.fare) ?? {}
  const amountMinor = readNumber(rawFare.amountMinor) ?? 0
  const capacity = readNumber(train.capacity) ?? 100
  const confirmedCount = readNumber(train.confirmedCount) ?? 0
  const overallAvailableSeats = Math.max(0, capacity - confirmedCount)

  const offDay =
    readString(train.offDay) ??
    (Array.isArray(train.offDays)
      ? train.offDays.filter((d): d is string => typeof d === "string").join(", ") || null
      : null)

  return {
    id,
    name: readString(train.name) ?? "",
    number: readString(train.number) ?? "",
    origin: readString(train.origin) ?? "",
    destination: readString(train.destination) ?? "",
    departureTime: readString(train.departureTime) ?? "",
    arrivalTime: readString(train.arrivalTime) ?? "",
    timezone: readString(train.timezone) ?? "",
    fare: {
      amountMinor,
      currency: "BDT",
    },
    capacity,
    confirmedCount,
    offDay,
    journeyType:
      readString(train.journeyType) ??
      readString(train.tripType) ??
      readString(train.routeType) ??
      null,
    ticketClasses: normalizeTicketClasses(train, amountMinor, overallAvailableSeats),
    createdBy: readString(train.createdBy),
    createdByName: readString(train.createdByName),
    createdByEmail: readString(train.createdByEmail),
    createdAt: toIso(train.createdAt),
    updatedAt: toIso(train.updatedAt),
  }
}

async function createTrain(input: CreateTrainInput): Promise<ManagedTrain> {
  const response = await fetch(`${apiUrl}/api/v1/trains`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }

  const payload = (await response.json()) as Record<string, unknown>
  const candidate =
    payload.data && typeof payload.data === "object" ? payload.data : payload
  const train = normalizeTrain(candidate)

  if (!train) {
    throw new Error("The server returned an unexpected train record.")
  }

  return train
}

export type TrainSearchFilters = {
  from?: string
  to?: string
  date?: string
  passengers?: number
}

async function listTrains(filters: TrainSearchFilters = {}): Promise<ManagedTrain[]> {
  const params = new URLSearchParams()

  if (filters.from?.trim()) params.set("from", filters.from.trim())
  if (filters.to?.trim()) params.set("to", filters.to.trim())
  if (filters.date?.trim()) params.set("date", filters.date.trim())
  if (
    typeof filters.passengers === "number" &&
    Number.isFinite(filters.passengers) &&
    filters.passengers > 0
  ) {
    params.set("passengers", String(Math.floor(filters.passengers)))
  }

  const query = params.toString()
  const response = await fetch(
    `${apiUrl}/api/v1/trains${query ? `?${query}` : ""}`,
    {
      credentials: "include",
      cache: "no-store",
    }
  )

  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }

  const payload = (await response.json()) as Record<string, unknown>
  const rows = Array.isArray(payload.data) ? payload.data : []

  return rows
    .map(normalizeTrain)
    .filter((train): train is ManagedTrain => train !== null)
}

async function getTrain(trainId: string): Promise<ManagedTrain> {
  const response = await fetch(
    `${apiUrl}/api/v1/trains/${encodeURIComponent(trainId)}`,
    {
      credentials: "include",
      cache: "no-store",
    }
  )

  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }

  const payload = (await response.json()) as Record<string, unknown>
  const candidate =
    payload.data && typeof payload.data === "object" ? payload.data : payload
  const train = normalizeTrain(candidate)

  if (!train) {
    throw new Error("The server returned an unexpected train record.")
  }

  return train
}

export { createTrain, getTrain, listTrains }
