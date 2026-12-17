"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CircleCheck,
  Pencil,
  ShieldCheck,
  Ticket,
  TrainFront,
  Users,
} from "lucide-react"

import { ProfileEditDialog } from "@/components/dashboard/profile-edit-dialog"
import { RecentBookingsCard } from "@/components/dashboard/recent-bookings"
import { TrainBookingsOverview } from "@/components/dashboard/train-bookings-overview"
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
import { Skeleton } from "@/components/ui/skeleton"
import { authClient } from "@/lib/auth-client"
import { canAccessDashboardPath, displayRole, roleLabels } from "@/lib/roles"

const quickLinks = [
  {
    href: "/dashboard/users",
    title: "Users & roles",
    description: "Admin only. Set who can manage trains and view all bookings.",
    icon: Users,
  },
  {
    href: "/dashboard/bookings",
    title: "Bookings",
    description:
      "Your tickets and trip history, with all booking records for staff.",
    icon: Ticket,
  },
  {
    href: "/dashboard/trains",
    title: "Trains",
    description:
      "Staff page for train management. Schedule and fare tools will be added here.",
    icon: TrainFront,
  },
] as const

function DashboardOverview() {
  const { data: session } = authClient.useSession()
  const user = session?.user
  const [isEditing, setIsEditing] = useState(false)
  const [savedNotice, setSavedNotice] = useState("")

  useEffect(() => {
    if (!savedNotice) {
      return
    }

    const timeout = window.setTimeout(() => setSavedNotice(""), 4000)
    return () => window.clearTimeout(timeout)
  }, [savedNotice])

  const currentRole = displayRole(user?.role)
  const role = roleLabels[currentRole]
  const visibleQuickLinks = quickLinks.filter((item) =>
    canAccessDashboardPath(currentRole, item.href)
  )
  const firstName = user?.name.trim().split(/\s+/)[0] ?? "there"
  const memberSince = user?.createdAt
    ? new Intl.DateTimeFormat("en-BD", { dateStyle: "medium" }).format(
        new Date(user.createdAt)
      )
    : "—"

  if (!user) {
    return (
      <div aria-busy="true" aria-label="Loading dashboard">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="mt-4 h-11 w-full max-w-md" />
        <Skeleton className="mt-3 h-4 w-full max-w-sm" />
        <div className="mt-10 grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
          <Skeleton className="h-72 rounded-lg" />
          <Skeleton className="h-72 rounded-lg" />
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-signal-strong uppercase">
            {role} dashboard
          </p>
          <h1 className="mt-3 font-heading text-[clamp(2rem,4.8vw,3.4rem)] leading-[0.98] font-extrabold tracking-[-0.055em] text-foreground">
            Welcome back,{" "}
            <span className="text-signal-strong">{firstName}</span>.
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">
            This dashboard is the home for your account, bookings, and the tools
            available to your role.
          </p>
        </div>

        <Button
          size="lg"
          nativeButton={false}
          render={<Link href="/#search" />}
          className="group h-11 px-5 text-[13.5px] font-semibold"
        >
          Find a train
          <ArrowRight
            aria-hidden="true"
            className="size-4 text-signal transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transition-none"
            strokeWidth={2}
          />
        </Button>
      </div>

      <div className="mt-8 grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <Card
          aria-labelledby="account-details-heading"
          className="gap-0 border-t-[3px] border-t-signal py-0"
        >
          <CardHeader className="flex flex-row flex-wrap items-center gap-4 border-b border-border px-5 py-5 sm:px-7">
            <span className="[&_img]:border-border [&_img]:bg-background">
              <UserAvatar user={user} size={56} />
            </span>
            <div className="min-w-0 flex-1">
              <CardTitle
                id="account-details-heading"
                className="truncate font-heading text-xl font-extrabold tracking-[-0.03em]"
              >
                {user.name}
              </CardTitle>
              <CardDescription className="truncate text-[13.5px]">
                {user.email}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant="ghost"
                className="gap-1.5 bg-signal/10 px-2 py-1 text-[10.5px] font-semibold tracking-[0.12em] text-signal-strong uppercase"
              >
                <ShieldCheck
                  aria-hidden="true"
                  className="size-3.5"
                  strokeWidth={2}
                />
                {role}
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(true)}
                className="h-8 px-2.5 text-[11.5px] font-semibold"
              >
                <Pencil
                  aria-hidden="true"
                  className="size-3.5"
                  strokeWidth={2}
                />
                Edit
              </Button>
            </div>
          </CardHeader>

          {savedNotice ? (
            <Alert
              role="status"
              className="rounded-none border-x-0 border-t-0 border-b border-signal/15 bg-signal/5 px-5 py-2.5 text-signal-strong sm:px-7"
            >
              <CircleCheck aria-hidden="true" strokeWidth={2} />
              <AlertDescription className="text-[12.5px] font-medium text-current">
                {savedNotice}
              </AlertDescription>
            </Alert>
          ) : null}

          <CardContent className="px-5 py-5 sm:px-7">
            <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
              <div>
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  <BadgeCheck
                    aria-hidden="true"
                    className="size-3.5"
                    strokeWidth={2}
                  />
                  Email status
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-foreground">
                  {user.emailVerified ? "Verified" : "Not verified"}
                </dd>
              </div>

              <div>
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  <CalendarDays
                    aria-hidden="true"
                    className="size-3.5"
                    strokeWidth={2}
                  />
                  Member since
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-foreground">
                  {memberSince}
                </dd>
              </div>

              <div className="sm:col-span-2">
                <dt className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Account role
                </dt>
                <dd className="mt-1.5 text-sm leading-6 text-track-strong">
                  You are signed in as a{" "}
                  <span className="font-semibold text-foreground">
                    {role.toLowerCase()}
                  </span>
                  . Role changes are handled from the Users &amp; roles page.
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card aria-labelledby="quick-links-heading" className="gap-0 py-0">
          <CardHeader className="px-5 pt-5 sm:px-6">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-signal-strong uppercase">
              Dashboard pages
            </p>
            <CardTitle
              id="quick-links-heading"
              className="mt-2 font-heading text-2xl font-extrabold tracking-[-0.04em]"
            >
              Start with the right area
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 py-5 sm:px-6">
            <div className="space-y-3">
              {visibleQuickLinks.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group block rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <Card
                      size="sm"
                      className="flex-row items-start gap-3 bg-background/40 px-4 transition-colors group-hover:bg-card group-hover:ring-signal/35"
                    >
                      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-sm bg-primary text-signal">
                        <Icon
                          aria-hidden="true"
                          className="size-4"
                          strokeWidth={1.8}
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-3">
                          <span className="text-sm font-semibold text-foreground">
                            {item.title}
                          </span>
                          <ArrowRight
                            aria-hidden="true"
                            className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-signal-strong motion-reduce:transition-none"
                            strokeWidth={2}
                          />
                        </span>
                        <span className="mt-1 block text-xs leading-6 text-muted-foreground">
                          {item.description}
                        </span>
                      </span>
                    </Card>
                  </Link>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <RecentBookingsCard userId={user.id} role={currentRole} />

      <TrainBookingsOverview role={currentRole} userId={user.id} />

      {isEditing ? (
        <ProfileEditDialog
          user={user}
          onDismiss={() => setIsEditing(false)}
          onSaved={() => setSavedNotice("Profile updated.")}
        />
      ) : null}
    </>
  )
}

export { DashboardOverview }
