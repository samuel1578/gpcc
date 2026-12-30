"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { ArrowRight } from "lucide-react"
import { EditableSection, EditableText } from "@/components/design-mode/editable"
import { PageContainer } from "@/components/layout/page-container"
import { Reveal } from "@/components/motion/reveal"
import { cn } from "@/lib/utils"
import { FlyerStack } from "./flyer-stack"
import { WatchRoom } from "./watch-room"
import type { FeaturedSermon, Layout } from "./types"

/**
 * Section colours, in one place.
 * Below 1024px the page background is navy; from 1024px it is light blue.
 * If desktop gets the navy background too, delete the "lg:" line.
 */
const SECTION_COLOURS = cn(
  "[--fs-heading:#fff] [--fs-link:#fff] [--fs-eyebrow:var(--accent-gold-light)]",
  "lg:[--fs-heading:#12234a] lg:[--fs-link:#12234a] lg:[--fs-eyebrow:#b80009]",
  "[--fs-panel:#f8faff] [--fs-navy:#12234a] [--fs-hover:#e3eaf6] [--fs-button:#d00010]",
  "[--fs-ring:var(--accent-gold)] [--fs-panel-shadow:var(--shadow-elevated)]",
)

export function FeaturedSermonsSection({ sermons }: { sermons: FeaturedSermon[] }) {
  const [activeIndex, setActiveIndex] = useState(0)
  /** The layout whose player is open. One value, so two players can never exist. */
  const [playing, setPlaying] = useState<Layout | null>(null)
  const [announcement, setAnnouncement] = useState("")

  const roomTrigger = useRef<HTMLButtonElement>(null)
  const stackTrigger = useRef<HTMLButtonElement>(null)
  const returnFocusTo = useRef<Layout | null>(null)

  const count = sermons.length
  const active = Math.min(activeIndex, count - 1)

  // Rotating a tablet or resizing across 1024px hides the open player, so stop it.
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)")
    const stop = () => setPlaying(null)
    desktop.addEventListener("change", stop)
    return () => desktop.removeEventListener("change", stop)
  }, [])

  // The desktop play button only exists again once the player has gone.
  useEffect(() => {
    if (playing !== null || returnFocusTo.current === null) return
    const trigger = returnFocusTo.current === "room" ? roomTrigger : stackTrigger
    returnFocusTo.current = null
    trigger.current?.focus()
  }, [playing])

  const goTo = (index: number) => {
    const next = ((index % count) + count) % count
    if (next === active) return
    const sermon = sermons[next]
    setPlaying(null)
    setActiveIndex(next)
    setAnnouncement(`Sermon ${next + 1} of ${count}: ${sermon.title}${sermon.speaker ? `, ${sermon.speaker.name}` : ""}`)
  }

  const closePlayer = () => {
    returnFocusTo.current = playing
    setPlaying(null)
  }

  return (
    <EditableSection
      id="home.featured-sermons"
      label="Featured Sermons"
      pageKey="home"
      // Clip, not hidden: cards fly off the side without cutting shadows above and below.
      className={cn("w-full overflow-x-clip", SECTION_COLOURS)}
    >
      <PageContainer className="py-10">
        <div className="mx-auto max-w-[560px] lg:max-w-[1140px]">
          <div className="lg:flex lg:items-end lg:justify-between lg:gap-8">
            <Reveal className="text-center lg:text-left">
              <p
                className="font-display font-semibold text-[var(--fs-eyebrow)]"
                style={{ fontSize: "clamp(1.15rem,1.8vw,1.5rem)" }}
              >
                Featured sermons
              </p>
              <EditableText
                id="home.featured-sermons.heading"
                label="Featured Sermons Heading"
                pageKey="home"
                as="h2"
                className="mt-2 h-section text-[var(--fs-heading)]"
              >
                The Word for today.
              </EditableText>
            </Reveal>
            <AllSermonsLink className="hidden shrink-0 lg:inline-flex" />
          </div>

          <WatchRoom
            sermons={sermons}
            activeIndex={active}
            playing={playing === "room"}
            triggerRef={roomTrigger}
            onSelect={goTo}
            onPlay={() => setPlaying("room")}
            onClose={closePlayer}
          />
          <FlyerStack
            sermons={sermons}
            activeIndex={active}
            playing={playing === "stack"}
            triggerRef={stackTrigger}
            onStep={(step) => goTo(active + step)}
            onPlay={() => setPlaying("stack")}
            onClose={closePlayer}
          />

          <div className="mt-5 text-center lg:hidden">
            <AllSermonsLink className="inline-flex" />
          </div>
        </div>

        <p className="sr-only" aria-live="polite">{announcement}</p>
      </PageContainer>
    </EditableSection>
  )
}

function AllSermonsLink({ className }: { className?: string }) {
  return (
    <Link
      href="/media-center/sermons"
      className={cn(
        "min-h-[44px] items-center gap-1.5 rounded-md px-2 text-[15px] font-semibold text-[var(--fs-link)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current",
        className,
      )}
    >
      View all sermons <ArrowRight className="size-4" aria-hidden />
    </Link>
  )
}
