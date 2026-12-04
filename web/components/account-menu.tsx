"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ChevronDown,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
} from "lucide-react"
import { cn } from "cn"

import { authClient, type AuthUser } from "@/lib/auth-client"
import { UserAvatar } from "@/components/user-avatar"

const roleLabels: Record<string, string> = {
  PASSENGER: "Passenger",
  OPERATOR: "Operator",
  ADMIN: "Admin",
}

function useSignOut(onDone?: () => void) {
  const router = useRouter()
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [error, setError] = useState("")

  async function signOut() {
    if (isSigningOut) {
      return
    }

    setIsSigningOut(true)
    setError("")

    try {
      const { error: signOutError } = await authClient.signOut()

      if (signOutError) {
        setError("Couldn't sign out. Please try again.")
        return
      }

      onDone?.()
      router.replace("/")
    } catch {
      setError("Unable to reach the authentication service.")
    } finally {
      setIsSigningOut(false)
    }
  }

  return { signOut, isSigningOut, error }
}

type AccountMenuProps = {
  user: AuthUser
  onNavigate?: () => void
}

function AccountMenu({ user, onNavigate }: AccountMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const { signOut, isSigningOut, error } = useSignOut(() => {
    setIsOpen(false)
    onNavigate?.()
  })

  useEffect(() => {
    if (!isOpen) {
      return
    }

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") {
        return
      }

      setIsOpen(false)
      buttonRef.current?.focus()
    }

    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen])

  const role = user.role ? (roleLabels[user.role] ?? "Passenger") : "Passenger"

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="inline-flex h-10 items-center gap-2 rounded-[3px] border border-white/10 bg-white/[0.04] pr-2 pl-1.5 text-white/80 transition-colors hover:border-white/25 hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-4 focus-visible:ring-offset-midnight focus-visible:outline-none"
      >
        <UserAvatar user={user} size={30} />
        <span className="hidden max-w-[8.5rem] truncate text-[13px] font-medium sm:inline">
          {user.name}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-3.5 text-white/45 transition-transform duration-200",
            isOpen && "rotate-180"
          )}
          strokeWidth={2}
        />
      </button>

      {isOpen ? (
        <div
          role="menu"
          aria-label="Account menu"
          className="absolute top-[calc(100%+10px)] right-0 z-50 w-72 overflow-hidden rounded-[4px] border border-white/10 bg-midnight shadow-[0_24px_60px_-20px_rgba(10,24,34,0.9)]"
        >
          <div className="flex items-center gap-3 border-b border-white/10 px-4 py-4">
            <UserAvatar user={user} size={42} />
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold text-white">
                {user.name}
              </p>
              <p className="truncate text-[12px] text-white/55">{user.email}</p>
              <span className="mt-1.5 inline-flex items-center rounded-[2px] bg-signal/12 px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-signal uppercase">
                {role}
              </span>
            </div>
          </div>

          <div className="p-1.5">
            <Link
              href="/dashboard"
              role="menuitem"
              onClick={() => {
                setIsOpen(false)
                onNavigate?.()
              }}
              className="flex items-center gap-2.5 rounded-[2px] px-3 py-2.5 text-[13px] font-medium text-white/75 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none"
            >
              <LayoutDashboard
                aria-hidden="true"
                className="size-4 text-white/45"
                strokeWidth={1.8}
              />
              Dashboard
            </Link>

            <button
              type="button"
              role="menuitem"
              onClick={signOut}
              disabled={isSigningOut}
              className="flex w-full items-center gap-2.5 rounded-[2px] px-3 py-2.5 text-left text-[13px] font-medium text-white/75 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:ring-2 focus-visible:ring-signal focus-visible:outline-none disabled:opacity-60"
            >
              {isSigningOut ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin text-white/45"
                  strokeWidth={1.8}
                />
              ) : (
                <LogOut
                  aria-hidden="true"
                  className="size-4 text-white/45"
                  strokeWidth={1.8}
                />
              )}
              {isSigningOut ? "Signing out…" : "Sign out"}
            </button>
          </div>

          {error ? (
            <p className="border-t border-white/10 px-4 py-2.5 text-[11.5px] leading-5 text-alert">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function MobileAccountPanel({ user, onNavigate }: AccountMenuProps) {
  const { signOut, isSigningOut, error } = useSignOut(onNavigate)

  return (
    <div className="mx-auto max-w-[1280px] border-t border-white/10 px-5 py-4 sm:px-8">
      <div className="flex items-center gap-3">
        <UserAvatar user={user} size={42} />
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold text-white">
            {user.name}
          </p>
          <p className="truncate text-[12px] text-white/55">{user.email}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-2.5">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-[3px] border border-white/20 text-sm font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-4 focus-visible:ring-offset-midnight focus-visible:outline-none"
        >
          <LayoutDashboard
            aria-hidden="true"
            className="size-4 text-white/45"
            strokeWidth={1.8}
          />
          Dashboard
        </Link>

        <button
          type="button"
          onClick={signOut}
          disabled={isSigningOut}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-[3px] border border-white/20 text-sm font-semibold text-white/75 transition-colors hover:border-white/50 hover:bg-white/5 hover:text-white focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-4 focus-visible:ring-offset-midnight focus-visible:outline-none disabled:opacity-60"
        >
          {isSigningOut ? (
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin"
              strokeWidth={1.8}
            />
          ) : (
            <LogOut
              aria-hidden="true"
              className="size-4 text-white/45"
              strokeWidth={1.8}
            />
          )}
          {isSigningOut ? "Signing out…" : "Sign out"}
        </button>
      </div>

      {error ? (
        <p className="mt-2.5 text-[11.5px] leading-5 text-alert">{error}</p>
      ) : null}
    </div>
  )
}

export { AccountMenu, MobileAccountPanel }
