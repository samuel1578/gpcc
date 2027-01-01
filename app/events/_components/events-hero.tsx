"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { FlyerWall } from "./flyer-wall"
import { formatEventDates, splitEvents } from "@/lib/event-dates"
import type { WallFlyer } from "@/lib/event-wall"
import type { Event } from "@/lib/types/database"
import { cn } from "@/lib/utils"

interface EventsHeroProps {
    events: Pick<Event, "slug" | "title" | "start_date" | "end_date">[]
    flyers: WallFlyer[]
    renderedAt: string
    /** Where "Browse all events" leads on this page. */
    listId: string
}

export function EventsHero({ events, flyers, renderedAt, listId }: EventsHeroProps) {
    // The page is cached: start with the time it was made, then use the visitor's clock.
    const [now, setNow] = useState(() => new Date(renderedAt))
    useEffect(() => setNow(new Date()), [])

    const { upcoming, past } = splitEvents(events, now)
    const event = upcoming[0] ?? past[0]

    return (
        <section className="relative isolate overflow-clip bg-[#0f1f38] pt-[var(--header-height)] text-white">
            <div className="relative mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:flex lg:min-h-[min(700px,calc(100svh-var(--header-height)))] lg:items-center lg:px-10 lg:py-6">
                <div className={cn("relative z-10 space-y-6 lg:space-y-[clamp(12px,3svh,28px)]", flyers.length > 0 ? "lg:w-[46%]" : "max-w-3xl")}>
                    <div className="space-y-3">
                        <p className="label-cap text-[var(--accent-gold-light)]">Events</p>
                        <h1 className="font-display text-balance text-[clamp(38px,10vw,60px)] font-semibold leading-[1.03] tracking-tight lg:text-[clamp(38px,min(4.6vw,10svh),84px)]">
                            Come and see what God is doing.
                        </h1>
                        <p className="max-w-xl text-pretty text-[clamp(16px,1.25vw,20px)] leading-relaxed text-white/85">
                            Conferences, retreats, outreach weekends, and community gatherings — all year long.
                        </p>
                    </div>

                    {event && (
                        <Link
                            href={`/events/${event.slug}`}
                            className="group flex max-w-xl items-center justify-between gap-4 rounded-2xl border border-white/20 bg-white/10 px-5 py-4 outline-none transition-colors hover:bg-white/15 focus-visible:ring-4 focus-visible:ring-white/60"
                        >
                            <span className="min-w-0">
                                <span className="block text-xs font-semibold uppercase tracking-widest text-[var(--accent-gold-light)]">
                                    {upcoming.length > 0 ? "Next event" : "Most recent event"}
                                </span>
                                <span
                                    className={cn(
                                        "mt-1 block break-words font-display font-semibold lining-nums leading-tight",
                                        event.title.length > 80 ? "text-[17px]" : "text-[clamp(20px,1.7vw,26px)]",
                                    )}
                                >
                                    {event.title}
                                </span>
                                <span className="mt-1 block text-sm text-white/85">{formatEventDates(event)}</span>
                            </span>
                            <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden />
                        </Link>
                    )}

                    <a
                        href={`#${listId}`}
                        className="inline-flex min-h-12 items-center justify-center rounded-xl bg-red-600 px-7 py-3 font-semibold text-white shadow-lg outline-none transition-colors hover:bg-red-700 focus-visible:ring-4 focus-visible:ring-white/60"
                    >
                        Browse all events
                    </a>
                </div>
            </div>
            <FlyerWall flyers={flyers} />
        </section>
    )
}
