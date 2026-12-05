"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { LoaderCircle } from "lucide-react"

import { authClient } from "@/lib/auth-client"
import { canAccessDashboardPath, displayRole } from "@/lib/roles"

type DashboardRoleGuardProps = {
  children: React.ReactNode
}

function DashboardRoleGuard({ children }: DashboardRoleGuardProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const user = session?.user
  const role = displayRole(user?.role)
  const isAllowed = Boolean(user) && canAccessDashboardPath(role, pathname)

  useEffect(() => {
    if (isPending) {
      return
    }

    if (!user) {
      router.replace("/sign-in")
      return
    }

    if (!isAllowed) {
      router.replace("/dashboard")
    }
  }, [isPending, user, isAllowed, router])

  if (isPending || !user || !isAllowed) {
    return (
      <div
        aria-busy="true"
        aria-label="Checking page access"
        className="flex min-h-[40vh] items-center justify-center"
      >
        <LoaderCircle
          aria-hidden="true"
          className="size-6 animate-spin text-muted-foreground"
          strokeWidth={2}
        />
      </div>
    )
  }

  return <>{children}</>
}

export { DashboardRoleGuard }
