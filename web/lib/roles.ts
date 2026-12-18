export const userRoles = ["PASSENGER", "OPERATOR", "ADMIN"] as const

export type UserRole = (typeof userRoles)[number]

export const roleLabels: Record<UserRole, string> = {
  PASSENGER: "Passenger",
  OPERATOR: "Operator",
  ADMIN: "Admin",
}

export const roleDescriptions: Record<UserRole, string> = {
  PASSENGER: "Books and views their own tickets.",
  OPERATOR: "Manages trains and views all bookings.",
  ADMIN: "Manages users, roles, trains, and bookings.",
}

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && userRoles.includes(value as UserRole)
}

export function displayRole(value?: string | null): UserRole {
  return isUserRole(value) ? value : "PASSENGER"
}

/**
 * Dashboard routes each role may open.
 * `/dashboard` must stay exact; the others also cover nested routes.
 */
export const roleDashboardPaths: Record<UserRole, readonly string[]> = {
  PASSENGER: ["/dashboard", "/dashboard/bookings", "/dashboard/chat"],
  OPERATOR: [
    "/dashboard",
    "/dashboard/bookings",
    "/dashboard/manage-bookings",
    "/dashboard/trains",
    "/dashboard/chat",
  ],
  ADMIN: [
    "/dashboard",
    "/dashboard/bookings",
    "/dashboard/manage-bookings",
    "/dashboard/trains",
    "/dashboard/users",
    "/dashboard/chat",
  ],
}

export function canAccessDashboardPath(
  role: string | null | undefined,
  pathname: string
) {
  return roleDashboardPaths[displayRole(role)].some((path) => {
    if (path === "/dashboard") {
      return pathname === path
    }

    return pathname === path || pathname.startsWith(`${path}/`)
  })
}
