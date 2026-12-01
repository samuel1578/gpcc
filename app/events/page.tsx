import { PageHero } from "@/components/layout/page-hero"
import { ParallaxContent } from "@/components/layout/parallax-content"
import { EventsList } from "./_components/events-list"
import { getPublishedEvents } from "@/lib/data/events"
import { SITE } from "@/lib/site"
import { Metadata } from "next"

export const revalidate = 86400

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

export default async function EventsPage() {
  const events = await getPublishedEvents()

  return (
    <>
      <PageHero
        pageKey="events"
        eyebrow="Events"
        title="Come and see what God is doing."
        description="Conferences, retreats, outreach weekends, and community gatherings — all year long."
        variant="light"
        backgroundImage="/images/events/evhero.jpg"
        imageStrip
      />
      <ParallaxContent>
        <EventsList events={events} renderedAt={new Date().toISOString()} />
      </ParallaxContent>
    </>
  )
}
