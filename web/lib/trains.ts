export type TrainFare = {
  amountMinor: number
  currency: "BDT"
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

function normalizeTrain(value: unknown): ManagedTrain | null {
  if (!value || typeof value !== "object") {
    return null
  }

  const train = value as Record<string, unknown>
  const id = train.id ?? train._id

  if (typeof id !== "string" || !id) {
    return null
  }

  const rawFare =
    train.fare && typeof train.fare === "object"
      ? (train.fare as Record<string, unknown>)
      : {}
  const amountMinor = Number(rawFare.amountMinor)

  const toIso = (input: unknown) =>
    typeof input === "string" || input instanceof Date
      ? new Date(input).toISOString()
      : null

  return {
    id,
    name: typeof train.name === "string" ? train.name : "",
    number: typeof train.number === "string" ? train.number : "",
    origin: typeof train.origin === "string" ? train.origin : "",
    destination: typeof train.destination === "string" ? train.destination : "",
    departureTime:
      typeof train.departureTime === "string" ? train.departureTime : "",
    arrivalTime: typeof train.arrivalTime === "string" ? train.arrivalTime : "",
    timezone: typeof train.timezone === "string" ? train.timezone : "",
    fare: {
      amountMinor: Number.isFinite(amountMinor) ? amountMinor : 0,
      currency: "BDT",
    },
    capacity: typeof train.capacity === "number" ? train.capacity : 100,
    confirmedCount:
      typeof train.confirmedCount === "number" ? train.confirmedCount : 0,
    createdBy: typeof train.createdBy === "string" ? train.createdBy : null,
    createdByName:
      typeof train.createdByName === "string" ? train.createdByName : null,
    createdByEmail:
      typeof train.createdByEmail === "string" ? train.createdByEmail : null,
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

export { createTrain, listTrains }
