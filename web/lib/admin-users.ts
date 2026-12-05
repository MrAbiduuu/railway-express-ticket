import { displayRole, isUserRole, type UserRole } from "@/lib/roles"

export type ManagedUser = {
  id: string
  name: string
  email: string
  emailVerified: boolean
  image: string | null
  role: UserRole
  createdAt: string | null
}

const apiUrl =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"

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

function normalizeUser(value: unknown): ManagedUser | null {
  if (!value || typeof value !== "object") {
    return null
  }

  const user = value as Record<string, unknown>
  const id = user.id ?? user._id ?? user.userId

  if (typeof id !== "string" || !id) {
    return null
  }

  const createdAt =
    typeof user.createdAt === "string" || user.createdAt instanceof Date
      ? new Date(user.createdAt).toISOString()
      : null

  return {
    id,
    name: typeof user.name === "string" ? user.name : "Unnamed user",
    email: typeof user.email === "string" ? user.email : "",
    emailVerified: Boolean(user.emailVerified),
    image: typeof user.image === "string" ? user.image : null,
    role: displayRole(
      typeof user.role === "string" ? user.role : undefined
    ),
    createdAt,
  }
}

function extractUsers(payload: unknown): unknown[] {
  if (Array.isArray(payload)) {
    return payload
  }

  if (!payload || typeof payload !== "object") {
    return []
  }

  const body = payload as Record<string, unknown>

  if (Array.isArray(body.data)) {
    return body.data
  }

  if (Array.isArray(body.users)) {
    return body.users
  }

  return []
}

async function listManagedUsers(): Promise<ManagedUser[]> {
  const response = await fetch(`${apiUrl}/api/v1/admin/users`, {
    credentials: "include",
    cache: "no-store",
  })

  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }

  return extractUsers(await response.json())
    .map(normalizeUser)
    .filter((user): user is ManagedUser => user !== null)
}

async function updateManagedUserRole(
  userId: string,
  role: UserRole
): Promise<ManagedUser> {
  const response = await fetch(
    `${apiUrl}/api/v1/admin/users/${encodeURIComponent(userId)}/role`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    }
  )

  if (!response.ok) {
    throw new Error(await readErrorMessage(response))
  }

  const payload = (await response.json()) as Record<string, unknown>
  const candidate =
    payload.data && typeof payload.data === "object" ? payload.data : payload
  const user = normalizeUser(candidate)

  if (!user) {
    throw new Error("The server returned an unexpected user record.")
  }

  return { ...user, role: isUserRole(role) ? role : user.role }
}

export { listManagedUsers, updateManagedUserRole }
