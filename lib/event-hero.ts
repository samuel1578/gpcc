import { isSafeLink, isSitePath } from "@/lib/safe-link"
import type { AlbumRead } from "@/lib/gallery-read"
import type { Event } from "@/lib/types/database"

export type HeroButton = { label: string; href: string }

export type HeroPhoto = {
    url: string
    /** Smaller copies that exist, by width. Empty: only the original. */
    sources: { url: string; width: number }[]
    /** Percentages from the left and the top. */
    focalX: number
    focalY: number
}

/** What the hero shows. The admin form's preview passes unsaved values. */
export type HeroEvent = Pick<Event, "title" | "theme" | "venue" | "start_date" | "end_date" | "cover_image">
    & Partial<Pick<Event, "flyer_background" | "flyer_accent" | "hero_background" | "hero_accent">>

/** Long titles get smaller type, so that a hero still fits a laptop screen and nothing is cut. */
export function getTitleScale(title: string): number {
    const { length } = title
    if (length <= 26) return 1
    if (length <= 48) return 0.84
    if (length <= 80) return 0.68
    return length <= 130 ? 0.56 : 0.44
}

/**
 * The address of the hero photo, or null if it may not be shown. A photo picked
 * from the gallery disappears with its album or when it is removed there; while
 * the gallery cannot be reached, the saved photo is the best information available.
 */
export function getHeroPhotoUrl(
    event: Pick<Event, "hero_photo" | "hero_photo_source" | "gallery_album_id">,
    album: AlbumRead | null,
): string | null {
    if (!event.hero_photo) return null
    if (event.hero_photo_source === "upload") return event.hero_photo
    if (!event.gallery_album_id || !album || album.status === "not_found") return null
    if (album.status === "error") return event.hero_photo
    return album.album.images.some(({ url }) => url === event.hero_photo) ? event.hero_photo : null
}

/** The admin's button, or a link to the gallery. `galleryHref` is null unless the collection is public. */
export function getHeroButton(
    event: Partial<Pick<Event, "button_label" | "button_link">>,
    galleryHref: string | null,
): HeroButton | null {
    const label = event.button_label?.trim()
    const href = event.button_link?.trim()
    if (label && href && (isSafeLink(href) || isSitePath(href))) return { label, href }
    // Half a button is a mistake to fix in the admin, not a reason to show another one.
    if (label || href) return null
    return galleryHref ? { label: "See the photos", href: galleryHref } : null
}
