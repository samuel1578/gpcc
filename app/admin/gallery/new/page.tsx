import { requireAdminPage } from "@/lib/auth/admin"
import Link from "next/link"
import { getEventById } from "@/lib/actions/events"
import { collectionTitleForEvent } from "@/lib/album-titles"
import { AlbumForm } from "@/components/admin/album-form"
import { Reveal } from "@/components/motion/reveal"

export const metadata = {
    title: "New Album | GPCC Admin",
}

interface NewAlbumPageProps {
    searchParams: Promise<{ eventId?: string | string[] }>
}

export default async function NewAlbumPage({ searchParams }: NewAlbumPageProps) {
    const { eventId } = await searchParams
    const forEvent = typeof eventId === "string" ? eventId : null
    await requireAdminPage(forEvent ? `/admin/gallery/new?eventId=${encodeURIComponent(forEvent)}` : "/admin/gallery/new")

    const event = forEvent ? await getEventById(forEvent) : null
    const problem = !forEvent
        ? null
        : !event
            ? "The event could not be loaded."
            : event.gallery_album_id
                ? `"${event.title}" already has a gallery collection.`
                : null

    return (
        <div className="space-y-8">
            <Reveal>
                <div>
                    <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
                        New Album
                    </h1>
                    <p className="text-ink-muted">
                        {event ? `Create a gallery collection for "${event.title}".` : "Create a new event album for the gallery."}
                    </p>
                </div>
            </Reveal>

            {problem ? (
                <p role="alert" className="text-ink-muted">
                    {problem}{" "}
                    <Link href={event ? `/admin/events/${event.id}/edit` : "/admin/events"} className="font-semibold text-red-600 underline">
                        {event ? "Back to the event" : "Back to events"}
                    </Link>
                </p>
            ) : (
                <AlbumForm
                    event={event ? {
                        id: event.id,
                        title: event.title,
                        collectionTitle: collectionTitleForEvent(event.title, event.start_date),
                    } : undefined}
                />
            )}
        </div>
    )
}
