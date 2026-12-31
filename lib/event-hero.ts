import { isSafeLink, isSitePath } from "@/lib/safe-link"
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
