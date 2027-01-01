import { ParallaxContent } from "@/components/layout/parallax-content"
import { EventsHero } from "./_components/events-hero"
import { EventsList } from "./_components/events-list"
import { getPublishedEvents } from "@/lib/data/events"
import { WALL_LIMIT, type WallFlyer } from "@/lib/event-wall"
import { getImageSize } from "@/lib/image-size"
import { SITE } from "@/lib/site"
import type { Event } from "@/lib/types/database"
import { Metadata } from "next"

export const revalidate = 86400

const LIST_ID = "all-events"

export const metadata: Metadata = {
  title: "Events",
  description: `Upcoming events, conferences, and gatherings at ${SITE.name}.`,
  alternates: {
    canonical: "/events",
  },
  openGraph: {
    url: "/events",
  },
}

/** The newest events' flyers, in their small copies where those exist. */
function getWallFlyers(events: Event[]): Promise<WallFlyer[]> {
  const newest = events
    .filter((event) => event.cover_image)
    .sort((a, b) => (b.start_date ?? "").localeCompare(a.start_date ?? ""))
    .slice(0, WALL_LIMIT)

  return Promise.all(newest.map(async ({ id, cover_image, cover_thumbnail }) => {
    const url = cover_thumbnail || cover_image!
    return { id, url, size: await getImageSize(url) }
  }))
}

export default async function EventsPage() {
  const events = await getPublishedEvents()
  const renderedAt = new Date().toISOString()

  return (
    <>
      <EventsHero
        events={events.map(({ slug, title, start_date, end_date }) => ({ slug, title, start_date, end_date }))}
        flyers={await getWallFlyers(events)}
        renderedAt={renderedAt}
        listId={LIST_ID}
      />
      <ParallaxContent>
        <div id={LIST_ID} className="scroll-mt-[var(--header-height)]">
          <EventsList events={events} renderedAt={renderedAt} />
        </div>
      </ParallaxContent>
    </>
  )
}
