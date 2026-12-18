import { cookies } from "next/headers"

import { listBookings, type BookingDetail } from "@/lib/bookings"

export type BookingPagination = {
  page: number
  pageSize: number
  total: number
  totalPages: number
  offset: number
  hasPreviousPage: boolean
  hasNextPage: boolean
}

export type LoadBookingsResult = {
  bookings: BookingDetail[]
  pagination: BookingPagination
}

export type BookingPaginationSearchParams = {
  page?: string | string[] | undefined
  pageSize?: string | string[] | undefined
}

const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 20

function firstValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value
}

function toPositiveInt(value: number | string | undefined, fallback: number) {
  const parsed = typeof value === "number" ? value : Number.parseInt(value ?? "", 10)
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback
}

export function parseBookingPaginationParams(
  searchParams: BookingPaginationSearchParams
) {
  return {
    page: toPositiveInt(firstValue(searchParams.page), DEFAULT_PAGE),
    pageSize: toPositiveInt(firstValue(searchParams.pageSize), DEFAULT_PAGE_SIZE),
  }
}

/**
 * Loads bookings and returns pagination metadata alongside the rows.
 *
 * Pagination is information-only for now: the API does not slice the result
 * yet, so every booking is still returned. The page/pageSize values are kept
 * in the returned metadata so the UI can start using them later.
 */
export async function loadBookings(
  page: number = DEFAULT_PAGE,
  pageSize: number = DEFAULT_PAGE_SIZE
): Promise<LoadBookingsResult> {
  const currentPage = toPositiveInt(page, DEFAULT_PAGE)
  const currentPageSize = toPositiveInt(pageSize, DEFAULT_PAGE_SIZE)

  const cookieStore = await cookies()
  const bookings = await listBookings(cookieStore.toString())

  const total = bookings.length
  const totalPages = Math.max(1, Math.ceil(total / currentPageSize))

  return {
    bookings,
    pagination: {
      page: currentPage,
      pageSize: currentPageSize,
      total,
      totalPages,
      offset: (currentPage - 1) * currentPageSize,
      hasPreviousPage: currentPage > 1,
      hasNextPage: currentPage < totalPages,
    },
  }
}
