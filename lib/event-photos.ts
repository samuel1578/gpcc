import { z } from "zod"
import { ALBUM_ID_PATTERN, type AlbumRead } from "@/lib/gallery-read"
import type { Event, PhotoHighlight } from "@/lib/types/database"

export const MAX_HIGHLIGHTS = 8
export const MAX_ALT_LENGTH = 200

export function isHttpsUrl(value: string): boolean {
    try {
        return new URL(value).protocol === "https:"
    } catch {
        return false
    }
}

export const albumIdSchema = z.string().regex(ALBUM_ID_PATTERN, "Invalid gallery collection")

const highlightSchema = z.object({
    url: z.string().refine(isHttpsUrl, "Highlight photos need an https address"),
    alt: z.string().trim().max(MAX_ALT_LENGTH, `Photo descriptions can have at most ${MAX_ALT_LENGTH} characters`),
})

export const highlightsSchema = z.array(highlightSchema)
    .max(MAX_HIGHLIGHTS, `Choose at most ${MAX_HIGHLIGHTS} highlight photos`)
    .refine((items) => new Set(items.map(({ url }) => url)).size === items.length, "A photo can be highlighted only once")

type EventPhotos = Pick<Event, "gallery_album_id" | "photo_highlights">

/**
 * Read the photo fields of a stored event. Missing or malformed values become
 * null and []: events cached before these columns existed do not have them.
 */
export function readEventPhotos(event: Partial<Record<keyof EventPhotos, unknown>>): EventPhotos {
    const albumId = albumIdSchema.safeParse(event.gallery_album_id)
    const highlights = highlightsSchema.safeParse(event.photo_highlights)
    return {
        gallery_album_id: albumId.success ? albumId.data : null,
        photo_highlights: albumId.success && highlights.success ? highlights.data : [],
    }
}

export function sameHighlights(a: PhotoHighlight[], b: PhotoHighlight[]): boolean {
    return a.length === b.length && a.every(({ url, alt }, index) => url === b[index].url && alt === b[index].alt)
}

export type PublicEventPhotos = {
    photos: PhotoHighlight[]
    /** Set only when the linked collection is public. */
    galleryHref: string | null
}

/** Decide what an event page may show. Nothing else about the album leaves the server. */
export function resolveEventPhotos(title: string, highlights: PhotoHighlight[], read: AlbumRead): PublicEventPhotos {
    if (read.status === "not_found") return { photos: [], galleryHref: null }

    // During an outage the saved highlights are the best information available.
    const stored = read.status === "found" ? new Set(read.album.images.map(({ url }) => url)) : null
    const photos = highlights
        .filter(({ url }) => !stored || stored.has(url))
        .map(({ url, alt }, index) => ({ url, alt: alt || `Photo ${index + 1} from ${title}` }))

    const isPublic = read.status === "found" && read.album.visible
    return { photos, galleryHref: isPublic ? `/gallery/${read.album.id}` : null }
}
