"use client"

import { ArrowUpRight, Check } from "lucide-react"
import { LayoutGroup, motion, useReducedMotion } from "motion/react"
import { cn } from "cn"

import type { PopularRoute } from "@/lib/stations"

const ease = [0.16, 1, 0.3, 1] as const

type PopularRoutesProps = {
  routes: PopularRoute[]
  activeRoute: PopularRoute | null
  onSelect: (route: PopularRoute) => void
}

function RouteGlyph({ active }: { active: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 38 24"
      className="size-8 shrink-0 overflow-visible sm:size-9"
      fill="none"
    >
      <path
        d="M5 12H33"
        className={cn(
          "transition-colors duration-300",
          active ? "stroke-signal" : "stroke-line"
        )}
        strokeWidth="1.5"
      />
      <circle
        cx="5"
        cy="12"
        r="3"
        className={cn(
          "transition-colors duration-300",
          active
            ? "fill-signal stroke-signal"
            : "fill-surface stroke-track"
        )}
        strokeWidth="1.5"
      />
      <circle
        cx="33"
        cy="12"
        r="3"
        className={cn(
          "transition-colors duration-300",
          active ? "fill-signal" : "fill-midnight"
        )}
      />
    </svg>
  )
}

function PopularRoutes({
  routes,
  activeRoute,
  onSelect,
}: PopularRoutesProps) {
  const reduceMotion = useReducedMotion()

  return (
    <section
      id="popular-routes"
      aria-labelledby="popular-routes-heading"
      className="scroll-mt-28 pb-20 pt-14 sm:pb-24 sm:pt-16 lg:pb-28 lg:pt-20"
    >
      <div className="flex flex-col gap-2 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
        <h2
          id="popular-routes-heading"
          className="font-heading text-xl font-bold tracking-[-0.02em] text-midnight sm:text-[22px]"
        >
          Popular routes
        </h2>
        <p className="text-sm text-track-strong">
          Choose a route to fill in your search.
        </p>
      </div>

      <LayoutGroup>
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-60px" }}
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.07 } },
          }}
          className="mt-5 grid gap-px overflow-hidden border border-line bg-line lg:grid-cols-3"
        >
          {routes.map((route) => {
            const isActive =
              activeRoute?.from === route.from && activeRoute?.to === route.to

            return (
              <motion.button
                key={`${route.from}-${route.to}`}
                type="button"
                variants={{
                  hidden: { opacity: 0, y: 16 },
                  show: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.45, ease },
                  },
                }}
                aria-label={
                  isActive
                    ? `${route.from} to ${route.to}, current route`
                    : `Use route ${route.from} to ${route.to}`
                }
                onClick={() => onSelect(route)}
                className={cn(
                  "group relative flex min-h-20 min-w-0 items-center justify-between gap-3 bg-surface px-4 py-4 text-left transition-colors duration-300 hover:bg-platform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal sm:gap-4 sm:px-5",
                  isActive && "bg-platform"
                )}
              >
                {isActive ? (
                  <motion.span
                    layoutId="active-route-indicator"
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-[3px] bg-signal"
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 40 }
                    }
                  />
                ) : null}

                <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
                  <RouteGlyph active={isActive} />
                  <span className="min-w-0">
                    <span className="block truncate font-heading text-[14px] font-bold tracking-[-0.01em] text-midnight sm:text-[15px]">
                      {route.from}
                      <span
                        aria-hidden="true"
                        className="px-1.5 font-medium text-track-strong"
                      >
                        →
                      </span>
                      {route.to}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 block text-xs transition-colors duration-300",
                        isActive ? "text-signal-strong" : "text-track-strong"
                      )}
                    >
                      {isActive ? "Selected" : "Use this route"}
                    </span>
                  </span>
                </div>

                <span className="flex size-7 shrink-0 items-center justify-center">
                  {isActive ? (
                    <span className="flex size-7 items-center justify-center rounded-full bg-signal text-midnight">
                      <Check
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={2.2}
                      />
                    </span>
                  ) : (
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-4 text-track transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-midnight motion-reduce:transition-none"
                      strokeWidth={2}
                    />
                  )}
                </span>
              </motion.button>
            )
          })}
        </motion.div>
      </LayoutGroup>
    </section>
  )
}

export { PopularRoutes }
