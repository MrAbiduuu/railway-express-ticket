"use client"

import { useState } from "react"
import { cn } from "cn"

type UserAvatarProps = {
  user: {
    name: string
    image?: string | null
  }
  size?: number
  className?: string
}

function UserAvatar({ user, size = 36, className }: UserAvatarProps) {
  // Track the exact URL that failed so a newly entered image is retried.
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const showImage = Boolean(user.image) && user.image !== failedSrc
  const src = showImage && user.image ? user.image : "/avatar-placeholder.svg"

  return (
    // Arbitrary profile image URLs from Better Auth cannot be allow-listed in
    // next.config, so this uses a plain image element with a local fallback.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      onError={() => setFailedSrc(user.image ?? null)}
      style={{ width: size, height: size }}
      className={cn(
        "shrink-0 rounded-full border border-white/15 bg-white/5 object-cover",
        className
      )}
    />
  )
}

export { UserAvatar }
