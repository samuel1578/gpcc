import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { PhotoGrid } from "@/components/gallery/photo-grid"
import { Reveal } from "@/components/motion/reveal"
import { loadAlbum } from "@/lib/data/gallery"
import { resolveEventPhotos } from "@/lib/event-photos"
import type { Event } from "@/lib/types/database"
import { cn } from "@/lib/utils"

interface PhotoHighlightsProps {
    event: Pick<Event, "title" | "gallery_album_id" | "photo_highlights">
    theme: "light" | "dark"
}

export async function PhotoHighlights({ event, theme }: PhotoHighlightsProps) {
    if (!event.gallery_album_id) return null

    const read = await loadAlbum(event.gallery_album_id)
    const { photos, galleryHref } = resolveEventPhotos(event.title, event.photo_highlights, read)
    if (photos.length === 0 && !galleryHref) return null

    const isDark = theme === "dark"
    const heading = photos.length > 0 ? "Photo Highlights" : "Event photos"

    return (
        <section aria-labelledby="event-photos" className="space-y-6">
            <Reveal>
                <div className={cn(
                    "flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-center sm:justify-between",
                    isDark ? "border-white/10" : "border-black/5",
                )}>
                    <h2 id="event-photos" className={cn("font-display text-2xl font-bold", isDark ? "text-white" : "text-ink")}>
                        {heading}
                    </h2>
                    {galleryHref && (
                        <Link
                            href={galleryHref}
                            className="inline-flex w-fit items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700"
                        >
                            View full gallery <ArrowRight className="h-4 w-4" aria-hidden />
                        </Link>
                    )}
                </div>
            </Reveal>
            {photos.length > 0 && <PhotoGrid photos={photos} label={`Photo highlights from ${event.title}`} />}
        </section>
    )
}
