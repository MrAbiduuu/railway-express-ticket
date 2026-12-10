"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Menu, UserRound, X } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { cn } from "cn"

import { AccountMenu, MobileAccountPanel } from "@/components/account-menu"
import { SiteLogo } from "@/components/site-logo"
import { authClient } from "@/lib/auth-client"

const navigation = [
  { href: "/#search", label: "Find trains" },
  { href: "/#popular-routes", label: "Popular routes" },
  { href: "/dashboard/bookings", label: "My bookings" },
  { href: "/help", label: "Help" },
]

const focusVisible =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-4 focus-visible:ring-offset-midnight"

function SiteHeader() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const reduceMotion = useReducedMotion()
  const { data: session, isPending } = authClient.useSession()
  const user = session?.user
  const navigationItems = user
    ? [...navigation, { href: "/dashboard", label: "Dashboard" }]
    : navigation

  useEffect(() => {
    if (!isMenuOpen) {
      return
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") {
        return
      }

      setIsMenuOpen(false)
      menuButtonRef.current?.focus()
    }

    window.addEventListener("keydown", handleKeyDown)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [isMenuOpen])

  return (
    <header className="sticky top-0 z-50 bg-midnight">
      <div aria-hidden="true" className="h-[3px] bg-signal" />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-4 focus:z-[60] focus:bg-platform focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-midnight focus:ring-2 focus:ring-signal focus:outline-none focus:ring-inset"
      >
        Skip to content
      </a>

      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-5 sm:px-8 lg:h-[76px] lg:px-10">
        <SiteLogo />

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-8 lg:flex"
        >
          {navigationItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative py-2 text-[13.5px] font-medium text-white/70 transition-colors hover:text-white",
                focusVisible
              )}
            >
              {item.label}
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-signal transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none"
              />
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {isPending ? (
            <div
              aria-hidden="true"
              className="size-9 animate-pulse rounded-full bg-white/10"
            />
          ) : user ? (
            <AccountMenu user={user} />
          ) : (
            <>
              <Link
                href="/sign-in"
                className={cn(
                  "inline-flex h-10 items-center gap-2 px-2 text-[13.5px] font-medium text-white/70 transition-colors hover:text-white",
                  focusVisible
                )}
              >
                <UserRound
                  aria-hidden="true"
                  className="size-4 text-white/45"
                  strokeWidth={1.8}
                />
                Sign in
              </Link>
              <Link
                href="/register"
                className={cn(
                  "inline-flex h-10 items-center rounded-[3px] border border-white/20 px-4 text-[13.5px] font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/5",
                  focusVisible
                )}
              >
                Create account
              </Link>
            </>
          )}
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          aria-expanded={isMenuOpen}
          aria-controls="mobile-navigation"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          onClick={() => setIsMenuOpen((open) => !open)}
          className={cn(
            "inline-flex size-11 items-center justify-center rounded-[3px] border border-white/20 text-white transition-colors hover:border-white/50 hover:bg-white/5 lg:hidden",
            focusVisible
          )}
        >
          {isMenuOpen ? (
            <X aria-hidden="true" className="size-5" strokeWidth={1.8} />
          ) : (
            <Menu aria-hidden="true" className="size-5" strokeWidth={1.8} />
          )}
        </button>
      </div>

      <motion.div
        id="mobile-navigation"
        initial={false}
        animate={isMenuOpen ? "open" : "closed"}
        variants={{
          open: { height: "auto", opacity: 1 },
          closed: { height: 0, opacity: 0 },
        }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { type: "spring", stiffness: 420, damping: 38 }
        }
        inert={!isMenuOpen}
        aria-hidden={!isMenuOpen}
        className={cn(
          "overflow-hidden border-t border-white/10 bg-midnight lg:hidden",
          !isMenuOpen && "pointer-events-none"
        )}
      >
        <nav
          aria-label="Mobile navigation"
          className="mx-auto max-w-[1280px] px-5 py-2 sm:px-8"
        >
          {navigationItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setIsMenuOpen(false)}
              className={cn(
                "flex min-h-12 items-center border-b border-white/10 text-[15px] font-medium text-white/80 last:border-b-0 hover:text-white",
                focusVisible
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {isPending ? (
          <div className="mx-auto max-w-[1280px] border-t border-white/10 px-5 py-4 sm:px-8">
            <div
              aria-hidden="true"
              className="h-11 animate-pulse rounded-[3px] bg-white/10"
            />
          </div>
        ) : user ? (
          <MobileAccountPanel
            user={user}
            onNavigate={() => setIsMenuOpen(false)}
          />
        ) : (
          <div className="mx-auto grid max-w-[1280px] grid-cols-2 gap-3 border-t border-white/10 px-5 py-4 sm:px-8">
            <Link
              href="/sign-in"
              onClick={() => setIsMenuOpen(false)}
              className={cn(
                "inline-flex h-11 items-center justify-center gap-2 rounded-[3px] border border-white/20 text-sm font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/5",
                focusVisible
              )}
            >
              <UserRound
                aria-hidden="true"
                className="size-4 text-white/45"
                strokeWidth={1.8}
              />
              Sign in
            </Link>
            <Link
              href="/register"
              onClick={() => setIsMenuOpen(false)}
              className={cn(
                "inline-flex h-11 items-center justify-center rounded-[3px] bg-signal text-sm font-bold text-midnight transition-colors hover:bg-[#27b878]",
                focusVisible
              )}
            >
              Create account
            </Link>
          </div>
        )}
      </motion.div>
    </header>
  )
}

export { SiteHeader }
