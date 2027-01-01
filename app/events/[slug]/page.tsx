import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "next/link"
import { ChevronLeft, Clock, MapPin, Navigation } from "lucide-react"
import { PhotoHighlights } from "../_components/photo-highlights"
import { EventHero } from "@/components/events/event-hero"
import { EventDetailsText } from "@/components/events/rich-text"
import { ScriptureBlock } from "@/components/events/scripture-block"
import { getEventBySlug, getPublishedEvents } from "@/lib/data/events"
import { getSizedPhoto, loadAlbum } from "@/lib/data/gallery"
import { getHeroButton, getHeroPhotoUrl, type HeroPhoto } from "@/lib/event-hero"
import { resolveEventPhotos } from "@/lib/event-photos"
import type { AlbumRead } from "@/lib/gallery-read"
import { getImageSize } from "@/lib/image-size"
import { SITE } from "@/lib/site"
import type { Event } from "@/lib/types/database"

export const revalidate = 86400
export const dynamicParams = true

/** Shared instead of a flyer by events that have none; the same picture as the rest of the site. */
const DEFAULT_SHARE_IMAGE = { url: "/images/hero/hero22.webp", width: 1920, height: 1280, alt: SITE.name }

const PANEL = "rounded-3xl border border-black/5 bg-white p-6 text-ink shadow-[var(--shadow-soft)] sm:p-8 lg:p-10"

export async function generateStaticParams() {
    const events = await getPublishedEvents()
    return events.map((event) => ({ slug: event.slug }))
}

interface EventDetailPageProps {
    params: Promise<{
        slug: string
    }>
}

export async function generateMetadata({ params }: EventDetailPageProps): Promise<Metadata> {
    const { slug } = await params
    const event = await getEventBySlug(slug)

    if (!event) {
        return {
            title: "Event Not Found | GPCC",
            robots: {
                index: false,
            },
        }
    }

    // The small copy: some apps ignore large pictures.
    const flyer = event.cover_thumbnail || event.cover_image
    const image = flyer ? { url: flyer, alt: `Flyer for ${event.title}`, ...await getImageSize(flyer) } : DEFAULT_SHARE_IMAGE
    const description = event.short_description ?? undefined

    // These replace the site's own previews completely, so they repeat what all pages share.
    return {
        title: `${event.title} | GPCC`,
        description,
        alternates: {
            canonical: `/events/${slug}`,
        },
        openGraph: {
            type: "website",
            locale: "en_GH",
            siteName: `${SITE.name} (${SITE.shortName})`,
            url: `/events/${slug}`,
            title: event.title,
            description,
            images: [image],
        },
        twitter: {
            card: "summary_large_image",
            title: event.title,
            description,
            images: [image],
        },
    }
}

async function getHeroPhoto(event: Event, album: AlbumRead | null): Promise<HeroPhoto | null> {
    const url = getHeroPhotoUrl(event, album)
    if (!url) return null
    // Only uploaded photos have smaller copies.
    const sources = event.hero_photo_source === "upload" ? (await getSizedPhoto(url)).sources : []
    return { url, sources, focalX: event.hero_focal_x, focalY: event.hero_focal_y }
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
    const { slug } = await params
    const event = await getEventBySlug(slug)

    if (!event) {
        notFound()
    }

    const album = event.gallery_album_id ? await loadAlbum(event.gallery_album_id) : null
    const { photos, galleryHref } = album
        ? resolveEventPhotos(event.title, event.photo_highlights, album)
        : { photos: [], galleryHref: null }
    const [flyerSize, heroPhoto] = await Promise.all([getImageSize(event.cover_image), getHeroPhoto(event, album)])
    const venue = event.venue?.trim()

    return (
        <article>
            <EventHero
                // Only what the hero shows: these values are sent to the browser.
                event={{
                    title: event.title,
                    theme: event.theme,
                    venue: event.venue,
                    start_date: event.start_date,
                    end_date: event.end_date,
                    cover_image: event.cover_image,
                    flyer_background: event.flyer_background,
                    flyer_accent: event.flyer_accent,
                    hero_background: event.hero_background,
                    hero_accent: event.hero_accent,
                }}
                flyerSize={flyerSize}
                photo={heroPhoto}
                button={getHeroButton(event, galleryHref)}
                top={(
                    <Link href="/events" className="inline-flex min-h-8 items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline">
                        <ChevronLeft className="h-4 w-4" aria-hidden /> Back to Events
                    </Link>
                )}
            />

            {/* The site background is dark below 1024px and light above, so all text sits on white panels. */}
            <div className="mx-auto max-w-[1400px] space-y-6 px-4 pb-20 pt-10 sm:px-6 lg:space-y-8 lg:px-10 lg:pb-24 lg:pt-14">
                <ScriptureBlock event={event} />

                <div className={venue ? "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)] lg:gap-8" : undefined}>
                    <section aria-labelledby="event-details" className={PANEL}>
                        <h2 id="event-details" className="border-b border-black/5 pb-3 font-display text-2xl font-bold sm:text-3xl">
                            Event Details
                        </h2>
                        <div className="mt-5 max-w-[70ch] space-y-5 text-[17px] leading-relaxed text-ink-muted">
                            {event.short_description && <p className="text-lg text-ink">{event.short_description}</p>}
                            <EventDetailsText event={event} />
                        </div>
                    </section>

                    {venue && (
                        <section aria-labelledby="event-venue" className={PANEL}>
                            <h2 id="event-venue" className="font-display text-2xl font-bold">Venue</h2>
                            <p className="mt-3 flex items-start gap-2.5 text-[17px] leading-relaxed">
                                <MapPin className="mt-1 h-5 w-5 shrink-0 text-red-600" aria-hidden />
                                <span className="min-w-0 break-words">{venue}</span>
                            </p>
                            <a
                                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-red-700"
                            >
                                <Navigation className="h-4 w-4" aria-hidden /> Get directions
                            </a>
                        </section>
                    )}
                </div>

                <Schedule event={event} />
                <PhotoHighlights title={event.title} photos={photos} galleryHref={galleryHref} />
            </div>
        </article>
    )
}

function Schedule({ event }: { event: Event }) {
    const items: { day: string; title: string; time: string }[] = Array.isArray(event.schedule) ? event.schedule : []
    if (items.length === 0) return null

    return (
        <section aria-labelledby="event-schedule" className={PANEL}>
            <h2 id="event-schedule" className="border-b border-black/5 pb-3 font-display text-2xl font-bold sm:text-3xl">
                {event.event_type === "season_event" ? "Fasting & Prayer Schedule" : "Agenda & Schedule"}
            </h2>
            <ol className="ml-1.5 mt-6 space-y-6 border-l-2 border-red-600/20 pl-6">
                {items.map((item, index) => (
                    <li key={index} className="relative flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                        <span aria-hidden className="absolute -left-[32px] top-1.5 h-3.5 w-3.5 rounded-full border-4 border-white bg-red-600 ring-1 ring-red-600/30" />
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-red-700">{item.day}</p>
                            <h3 className="break-words font-display text-xl font-bold leading-tight">{item.title}</h3>
                        </div>
                        <p className="flex shrink-0 items-center gap-2 font-semibold text-ink-muted">
                            <Clock className="h-4 w-4 text-red-600" aria-hidden /> {item.time}
                        </p>
                    </li>
                ))}
            </ol>
        </section>
    )
}
