"use client"

import Image from "next/image"
import { ArrowDownRight } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"

import { JourneySearch } from "@/components/hero/journey-search"
import { RouteDiagram } from "@/components/hero/route-diagram"

const ease = [0.16, 1, 0.3, 1] as const

function HeroBackdrop() {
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
        sizes="100vw"
        className="object-cover object-center"
      />
      <div className="absolute inset-0 bg-midnight/70" />
      <div className="absolute inset-0 bg-gradient-to-r from-midnight via-midnight/80 to-midnight/25" />
      <div className="absolute inset-0 bg-gradient-to-b from-midnight/90 via-transparent to-midnight" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(10,24,34,0.85)_100%)] shadow-[inset_0_0_180px_60px_rgba(10,24,34,0.9)]" />
      <div className="absolute -top-48 right-[-12%] h-[560px] w-[560px] rounded-full bg-signal/10 blur-[130px]" />
      <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-midnight via-midnight/60 to-transparent" />
    </div>
  )
}

function HeroSection() {
  const reduceMotion = useReducedMotion()

  return (
    <>
      <section
        aria-labelledby="hero-heading"
        className="relative isolate overflow-hidden bg-midnight text-white"
      >
        <HeroBackdrop />

        <div className="mx-auto max-w-[1280px] px-5 pb-32 pt-10 sm:px-8 sm:pb-36 sm:pt-12 lg:px-10 lg:pb-40 lg:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_400px] xl:gap-16">
            <div>
              <h1
                id="hero-heading"
                className="font-heading text-[clamp(2.6rem,14vw,6.4rem)] font-extrabold leading-[0.9] tracking-[-0.06em] text-white"
              >
                <span className="-mb-[0.08em] block overflow-hidden pb-[0.08em]">
                  <motion.span
                    className="block"
                    initial={{ y: "112%" }}
                    animate={{ y: "0%" }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { duration: 0.95, delay: 0.05, ease }
                    }
                  >
                    Your Journey
                  </motion.span>
                </span>
                <span className="-mb-[0.08em] block overflow-hidden pb-[0.08em]">
                  <motion.span
                    className="block"
                    initial={{ y: "112%" }}
                    animate={{ y: "0%" }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { duration: 0.95, delay: 0.17, ease }
                    }
                  >
                    Starts Here<span className="text-signal">.</span>
                  </motion.span>
                </span>
              </h1>

              <motion.p
                className="mt-7 max-w-[34rem] text-[17px] leading-8 text-fog sm:mt-8 sm:text-lg"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { duration: 0.7, delay: 0.42, ease }
                }
              >
                Find trains, compare schedules, and book your next journey with
                ease.
              </motion.p>

              <motion.a
                href="#popular-routes"
                className="group mt-7 inline-flex items-center gap-2 border-b border-white/20 pb-1.5 text-sm font-semibold text-white transition-colors hover:border-signal hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-4 focus-visible:ring-offset-midnight"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { duration: 0.65, delay: 0.55, ease }
                }
              >
                Browse popular routes
                <ArrowDownRight
                  aria-hidden="true"
                  className="size-4 text-signal transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5 motion-reduce:transition-none"
                  strokeWidth={2}
                />
              </motion.a>
            </div>

            <RouteDiagram className="hidden lg:block xl:justify-self-end" />
          </div>
        </div>
      </section>

      <div className="bg-platform">
        <JourneySearch />
      </div>
    </>
  )
}

export { HeroSection }
