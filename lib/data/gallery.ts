import { REVALIDATE_SECONDS } from "@/lib/cache"
import type { Album } from "@/lib/actions/gallery"
import type { SpotlightImage } from "@/lib/actions/spotlight"
import { readAlbum, readAlbums } from "@/lib/gallery-worker"
import { SPOTLIGHT_ALBUM_TITLE, toSpotlightImages } from "@/lib/spotlight"

/** Public read. Throws so ISR keeps serving the last good page. */
export async function getAlbums(): Promise<Album[]> {
    if (!process.env.CLOUDFLARE_WORKER_URL) return []

    const list = await readAlbums({ next: { revalidate: REVALIDATE_SECONDS, tags: ["gallery"] } })
    if (list.status === "error") throw new Error("Failed to load albums")
    return list.albums
}

export async function getSpotlightImages(): Promise<SpotlightImage[]> {
    const albums = await getAlbums()
    const spotlight = albums.find((album) => album.title === SPOTLIGHT_ALBUM_TITLE)
    if (!spotlight) return []

    // The album list may omit images, so load the full album.
    const read = await readAlbum(
        spotlight.id,
        { next: { revalidate: REVALIDATE_SECONDS, tags: ["spotlight", `album-${spotlight.id}`] } },
    )
    if (read.status === "not_found") return []
    if (read.status === "error") throw new Error("Failed to load spotlight album")
    return toSpotlightImages(read.album)
}
