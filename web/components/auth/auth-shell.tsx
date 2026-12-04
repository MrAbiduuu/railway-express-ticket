import type { ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { SiteLogo } from "@/components/site-logo"

type AuthShellProps = {
  eyebrow: string
  title: string
  description: string
  children: ReactNode
}

function AuthBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <Image
        src="/homepageBanner.png"
        alt=""
        fill
        preload
        sizes="(min-width: 1024px) 45vw, 100vw"
        className="object-cover object-center"
      />
      <div className="absolute inset-0 bg-midnight/80" />
      <div className="absolute inset-0 bg-gradient-to-br from-midnight via-midnight/85 to-midnight/40" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,rgba(10,24,34,0.9)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-midnight to-transparent" />
      <div className="absolute top-1/3 -right-24 size-[420px] rounded-full bg-signal/10 blur-[120px]" />
    </div>
  )
}

function AuthShell({ eyebrow, title, description, children }: AuthShellProps) {
  return (
    <div className="min-h-svh bg-platform lg:grid lg:grid-cols-[minmax(22rem,0.85fr)_minmax(0,1.15fr)]">
      <aside className="relative isolate overflow-hidden bg-midnight px-5 pt-6 pb-9 text-white sm:px-8 lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-12">
        <AuthBackdrop />

        <div className="relative flex items-center justify-between gap-4">
          <SiteLogo />

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-[3px] text-[12.5px] font-medium text-white/70 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-4 focus-visible:ring-offset-midnight focus-visible:outline-none"
          >
            <ArrowLeft
              aria-hidden="true"
              className="size-3.5"
              strokeWidth={2}
            />
            Back to home
          </Link>
        </div>

        <div className="relative mt-12 max-w-md lg:mt-0">
          <p className="text-[11px] font-semibold tracking-[0.24em] text-signal uppercase">
            Your journey, in one place
          </p>

          <p className="mt-4 font-heading text-[clamp(1.9rem,4vw,3.4rem)] leading-[1.02] font-extrabold tracking-[-0.05em] text-white">
            Every ticket.
            <br />
            Every journey
            <span className="text-signal">.</span>
          </p>

          <p className="mt-4 hidden max-w-sm text-[14.5px] leading-7 text-fog lg:block">
            Sign in to keep your bookings, passenger details, and travel history
            together in one place.
          </p>

          <div
            aria-hidden="true"
            className="mt-10 hidden items-center gap-3 lg:flex"
          >
            <span className="size-1.5 rounded-full bg-white/30" />
            <span className="h-px flex-1 bg-gradient-to-r from-white/30 via-white/10 to-transparent" />
            <span className="size-2 rounded-full bg-signal shadow-[0_0_0_4px_rgba(32,166,107,0.14)]" />
            <span className="h-px flex-1 bg-gradient-to-l from-white/30 via-white/10 to-transparent" />
            <span className="size-1.5 rounded-full bg-white/30" />
          </div>
        </div>

        <p className="relative hidden text-[12px] text-white/45 lg:block">
          Trackline — railway tickets, without the noise.
        </p>
      </aside>

      <main
        id="main-content"
        className="flex min-h-svh flex-col px-5 py-10 sm:px-8 lg:px-14 lg:py-12 xl:px-20"
      >
        <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-4">
          <div className="mb-8">
            <p className="text-[11px] font-semibold tracking-[0.22em] text-signal-strong uppercase">
              {eyebrow}
            </p>
            <h1 className="mt-3 font-heading text-[clamp(1.9rem,4vw,2.5rem)] leading-[1.05] font-extrabold tracking-[-0.045em] text-midnight">
              {title}
            </h1>
            <p className="mt-3 text-[15px] leading-7 text-track">
              {description}
            </p>
          </div>

          {children}
        </div>
      </main>
    </div>
  )
}

export { AuthShell }
