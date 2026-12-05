"use client"

import { useEffect, useMemo, useState } from "react"
import {
  Check,
  CircleAlert,
  LoaderCircle,
  RefreshCw,
  Search,
  Shield,
  UserRound,
} from "lucide-react"
import { cn } from "cn"

import { UserAvatar } from "@/components/user-avatar"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  listManagedUsers,
  updateManagedUserRole,
  type ManagedUser,
} from "@/lib/admin-users"
import { authClient } from "@/lib/auth-client"
import {
  displayRole,
  roleDescriptions,
  roleLabels,
  userRoles,
  type UserRole,
} from "@/lib/roles"

type Notice = {
  tone: "success" | "error"
  message: string
}

const roleStyles: Record<UserRole, string> = {
  PASSENGER: "border-border bg-background text-track-strong",
  OPERATOR: "border-[#eadfbe] bg-[#f3efe6] text-[#7a5a12]",
  ADMIN: "border-signal/20 bg-signal/10 text-signal-strong",
}

const roleOptions = userRoles.map((role) => ({
  value: role,
  label: roleLabels[role],
}))

function formatDate(value: string | null) {
  if (!value) {
    return "—"
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return "—"
  }

  return new Intl.DateTimeFormat("en-BD", { dateStyle: "medium" }).format(date)
}

function matchesQuery(user: ManagedUser, query: string) {
  const haystack = `${user.name} ${user.email} ${user.role}`.toLowerCase()
  return haystack.includes(query.toLowerCase())
}

function UserRoleManager() {
  const { data: session, refetch } = authClient.useSession()
  const currentUserId = session?.user?.id

  const [users, setUsers] = useState<ManagedUser[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [query, setQuery] = useState("")
  const [notice, setNotice] = useState<Notice | null>(null)
  const [savingUserId, setSavingUserId] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function loadUsers() {
      setIsLoading(true)
      setLoadError("")

      try {
        const nextUsers = await listManagedUsers()
        if (!active) return
        setUsers(nextUsers)
      } catch (error) {
        if (!active) return
        setLoadError(
          error instanceof Error
            ? error.message
            : "Couldn't load users. Please try again."
        )
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void loadUsers()

    return () => {
      active = false
    }
  }, [])

  const filteredUsers = useMemo(() => {
    const trimmed = query.trim()

    if (!trimmed) {
      return users
    }

    return users.filter((user) => matchesQuery(user, trimmed))
  }, [users, query])

  const counts = useMemo(() => {
    return users.reduce<Record<UserRole, number>>(
      (acc, user) => {
        acc[user.role] += 1
        return acc
      },
      { PASSENGER: 0, OPERATOR: 0, ADMIN: 0 }
    )
  }, [users])

  async function reloadUsers() {
    setIsLoading(true)
    setLoadError("")

    try {
      const nextUsers = await listManagedUsers()
      setUsers(nextUsers)
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Couldn't load users. Please try again."
      )
    } finally {
      setIsLoading(false)
    }
  }

  async function handleRoleChange(user: ManagedUser, nextRole: UserRole) {
    if (user.role === nextRole || savingUserId) {
      return
    }

    setSavingUserId(user.id)
    setNotice(null)

    try {
      const updated = await updateManagedUserRole(user.id, nextRole)
      setUsers((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      )
      setNotice({
        tone: "success",
        message: `${updated.name} is now ${roleLabels[nextRole].toLowerCase()}.`,
      })

      if (updated.id === currentUserId) {
        void refetch()
      }
    } catch (error) {
      setNotice({
        tone: "error",
        message:
          error instanceof Error
            ? error.message
            : "Couldn't update the role. Please try again.",
      })
    } finally {
      setSavingUserId(null)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-signal-strong uppercase">
            Admin setup
          </p>
          <h1 className="mt-3 font-heading text-[clamp(2rem,4.5vw,3rem)] leading-[1] font-extrabold tracking-[-0.05em] text-foreground">
            Users &amp; roles
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">
            Assign the right access to each account. Only administrators can
            open this page or use the user-management API.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => void reloadUsers()}
          disabled={isLoading}
          className="h-10 px-4 text-[13px] font-semibold"
        >
          <RefreshCw
            aria-hidden="true"
            className={cn("size-4", isLoading && "animate-spin")}
            strokeWidth={1.8}
          />
          Refresh
        </Button>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {userRoles.map((role) => (
          <Card key={role} size="sm" className="gap-2">
            <CardHeader>
              <CardDescription className="text-[11px] font-semibold tracking-[0.14em] uppercase">
                {roleLabels[role]}s
              </CardDescription>
              <CardTitle className="font-heading text-3xl font-extrabold tracking-[-0.04em]">
                {counts[role]}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs leading-5 text-muted-foreground">
              {roleDescriptions[role]}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-6 gap-0 py-0">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
          <div>
            <CardTitle className="font-heading text-lg font-extrabold tracking-[-0.03em]">
              All users
            </CardTitle>
            <CardDescription className="mt-1 text-[13px]">
              Changes are saved immediately.
            </CardDescription>
          </div>

          <label
            htmlFor="user-search"
            className="relative block w-full max-w-xs"
          >
            <span className="sr-only">Search users</span>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.8}
            />
            <Input
              id="user-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name or email"
              className="h-10 bg-background/40 pl-9 text-[13px]"
            />
          </label>
        </CardHeader>

        {notice ? (
          <Alert
            role={notice.tone === "error" ? "alert" : "status"}
            className={cn(
              "rounded-none border-x-0 border-t-0 border-b px-5 py-3 sm:px-6",
              notice.tone === "error"
                ? "border-destructive/15 bg-destructive/5 text-destructive"
                : "border-signal/15 bg-signal/5 text-signal-strong"
            )}
          >
            {notice.tone === "error" ? (
              <CircleAlert aria-hidden="true" strokeWidth={2} />
            ) : (
              <Check aria-hidden="true" strokeWidth={2} />
            )}
            <AlertDescription className="text-[13px] leading-6 text-current">
              {notice.message}
            </AlertDescription>
          </Alert>
        ) : null}

        {loadError ? (
          <div className="space-y-3 px-5 py-10 sm:px-6">
            <Alert variant="destructive" className="max-w-md">
              <CircleAlert aria-hidden="true" strokeWidth={2} />
              <AlertDescription>{loadError}</AlertDescription>
            </Alert>
            <Button
              type="button"
              size="sm"
              onClick={() => void reloadUsers()}
              className="font-semibold"
            >
              Try again
            </Button>
          </div>
        ) : isLoading ? (
          <div className="space-y-3 px-5 py-6 sm:px-6" aria-busy="true">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-16 rounded-md" />
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="px-5 py-12 text-center sm:px-6">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <UserRound
                aria-hidden="true"
                className="size-5"
                strokeWidth={1.8}
              />
            </div>
            <p className="mt-4 text-sm font-medium text-foreground">
              No users found
            </p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Try a different name, email, or role.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="px-5 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase sm:px-6">
                  User
                </TableHead>
                <TableHead className="px-4 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase">
                  Role
                </TableHead>
                <TableHead className="px-4 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase">
                  Joined
                </TableHead>
                <TableHead className="px-5 py-3 text-[11px] font-semibold tracking-[0.14em] uppercase sm:px-6">
                  Access
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => {
                const isCurrentUser = user.id === currentUserId
                const isSaving = savingUserId === user.id

                return (
                  <TableRow key={user.id} className="align-middle">
                    <TableCell className="px-5 py-4 sm:px-6">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          user={user}
                          size={40}
                          className="border-border bg-background"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {user.name}
                            </p>
                            {isCurrentUser ? (
                              <Badge
                                variant="secondary"
                                className="h-4 px-1.5 text-[10px] font-semibold tracking-[0.08em] text-muted-foreground uppercase"
                              >
                                You
                              </Badge>
                            ) : null}
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {user.email || "No email"}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-4">
                      <Badge
                        variant="outline"
                        className={cn(
                          "gap-1.5 px-2 py-1 text-[10.5px] font-semibold tracking-[0.1em] uppercase",
                          roleStyles[user.role]
                        )}
                      >
                        <Shield
                          aria-hidden="true"
                          className="size-3"
                          strokeWidth={2}
                        />
                        {roleLabels[user.role]}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 py-4 text-[13px] text-muted-foreground">
                      {formatDate(user.createdAt)}
                    </TableCell>
                    <TableCell className="px-5 py-4 sm:px-6">
                      <div className="flex items-center gap-3">
                        <Select
                          value={user.role}
                          items={roleOptions}
                          disabled={isSaving}
                          onValueChange={(value) => {
                            if (value) {
                              void handleRoleChange(user, displayRole(value))
                            }
                          }}
                        >
                          <SelectTrigger
                            aria-label={`Role for ${user.name}`}
                            className="h-10 min-w-[160px] bg-card text-[13px] font-medium"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {userRoles.map((role) => (
                              <SelectItem key={role} value={role}>
                                {roleLabels[role]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {isSaving ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <LoaderCircle
                              aria-hidden="true"
                              className="size-3.5 animate-spin"
                              strokeWidth={2}
                            />
                            Saving
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      <p className="mt-4 text-xs leading-6 text-muted-foreground">
        Only administrators can view this page or change roles. Role changes are
        saved immediately.
      </p>
    </div>
  )
}

export { UserRoleManager }
