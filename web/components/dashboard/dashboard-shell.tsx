"use client"

import { useState } from "react"
import { Menu } from "lucide-react"

import { DashboardNav } from "@/components/dashboard/dashboard-nav"
import { SiteHeader } from "@/components/site-header"
import { UserAvatar } from "@/components/user-avatar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { authClient, type AuthUser } from "@/lib/auth-client"
import { displayRole, roleLabels } from "@/lib/roles"

type DashboardShellProps = {
  children: React.ReactNode
}

type WorkspaceIdentityProps = {
  user?: AuthUser
}

function WorkspaceIdentity({ user }: WorkspaceIdentityProps) {
  const role = displayRole(user?.role)

  return (
    <div className="flex items-center gap-3">
      {user ? (
        <UserAvatar
          user={user}
          size={40}
          className="border-border bg-background"
        />
      ) : (
        <div className="size-10 rounded-full border border-border bg-background" />
      )}
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-foreground">
          {user?.name ?? "Trackline account"}
        </p>
        <p className="text-xs text-muted-foreground">
          {user ? `${roleLabels[role]} account` : "Not signed in"}
        </p>
      </div>
    </div>
  )
}

function DashboardShell({ children }: DashboardShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const { data: session } = authClient.useSession()
  const user = session?.user
  const role = displayRole(user?.role)

  return (
    <div className="min-h-svh bg-background">
      <SiteHeader />

      <div className="mx-auto max-w-[1280px] px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
        <div className="flex items-center justify-between gap-4 lg:hidden">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.18em] text-signal-strong uppercase">
              Dashboard
            </p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Account and management pages
            </p>
          </div>

          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger render={<Button variant="outline" size="lg" />}>
              <Menu aria-hidden="true" className="size-4" strokeWidth={2} />
              Menu
            </SheetTrigger>
            <SheetContent side="left" className="w-[min(88vw,20rem)] gap-0 p-0">
              <SheetHeader className="border-b border-border px-5 py-5">
                <p className="text-[11px] font-semibold tracking-[0.2em] text-signal-strong uppercase">
                  Workspace
                </p>
                <SheetTitle className="sr-only">
                  Dashboard navigation
                </SheetTitle>
                <SheetDescription className="sr-only">
                  Jump between dashboard pages.
                </SheetDescription>
                <div className="mt-4">
                  <WorkspaceIdentity user={user} />
                </div>
              </SheetHeader>
              <div className="overflow-y-auto px-3 py-4">
                <DashboardNav
                  role={role}
                  onNavigate={() => setMobileNavOpen(false)}
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>

        <div className="mt-6 grid gap-6 lg:mt-0 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8">
          <aside className="hidden lg:block">
            <Card className="sticky top-24 gap-0 py-0">
              <div className="px-5 py-5">
                <p className="text-[11px] font-semibold tracking-[0.2em] text-signal-strong uppercase">
                  Workspace
                </p>
                <div className="mt-4">
                  <WorkspaceIdentity user={user} />
                </div>
              </div>
              <Separator />
              <div className="p-3">
                <DashboardNav role={role} />
              </div>
            </Card>
          </aside>

          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </div>
  )
}

export { DashboardShell }
