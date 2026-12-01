import type { Album } from "@/lib/actions/gallery"
import type { SpotlightImage } from "@/lib/actions/spotlight"

export const SPOTLIGHT_ALBUM_TITLE = "__homepage_spotlight__"

/** Each image's caption stores JSON: { label, aspect }. */
export function toSpotlightImages(album: Pick<Album, "images">): SpotlightImage[] {
    return (album.images ?? []).map((img, index) => {
        let label = ""
        let aspect = "4/3"
        try {
            if (img.caption) {
                const data = JSON.parse(img.caption)
                label = data.label || ""
                aspect = data.aspect || "4/3"
            }
        } catch (e) {
            // Fallback for legacy/malformed
        }
        return {
            id: img.url,
            url: img.url,
            label,
            aspect,
            order: index
        }
    })
}
