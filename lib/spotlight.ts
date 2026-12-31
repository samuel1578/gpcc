import type { Album } from "@/lib/actions/gallery"
import type { SpotlightImage } from "@/lib/actions/spotlight"

export const SPOTLIGHT_ALBUM_TITLE = "__homepage_spotlight__"

/** The homepage shows this many photos, in admin order. */
export const HOMEPAGE_PHOTO_LIMIT = 16

/** A photo as the homepage shows it, with its real size in pixels. */
export type HomepagePhoto = Pick<SpotlightImage, "url" | "label"> & {
    width: number
    height: number
    /** Files the browser can choose from, smallest first. Empty when there is only the original. */
    sources: { url: string; width: number }[]
}

/**
 * Captions saved on the Spotlight page are JSON: { label }, and { aspect } on
 * older photos. The album page saves a filename instead, which has no fields.
 */
export function readCaptionFields(caption: string | null | undefined): Record<string, unknown> {
    try {
        const data: unknown = JSON.parse(caption ?? "")
        return typeof data === "object" && data !== null && !Array.isArray(data) ? { ...data } : {}
    } catch {
        return {}
    }
}

export function toSpotlightImages(album: Pick<Album, "images">): SpotlightImage[] {
    return (album.images ?? []).map((img, index) => {
        const { label } = readCaptionFields(img.caption)
        return {
            id: img.url,
            url: img.url,
            label: typeof label === "string" ? label : "",
            order: index
        }
    })
}
