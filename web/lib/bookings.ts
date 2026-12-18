export type CreateBookingInput = {
  trainId: string
  quantity: number
  passengerNames: string[]
}

export type CreatedBooking = {
  id: string
  status: string
}

export type BookingTicket = {
  passengerName: string
}

export type BookingMoney = {
  amountMinor: number
  currency: "BDT"
}

export type BookingDetail = {
  id: string
  userId: string
  trainId: string
  status: string
  quantity: number
  tickets: BookingTicket[]
  bookingReference: string | null
  totalPaid: BookingMoney | null
  refundNotice: { code: string; message: string } | null
  confirmedAt: string | null
  createdAt: string | null
  updatedAt: string | null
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

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function readString(value: unknown): string | null {
  return typeof value === "string" && value ? value : null
}

function toIso(value: unknown) {
  if (typeof value !== "string" && !(value instanceof Date)) return null

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function normalizeMoney(value: unknown): BookingMoney | null {
  const record = asRecord(value)
  if (!record) return null

  const amountMinor = record.amountMinor
  if (typeof amountMinor !== "number" || !Number.isFinite(amountMinor)) {
    return null
  }

  return { amountMinor, currency: "BDT" }
}

function normalizeTickets(value: unknown): BookingTicket[] {
  if (!Array.isArray(value)) return []

  return value.flatMap((ticket): BookingTicket[] => {
    const record = asRecord(ticket)
    const passengerName = readString(record?.passengerName)
    return passengerName ? [{ passengerName }] : []
  })
}

function normalizeRefundNotice(
  value: unknown
): { code: string; message: string } | null {
  const record = asRecord(value)
  const code = readString(record?.code)
  const message = readString(record?.message)
  return code && message ? { code, message } : null
}

function normalizeBookingDetail(value: unknown): BookingDetail | null {
  const record = asRecord(value)
  if (!record) return null

  const id = readString(record.id ?? record._id ?? record.bookingId)
  const trainId = readString(record.trainId)
  if (!id || !trainId) return null

  const tickets = normalizeTickets(record.tickets)
  const quantity =
    typeof record.quantity === "number" && Number.isFinite(record.quantity)
      ? record.quantity
      : tickets.length

  return {
    id,
    userId: readString(record.userId) ?? "",
    trainId,
    status: readString(record.status) ?? "PENDING_PAYMENT",
    quantity,
    tickets,
    bookingReference: readString(record.bookingReference),
    totalPaid: normalizeMoney(record.totalPaid),
    refundNotice: normalizeRefundNotice(record.refundNotice),
    confirmedAt: toIso(record.confirmedAt),
    createdAt: toIso(record.createdAt),
    updatedAt: toIso(record.updatedAt),
  }
}

function readBookingCandidate(payload: unknown) {
  const body = asRecord(payload)
  return body?.data ?? body?.booking ?? payload
}

async function createBooking(
  input: CreateBookingInput
): Promise<CreatedBooking> {
  const response = await fetch(`${apiUrl}/api/v1/bookings`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }

  const booking = normalizeBookingDetail(
    readBookingCandidate(await response.json())
  )

  if (!booking) {
    throw new Error("The server returned an unexpected booking record.")
  }

  return { id: booking.id, status: booking.status }
}

function normalizeBookingList(payload: unknown): BookingDetail[] {
  const body = asRecord(payload)
  const rows = Array.isArray(body?.data)
    ? body.data
    : Array.isArray(payload)
      ? payload
      : []

  return rows
    .map(normalizeBookingDetail)
    .filter((booking): booking is BookingDetail => booking !== null)
}

async function listBookings(cookieHeader?: string): Promise<BookingDetail[]> {
  const headers: HeadersInit = cookieHeader ? { cookie: cookieHeader } : {}

  const response = await fetch(`${apiUrl}/api/v1/bookings`, {
    credentials: "include",
    cache: "no-store",
    headers,
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }

  return normalizeBookingList(await response.json())
}

async function listTrainBookings(trainId: string): Promise<BookingDetail[]> {
  const response = await fetch(
    `${apiUrl}/api/v1/bookings/train/${encodeURIComponent(trainId)}`,
    {
      credentials: "include",
      cache: "no-store",
    }
  )

  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }

  return normalizeBookingList(await response.json())
}

async function getBooking(bookingId: string): Promise<BookingDetail> {
  const response = await fetch(
    `${apiUrl}/api/v1/bookings/${encodeURIComponent(bookingId)}`,
    {
      credentials: "include",
      cache: "no-store",
    }
  )

  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }

  const booking = normalizeBookingDetail(
    readBookingCandidate(await response.json())
  )

  if (!booking) {
    throw new Error("The server returned an unexpected booking record.")
  }

  return booking
}

export { createBooking, getBooking, listBookings, listTrainBookings }
