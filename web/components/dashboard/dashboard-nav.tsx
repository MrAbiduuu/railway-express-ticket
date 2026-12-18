"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  Ticket,
  TrainFront,
  Users,
} from "lucide-react"
import { cn } from "cn"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { canAccessDashboardPath, displayRole, roleLabels } from "@/lib/roles"

type NavItem = {
  href: string
  label: string
  description: string
  icon: typeof LayoutDashboard
  access?: "Staff" | "Admin"
}

const dashboardNavItems: NavItem[] = [
  {
    href: "/dashboard",
    label: "Overview",
    description: "Your account and next steps",
    icon: LayoutDashboard,
  },
  {
    href: "/dashboard/bookings",
    label: "Bookings",
    description: "Booking records and history",
    icon: Ticket,
  },
  {
    href: "/dashboard/manage-bookings",
    label: "Manage bookings",
    description: "All bookings in one simple table",
    icon: Ticket,
    access: "Staff",
  },
  {
    href: "/dashboard/chat",
    label: "Chat",
    description: "Ask questions in a chat",
    icon: MessageSquare,
  },
  {
    href: "/dashboard/trains",
    label: "Trains",
    description: "Train schedule and fares",
    icon: TrainFront,
    access: "Staff",
  },
  {
    href: "/dashboard/users",
    label: "Users & roles",
    description: "Manage account access",
    icon: Users,
    access: "Admin",
  },
]

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") {
    return pathname === href
  }

  return pathname === href || pathname.startsWith(`${href}/`)
}

type DashboardNavProps = {
  role?: string | null
  onNavigate?: () => void
}

function DashboardNav({ role, onNavigate }: DashboardNavProps) {
  const pathname = usePathname()
  const currentRole = displayRole(role)
  const visibleItems = dashboardNavItems.filter((item) =>
    canAccessDashboardPath(currentRole, item.href)
  )

  return (
    <nav aria-label="Dashboard navigation" className="space-y-1">
      {visibleItems.map((item) => {
        const active = isActive(pathname, item.href)
        const Icon = item.icon

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-start gap-3 rounded-md px-3 py-3 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-track-strong hover:bg-muted hover:text-foreground"
            )}
          >
            <span
              className={cn(
                "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-sm border",
                active
                  ? "border-white/10 bg-white/10 text-signal"
                  : "border-border bg-card text-muted-foreground group-hover:border-signal/30 group-hover:text-signal-strong"
              )}
            >
              <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="block text-[13.5px] font-semibold">
                  {item.label}
                </span>
                {item.access ? (
                  <Badge
                    variant="ghost"
                    className={cn(
                      "h-4 px-1.5 text-[9px] font-semibold tracking-[0.12em] uppercase",
                      active
                        ? "bg-signal/15 text-signal"
                        : "bg-signal/10 text-signal-strong"
                    )}
                  >
                    {item.access}
                  </Badge>
                ) : null}
              </span>
              <span
                className={cn(
                  "mt-0.5 block text-xs leading-5",
                  active ? "text-white/65" : "text-muted-foreground"
                )}
              >
                {item.description}
              </span>
            </span>
          </Link>
        )
      })}

      <Alert className="mt-4 gap-1.5 border-border bg-muted/60 px-3 py-3">
        <ShieldCheck
          aria-hidden="true"
          className="size-3.5 text-signal-strong"
          strokeWidth={2}
        />
        <AlertTitle className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          {roleLabels[currentRole]} access
        </AlertTitle>
        <AlertDescription className="text-xs leading-5">
          Only pages allowed for your role are listed, and the API checks the
          same permissions.
        </AlertDescription>
      </Alert>
    </nav>
  )
}

export { DashboardNav, dashboardNavItems }
