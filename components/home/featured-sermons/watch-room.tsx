"use client"

import type { RefObject } from "react"
import { ExternalLink, Play, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { SermonImage } from "./sermon-image"
import { SermonPlayer } from "./sermon-player"
import { SpeakerByline } from "./speaker-byline"
import type { FeaturedSermon } from "./types"

const PLAY_BUTTON =
  "absolute bottom-5 right-5 flex size-[72px] items-center justify-center rounded-full bg-[var(--fs-button)] text-white shadow-[var(--shadow-elevated)] transition-transform hover:scale-105 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-white"

const TEXT_ACTION =
  "inline-flex min-h-[44px] items-center gap-2 rounded-md text-[15px] font-semibold text-[var(--fs-navy)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fs-navy)]"

/** 1024px and up: one large flyer with the list of sermons beside it. */
export function WatchRoom({
  sermons,
  activeIndex,
  playing,
  triggerRef,
  onSelect,
  onPlay,
  onClose,
}: {
  sermons: FeaturedSermon[]
  activeIndex: number
  playing: boolean
  triggerRef: RefObject<HTMLButtonElement | null>
  onSelect: (index: number) => void
  onPlay: () => void
  onClose: () => void
}) {
  const sermon = sermons[activeIndex]
  const hasList = sermons.length > 1

  return (
    <div
      className={cn(
        "mt-7 hidden overflow-hidden rounded-[28px] bg-[var(--fs-panel)] shadow-[var(--fs-panel-shadow)] lg:grid",
        hasList ? "grid-cols-[minmax(0,1.72fr)_minmax(0,1fr)]" : "mx-auto max-w-[760px]",
      )}
    >
      <div>
        {playing && sermon.videoId ? (
          <SermonPlayer videoId={sermon.videoId} title={sermon.title} />
        ) : (
          <div className="relative">
            <SermonImage videoId={sermon.videoId} size="large" />
            {sermon.videoId ? (
              <button ref={triggerRef} type="button" onClick={onPlay} aria-label={`Watch sermon: ${sermon.title}`} className={PLAY_BUTTON}>
                <Play className="ml-1 size-[30px] fill-current" aria-hidden />
              </button>
            ) : (
              <a href={sermon.youtubeUrl} target="_blank" rel="noopener noreferrer" aria-label={`Watch on YouTube: ${sermon.title}`} className={PLAY_BUTTON}>
                <Play className="ml-1 size-[30px] fill-current" aria-hidden />
              </a>
            )}
          </div>
        )}

        <div className="px-8 pb-6 pt-7">
          <h3 className="font-display text-[36px] font-bold leading-[1.1] text-balance text-ink lining-nums">{sermon.title}</h3>
          <SpeakerByline sermon={sermon} className="mt-4" />
          <div className="mt-3 flex flex-wrap gap-x-7">
            <a href={sermon.youtubeUrl} target="_blank" rel="noopener noreferrer" className={TEXT_ACTION}>
              Open on YouTube <ExternalLink className="size-4" aria-hidden />
            </a>
            {playing && sermon.videoId && (
              <button type="button" onClick={onClose} className={TEXT_ACTION}>
                <X className="size-4" aria-hidden /> Close player
              </button>
            )}
          </div>
        </div>
      </div>

      {hasList && (
        // Taken out of the flow, so the left side sets the height and a long list scrolls.
        <div className="relative border-l border-[var(--fs-hover)]">
          <div className="absolute inset-0 flex flex-col">
            <p className="px-5 pb-2 pt-6 font-display text-[24px] font-bold leading-[1.1] text-ink">Choose a message</p>
            <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-4 pt-1">
              {sermons.map((item, index) => {
                const isActive = index === activeIndex
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onSelect(index)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-2xl p-2 text-left focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-[var(--fs-ring)]",
                        isActive ? "bg-[var(--fs-navy)] text-white" : "text-ink hover:bg-[var(--fs-hover)]",
                      )}
                    >
                      <SermonImage videoId={item.videoId} size="small" className="w-[112px] shrink-0 rounded-lg" />
                      <span className="min-w-0">
                        <span className="block font-display text-[20px] font-bold leading-[1.1] lining-nums">{item.title}</span>
                        {item.speaker && (
                          <span className={cn("mt-1 block text-[14px] leading-snug", isActive ? "text-white" : "text-ink-muted")}>
                            {item.speaker.name}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
