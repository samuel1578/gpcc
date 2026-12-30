"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import type { FeaturedSermon, SermonSpeaker } from "./types"

const TITLES = new Set([
  "apostle", "bishop", "deacon", "deaconess", "dr", "elder", "evangelist", "lady", "minister", "miss",
  "mr", "mrs", "ms", "pastor", "prof", "professor", "prophet", "prophetess", "ps", "rev", "reverend",
])

function initials(name: string): string {
  const words = name.split(/\s+/).filter((word) => word && !TITLES.has(word.toLowerCase().replace(/\./g, "")))
  const ends = words.length > 1 ? [words[0], words[words.length - 1]] : words
  return ends.map((word) => word.charAt(0).toUpperCase()).join("")
}

/** Speaker, then scripture and date on their own line. Draws nothing for missing details. */
export function SpeakerByline({
  sermon: { speaker, scripture, date },
  className,
}: {
  sermon: FeaturedSermon
  className?: string
}) {
  const details = [scripture, date].filter(Boolean).join(" · ")
  if (!speaker && !details) return null

  return (
    <div className={cn("w-fit max-w-full", className)}>
      {speaker && (
        <div className="flex items-center gap-[14px] text-left">
          <Portrait key={speaker.name} speaker={speaker} />
          <div className="min-w-0">
            <p className="font-display text-[18px] font-bold leading-[1.1] text-ink lg:text-[22px]">{speaker.name}</p>
            {speaker.role && <p className="mt-1 text-[14px] leading-snug text-ink-muted">{speaker.role}</p>}
          </div>
        </div>
      )}
      {details && <p className={cn("text-[14px] leading-snug text-ink-muted", speaker && "mt-3")}>{details}</p>}
    </div>
  )
}

function Portrait({ speaker: { name, portrait } }: { speaker: SermonSpeaker }) {
  const [failed, setFailed] = useState(false)
  const image = useRef<HTMLImageElement>(null)

  useEffect(() => {
    if (image.current?.complete && image.current.naturalWidth === 0) setFailed(true)
  }, [])

  return (
    <div className="relative flex size-[46px] shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--fs-ring)] bg-[var(--fs-navy)] lg:size-[56px]">
      {portrait && !failed ? (
        <img
          ref={image}
          loading="lazy"
          decoding="async"
          src={portrait.image}
          alt=""
          onError={() => setFailed(true)}
          // Puts the centre of the face in the centre of the circle.
          className="absolute left-1/2 top-1/2 h-auto max-w-none"
          style={{
            width: `${portrait.face.zoom * 100}%`,
            transform: `translate(-${portrait.face.x}%, -${portrait.face.y}%)`,
          }}
        />
      ) : (
        <span aria-hidden className="text-[16px] font-semibold text-white lg:text-[18px]">{initials(name)}</span>
      )}
    </div>
  )
}
