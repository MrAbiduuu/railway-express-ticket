"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Pencil,
  ShieldCheck,
} from "lucide-react"

import { ProfileEditDialog } from "@/components/dashboard/profile-edit-dialog"
import { SiteHeader } from "@/components/site-header"
import { UserAvatar } from "@/components/user-avatar"
import { authClient } from "@/lib/auth-client"

const roleLabels: Record<string, string> = {
  PASSENGER: "Passenger",
  OPERATOR: "Operator",
  ADMIN: "Admin",
}

function DashboardView() {
  const router = useRouter()
  const { data: session, isPending, isRefetching } = authClient.useSession()
  const user = session?.user
  const [isEditing, setIsEditing] = useState(false)
  const [savedNotice, setSavedNotice] = useState("")

  useEffect(() => {
    if (!isPending && !isRefetching && !user) {
      router.replace("/sign-in")
    }
  }, [isPending, isRefetching, user, router])

  useEffect(() => {
    if (!savedNotice) {
      return
    }

    const timeout = window.setTimeout(() => setSavedNotice(""), 4000)

    return () => window.clearTimeout(timeout)
  }, [savedNotice])

  const role = user?.role ? (roleLabels[user.role] ?? "Passenger") : "Passenger"
  const firstName = user?.name.trim().split(/\s+/)[0] ?? "traveller"
  const memberSince = user?.createdAt
    ? new Intl.DateTimeFormat("en-BD", { dateStyle: "medium" }).format(
        new Date(user.createdAt)
      )
    : "—"

  return (
    <div className="min-h-svh bg-platform">
      <SiteHeader />

      <main
        id="main-content"
        className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8 lg:px-10 lg:py-16"
      >
        {!user ? (
          <div aria-busy="true" aria-label="Loading dashboard">
            <div className="h-3 w-32 animate-pulse rounded bg-line" />
            <div className="mt-4 h-11 w-full max-w-md animate-pulse rounded bg-line" />
            <div className="mt-3 h-4 w-full max-w-sm animate-pulse rounded bg-line/70" />
            <div className="mt-10 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
              <div className="h-72 animate-pulse rounded-[6px] border border-line bg-surface" />
              <div className="h-72 animate-pulse rounded-[6px] border border-line bg-surface" />
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.22em] text-signal-strong uppercase">
                  {role} dashboard
                </p>
                <h1 className="mt-3 font-heading text-[clamp(2.1rem,5vw,3.6rem)] leading-[0.98] font-extrabold tracking-[-0.055em] text-midnight">
                  Welcome back,{" "}
                  <span className="text-signal-strong">{firstName}</span>.
                </h1>
                <p className="mt-4 max-w-xl text-[15px] leading-7 text-track">
                  This is your account home. Booking history and staff tools
                  will appear here as those flows are built.
                </p>
              </div>

              <Link
                href="/#search"
                className="group inline-flex h-11 items-center gap-2 rounded-[3px] bg-midnight px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#1b3a4d] focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                Find a train
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 text-signal transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transition-none"
                  strokeWidth={2}
                />
              </Link>
            </div>

            <div className="mt-10 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
              <section
                aria-labelledby="account-details-heading"
                className="overflow-hidden rounded-[6px] border border-t-[3px] border-line border-t-signal bg-surface shadow-[0_24px_60px_-42px_rgba(20,43,59,0.55)]"
              >
                <div className="flex flex-wrap items-center gap-4 border-b border-line px-5 py-5 sm:px-7">
                  <span className="[&_img]:border-line [&_img]:bg-platform">
                    <UserAvatar user={user} size={56} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2
                      id="account-details-heading"
                      className="truncate font-heading text-xl font-extrabold tracking-[-0.03em] text-midnight"
                    >
                      {user.name}
                    </h2>
                    <p className="truncate text-[13.5px] text-track">
                      {user.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-[2px] bg-signal/10 px-2 py-1 text-[10.5px] font-semibold tracking-[0.12em] text-signal-strong uppercase">
                      <ShieldCheck
                        aria-hidden="true"
                        className="size-3.5"
                        strokeWidth={2}
                      />
                      {role}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-line bg-surface px-2.5 text-[11.5px] font-semibold text-midnight transition-colors hover:border-signal/50 hover:bg-platform focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none"
                    >
                      <Pencil
                        aria-hidden="true"
                        className="size-3.5"
                        strokeWidth={2}
                      />
                      Edit
                    </button>
                  </div>
                </div>

                {savedNotice ? (
                  <p
                    role="status"
                    className="border-b border-line bg-signal/5 px-5 py-2.5 text-[12.5px] font-medium text-signal-strong sm:px-7"
                  >
                    {savedNotice}
                  </p>
                ) : null}

                <dl className="grid gap-x-6 gap-y-5 px-5 py-5 sm:grid-cols-2 sm:px-7">
                  <div>
                    <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-track uppercase">
                      <BadgeCheck
                        aria-hidden="true"
                        className="size-3.5"
                        strokeWidth={2}
                      />
                      Email status
                    </dt>
                    <dd className="mt-1.5 text-[14px] font-medium text-midnight">
                      {user.emailVerified ? "Verified" : "Not verified"}
                    </dd>
                  </div>

                  <div>
                    <dt className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-track uppercase">
                      <CalendarDays
                        aria-hidden="true"
                        className="size-3.5"
                        strokeWidth={2}
                      />
                      Member since
                    </dt>
                    <dd className="mt-1.5 text-[14px] font-medium text-midnight">
                      {memberSince}
                    </dd>
                  </div>

                  <div className="sm:col-span-2">
                    <dt className="text-[11px] font-semibold tracking-[0.14em] text-track uppercase">
                      Account role
                    </dt>
                    <dd className="mt-1.5 text-[14px] leading-6 text-track-strong">
                      You are signed in as a{" "}
                      <span className="font-semibold text-midnight">
                        {role.toLowerCase()}
                      </span>
                      . Role changes are handled by an administrator.
                    </dd>
                  </div>
                </dl>
              </section>

              <section
                aria-labelledby="next-journey-heading"
                className="relative isolate overflow-hidden rounded-[6px] bg-midnight px-5 py-6 text-white sm:px-7"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_right,rgba(32,166,107,0.22),transparent_58%)]"
                />
                <p className="text-[11px] font-semibold tracking-[0.22em] text-signal uppercase">
                  Next journey
                </p>
                <h2
                  id="next-journey-heading"
                  className="mt-3 font-heading text-[1.75rem] leading-[1.05] font-extrabold tracking-[-0.04em]"
                >
                  Where are you headed next?
                </h2>
                <p className="mt-3 text-[13.5px] leading-6 text-fog">
                  Search routes, compare schedules, and start a booking from the
                  home page.
                </p>
                <Link
                  href="/#search"
                  className="mt-6 inline-flex items-center gap-2 border-b border-white/20 pb-1 text-[13px] font-semibold text-white transition-colors hover:border-signal focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-4 focus-visible:ring-offset-midnight focus-visible:outline-none"
                >
                  Browse trains
                  <ArrowRight
                    aria-hidden="true"
                    className="size-3.5 text-signal"
                    strokeWidth={2}
                  />
                </Link>
              </section>
            </div>

            {isEditing ? (
              <ProfileEditDialog
                user={user}
                onDismiss={() => setIsEditing(false)}
                onSaved={() => setSavedNotice("Profile updated.")}
              />
            ) : null}
          </>
        )}
      </main>
    </div>
  )
}

export { DashboardView }
