"use client"

import { motion, useReducedMotion } from "motion/react"
import { cn } from "cn"

type RouteDiagramProps = {
  className?: string
}

const ease = [0.16, 1, 0.3, 1] as const

const stations = [
  { cx: 18, cy: 236, label: "Rajshahi", x: 18, y: 214, anchor: "start" },
  { cx: 246, cy: 236, label: "Dhaka", x: 246, y: 213, anchor: "middle" },
  { cx: 368, cy: 114, label: "Sylhet", x: 368, y: 92, anchor: "middle" },
  { cx: 368, cy: 358, label: "Chattogram", x: 368, y: 391, anchor: "middle" },
] as const

function RouteDiagram({ className }: RouteDiagramProps) {
  const reduceMotion = useReducedMotion()

  const lineTransition = (delay: number) =>
    reduceMotion
      ? { duration: 0 }
      : { duration: 1.05, delay, ease }

  return (
    <div className={cn("relative w-full", className)} aria-hidden="true">
      <div className="absolute left-1/2 top-1/2 size-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-signal/10 blur-3xl" />

      <svg
        viewBox="0 0 460 420"
        className="relative h-auto w-full overflow-visible"
        fill="none"
      >
        <motion.path
          d="M18 236H246"
          stroke="#687782"
          strokeOpacity="0.55"
          strokeWidth="1.5"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={lineTransition(0.45)}
        />
        <motion.path
          d="M246 236L368 114"
          stroke="#20A66B"
          strokeOpacity="0.7"
          strokeWidth="1.5"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={lineTransition(0.95)}
        />
        <motion.path
          d="M246 236L368 358"
          stroke="#20A66B"
          strokeOpacity="0.7"
          strokeWidth="1.5"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={lineTransition(1.05)}
        />

        <motion.path
          d="M18 236H-30M368 114L414 68M368 358L414 404"
          stroke="#687782"
          strokeOpacity="0.4"
          strokeWidth="1.25"
          strokeDasharray="4 7"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.6, delay: 1.4 }}
        />

        <motion.g
          stroke="#687782"
          strokeOpacity="0.55"
          strokeWidth="1"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.5, delay: 1.1 }}
        >
          <path d="M56 230v12M86 230v12M116 230v12M146 230v12M176 230v12M206 230v12" />
          <path d="M272 202l-9 9M296 178l-9 9M320 154l-9 9M344 130l-9 9" />
          <path d="M272 270l-9-9M296 294l-9-9M320 318l-9-9M344 342l-9-9" />
        </motion.g>

        <motion.circle
          cx="246"
          cy="236"
          r="12"
          stroke="#20A66B"
          strokeWidth="1.25"
          initial={{ scale: 1, opacity: 0 }}
          animate={{ scale: [1, 2.1], opacity: [0.5, 0] }}
          transition={{
            duration: 2.6,
            delay: 2,
            repeat: Infinity,
            ease: "easeOut",
          }}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
        />

        <motion.circle
          cx="246"
          cy="236"
          r="5.5"
          fill="#20A66B"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { duration: 0.5, delay: 1.15, ease }
          }
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
        />

        {stations.map((station, index) => (
          <motion.g
            key={station.label}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 0.45, delay: 1.2 + index * 0.1, ease }
            }
            style={{ transformBox: "fill-box", transformOrigin: "center" }}
          >
            <circle
              cx={station.cx}
              cy={station.cy}
              r="3.5"
              fill="#142B3B"
              stroke="#B8C4CB"
              strokeWidth="1.25"
            />
          </motion.g>
        ))}

        <motion.g
          fill="#B8C4CB"
          fillOpacity="0.85"
          fontFamily="var(--font-inter)"
          fontSize="12.5"
          fontWeight="500"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { duration: 0.6, delay: 1.45, ease }
          }
        >
          {stations.map((station) => (
            <text
              key={station.label}
              x={station.x}
              y={station.y}
              textAnchor={station.anchor}
            >
              {station.label}
            </text>
          ))}
        </motion.g>
      </svg>
    </div>
  )
}

export { RouteDiagram }
