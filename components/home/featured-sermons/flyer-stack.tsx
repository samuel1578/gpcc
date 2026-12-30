"use client"

import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion"
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react"
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { SermonImage } from "./sermon-image"
import { SermonPlayer } from "./sermon-player"
import { SpeakerByline } from "./speaker-byline"
import type { FeaturedSermon } from "./types"

const SWIPE_DISTANCE = 70

/** One pose per visible card, top card first. */
const POSES = [
  { rotate: -1, x: 0, y: 0, scale: 1 },
  { rotate: 4, x: 5, y: 2, scale: 0.99 },
  { rotate: -5, x: -6, y: -2, scale: 0.98 },
  { rotate: 6.5, x: 7, y: 4, scale: 0.97 },
  { rotate: -7.5, x: -8, y: 3, scale: 0.96 },
]

const SPRING = { type: "spring", stiffness: 320, damping: 32 } as const
const INSTANT = { duration: 0 } as const

const ROUND_BUTTON =
  "flex size-[52px] shrink-0 items-center justify-center rounded-full border-2 border-[var(--fs-navy)] text-[var(--fs-navy)] hover:bg-[var(--fs-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fs-navy)]"

const WATCH_BUTTON =
  "flex min-h-[52px] min-w-0 max-w-[240px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[var(--fs-button)] px-2 text-[15px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--fs-navy)]"

type Direction = -1 | 1

/** Below 1024px: a pile of flyers to swipe through. */
export function FlyerStack({
  sermons,
  activeIndex,
  playing,
  triggerRef,
  onStep,
  onPlay,
  onClose,
}: {
  sermons: FeaturedSermon[]
  activeIndex: number
  playing: boolean
  triggerRef: RefObject<HTMLButtonElement | null>
  onStep: (step: number) => void
  onPlay: () => void
  onClose: () => void
}) {
  const reducedMotion = useReducedMotion() ?? false
  /** Which way the top card is flying off, if it is. */
  const [leaving, setLeaving] = useState<Direction | null>(null)

  const sermon = sermons[activeIndex]
  const count = sermons.length
  const hasPile = count > 1
  const pile = Array.from({ length: Math.min(count, POSES.length) }, (_, depth) => sermons[(activeIndex + depth) % count])

  /** A tap while a card is still flying off finishes that move first, so no tap is lost. */
  const step = (by: number) => {
    setLeaving(null)
    onStep(leaving === null ? by : by + 1)
  }

  /** The top card goes to the back of the pile, by swipe or by the Next button. */
  const sendToBack = (direction: Direction) => {
    if (reducedMotion || playing || leaving !== null) step(1)
    else setLeaving(direction)
  }

  const play = () => {
    setLeaving(null)
    onPlay()
  }

  return (
    <div className="mt-7 lg:hidden">
      {/* The pile and the player share this box, so opening the player moves nothing. */}
      <div className="relative isolate flex aspect-video min-h-[200px] w-full items-center justify-center">
        {playing && sermon.videoId ? (
          <SermonPlayer videoId={sermon.videoId} title={sermon.title} />
        ) : hasPile ? (
          <AnimatePresence initial={false}>
            {pile.map((item, depth) => (
              <FlyerCard
                key={item.id}
                sermon={item}
                depth={depth}
                leaving={depth === 0 ? leaving : null}
                reducedMotion={reducedMotion}
                onSwipe={sendToBack}
                onGone={() => step(0)}
              />
            ))}
          </AnimatePresence>
        ) : (
          <SermonImage videoId={sermon.videoId} size="large" className="w-full rounded-[6px] border-[5px] border-white shadow-[var(--shadow-elevated)]" />
        )}
      </div>

      <div className="mt-9 rounded-[24px] bg-[var(--fs-panel)] p-3 pt-5 shadow-[var(--fs-panel-shadow)] min-[360px]:p-5">
        {/* Every caption shares one grid cell, so the tallest sets the height and the controls never move. */}
        <div className="grid">
          {sermons.map((item, index) => (
            <div key={item.id} className={cn("min-w-0 [grid-area:1/1]", index !== activeIndex && "invisible")}>
              <h3 className="flex min-h-[2.2em] items-center justify-center text-center font-display text-[31px] font-bold leading-[1.1] text-ink lining-nums">
                <span className="min-w-0 text-balance [overflow-wrap:anywhere]">{item.title}</span>
              </h3>
              <SpeakerByline sermon={item} className="mx-auto mt-3 text-center" />
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-center gap-2 min-[360px]:gap-3">
          {hasPile && (
            <button type="button" aria-label="Previous sermon" onClick={() => step(-1)} className={ROUND_BUTTON}>
              <ChevronLeft className="size-6" aria-hidden />
            </button>
          )}
          {sermon.videoId ? (
            // One button for both jobs, so focus has somewhere to return to.
            <button ref={triggerRef} type="button" onClick={playing ? onClose : play} className={WATCH_BUTTON}>
              {playing ? <X className="size-4" aria-hidden /> : <Play className="size-4 fill-current" aria-hidden />}
              {playing ? "Close player" : "Watch sermon"}
            </button>
          ) : (
            <a href={sermon.youtubeUrl} target="_blank" rel="noopener noreferrer" className={WATCH_BUTTON}>
              <Play className="size-4 fill-current" aria-hidden /> Watch sermon
            </a>
          )}
          {hasPile && (
            <button type="button" aria-label="Next sermon" onClick={() => sendToBack(-1)} className={ROUND_BUTTON}>
              <ChevronRight className="size-6" aria-hidden />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function FlyerCard({
  sermon,
  depth,
  leaving,
  reducedMotion,
  onSwipe,
  onGone,
}: {
  sermon: FeaturedSermon
  depth: number
  leaving: Direction | null
  reducedMotion: boolean
  onSwipe: (direction: Direction) => void
  onGone: () => void
}) {
  const x = useMotionValue(0)
  const tilt = useTransform(x, [-400, 400], [-14, 14])
  const drag = useRef<{ pointerId: number; startX: number } | null>(null)
  const latestOnGone = useRef(onGone)
  const isTop = depth === 0

  useEffect(() => {
    latestOnGone.current = onGone
  })

  // Fly off, then slide back in under the pile once the card has moved to the back.
  useEffect(() => {
    if (leaving === null) {
      if (x.get() === 0) return
      const back = animate(x, 0, reducedMotion ? INSTANT : SPRING)
      return () => back.stop()
    }

    let cancelled = false
    const off = animate(x, leaving * window.innerWidth, {
      duration: 0.26,
      ease: "easeIn",
      onComplete: () => {
        if (!cancelled) latestOnGone.current()
      },
    })
    return () => {
      cancelled = true
      off.stop()
    }
  }, [leaving, isTop, reducedMotion, x])

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!isTop || leaving !== null || !event.isPrimary || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    x.stop()
    drag.current = { pointerId: event.pointerId, startX: event.clientX - x.get() }
  }

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === event.pointerId) x.set(event.clientX - drag.current.startX)
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return
    drag.current = null
    const distance = x.get()
    // pointercancel means the browser took over, for example to scroll the page.
    if (event.type === "pointerup" && Math.abs(distance) > SWIPE_DISTANCE) onSwipe(distance < 0 ? -1 : 1)
    else animate(x, 0, reducedMotion ? INSTANT : SPRING)
  }

  return (
    <motion.div
      className="absolute w-[86%]"
      style={{ zIndex: POSES.length - depth }}
      initial={{ ...POSES[depth], opacity: 0 }}
      animate={{ ...POSES[depth], opacity: 1 }}
      transition={reducedMotion ? INSTANT : SPRING}
    >
      <motion.div
        style={{ x, rotate: tilt }}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className={cn(
          "touch-pan-y rounded-[6px] border-[5px] border-white bg-white shadow-[var(--shadow-elevated)]",
          isTop && "cursor-grab active:cursor-grabbing",
        )}
      >
        <SermonImage videoId={sermon.videoId} size={depth < 2 ? "large" : "small"} className="rounded-[2px]" />
      </motion.div>
    </motion.div>
  )
}
