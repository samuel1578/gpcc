"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { LARGE_THUMBNAIL, SMALL_THUMBNAIL, buildThumbnailUrl } from "@/lib/youtube"

/** YouTube answers a missing size with a grey image this wide, which counts as a normal load. */
const PLACEHOLDER_WIDTH = 120

/**
 * A flyer straight from YouTube, in a reserved 16:9 box.
 *
 * The images are lazy and the hidden layout is display: none, so the browser
 * never downloads that layout's flyers. The alt text is empty because the title
 * is always beside the flyer.
 */
export function SermonImage({
  videoId,
  size,
  className,
}: {
  videoId: string | null
  size: "large" | "small"
  className?: string
}) {
  return (
    <div className={cn("relative aspect-video overflow-hidden bg-[var(--fs-navy)]", className)}>
      {videoId && <Flyer videoId={videoId} size={size} />}
    </div>
  )
}

function Flyer({ videoId, size }: { videoId: string; size: "large" | "small" }) {
  const [shownUrl, setShownUrl] = useState<string | null>(null)
  const [largeFailedFor, setLargeFailedFor] = useState<string | null>(null)
  const nextImage = useRef<HTMLImageElement>(null)

  const largeUrl = buildThumbnailUrl(videoId, LARGE_THUMBNAIL)
  const smallUrl = buildThumbnailUrl(videoId, SMALL_THUMBNAIL)
  // A large flyer already on screen stays when its card moves to the back.
  const useLarge = shownUrl === largeUrl || (size === "large" && largeFailedFor !== videoId)
  const url = useLarge ? largeUrl : smallUrl

  const settle = (image: HTMLImageElement) => {
    if (url !== smallUrl && image.naturalWidth <= PLACEHOLDER_WIDTH) setLargeFailedFor(videoId)
    else setShownUrl(url)
  }

  // An image that finished before React started fires no event here.
  useEffect(() => {
    if (nextImage.current?.complete) settle(nextImage.current)
  }, [url])

  // The old flyer stays underneath until the new one is ready.
  const waiting = shownUrl !== null && shownUrl !== url
  const urls = waiting ? [shownUrl, url] : [url]

  return urls.map((src) => (
    <img
      key={src}
      ref={src === url ? nextImage : undefined}
      loading="lazy"
      decoding="async"
      src={src}
      alt=""
      draggable={false}
      onLoad={src === url ? (event) => settle(event.currentTarget) : undefined}
      onError={src === url ? (event) => settle(event.currentTarget) : undefined}
      className={cn(
        "pointer-events-none absolute inset-0 size-full select-none object-cover",
        waiting && src === url && "opacity-0",
      )}
    />
  ))
}
