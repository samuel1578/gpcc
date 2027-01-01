import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { HighlightPhotos } from "./highlight-photos"
import { FALLBACK_SIZE } from "@/lib/data/gallery"
import type { PublicEventPhotos } from "@/lib/event-photos"
import { getImageSize } from "@/lib/image-size"

/** The chosen photos in their own proportions, and a link to the collection if it is public. */
export async function PhotoHighlights({ title, photos, galleryHref }: PublicEventPhotos & { title: string }) {
    if (photos.length === 0 && !galleryHref) return null

    const sizedPhotos = await Promise.all(photos.map(async ({ url, alt }) => (
        { url, alt, ...(await getImageSize(url) ?? FALLBACK_SIZE) }
    )))

    return (
        <section aria-labelledby="event-photos" className="space-y-6 rounded-3xl border border-black/5 bg-white p-5 text-ink shadow-[var(--shadow-soft)] sm:p-8 lg:p-10">
            <div className="flex flex-col gap-4 border-b border-black/5 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <h2 id="event-photos" className="font-display text-2xl font-bold sm:text-3xl">
                    {photos.length > 0 ? "Photo Highlights" : "Event photos"}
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
            {sizedPhotos.length > 0 && <HighlightPhotos photos={sizedPhotos} label={`Photo highlights from ${title}`} />}
        </section>
    )
}
