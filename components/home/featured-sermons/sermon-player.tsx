"use client"

import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

/** Mounted only after the visitor presses play, so nothing loads from the YouTube player before that. */
export function SermonPlayer({ videoId, title, className }: { videoId: string; title: string; className?: string }) {
  const region = useRef<HTMLDivElement>(null)

  useEffect(() => {
    region.current?.focus()
  }, [])

  return (
    <div
      ref={region}
      role="region"
      aria-label={`Video player: ${title}`}
      tabIndex={-1}
      // The focus ring is padding around the video, so nothing covers the player.
      className={cn(
        "flex aspect-video min-h-[200px] w-full scroll-mt-[calc(var(--header-height)+16px)] bg-black outline-none focus-visible:bg-[var(--fs-ring)] focus-visible:p-1",
        className,
      )}
    >
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0`}
        title={`Sermon video: ${title}`}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="min-w-0 flex-1 border-0"
      />
    </div>
  )
}
