import Link from "next/link"
import { cn } from "cn"

type SiteLogoProps = {
  className?: string
}

function SiteLogo({ className }: SiteLogoProps) {
  return (
    <Link
      href="/"
      aria-label="Trackline home"
      className={cn(
        "group/logo inline-flex items-center gap-2.5 rounded-[3px] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-4 focus-visible:ring-offset-midnight",
        className
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 32 32"
        className="size-8 shrink-0 overflow-visible"
        fill="none"
      >
        <rect width="32" height="32" rx="3" fill="currentColor" />
        <path
          d="M10.5 6.5v19M21.5 6.5v19M10.5 12h11M10.5 18h11"
          stroke="#142B3B"
          strokeWidth="1.5"
          strokeLinecap="square"
        />
        <circle cx="16" cy="9" r="2.25" fill="#20A66B" />
        <circle
          cx="16"
          cy="9"
          r="2.25"
          fill="none"
          stroke="#20A66B"
          strokeWidth="1.5"
          className="origin-center opacity-0 transition-opacity duration-300 group-hover/logo:animate-ping group-hover/logo:opacity-70 motion-reduce:group-hover/logo:animate-none"
        />
      </svg>
      <span className="font-heading text-[19px] font-extrabold tracking-[-0.035em]">
        Trackline
      </span>
    </Link>
  )
}

export { SiteLogo }
