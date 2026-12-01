import { REVALIDATE_SECONDS } from "@/lib/cache"
import type { Album } from "@/lib/actions/gallery"
import type { SpotlightImage } from "@/lib/actions/spotlight"
import { SPOTLIGHT_ALBUM_TITLE, toSpotlightImages } from "@/lib/spotlight"

/** Public Worker read. Throws so ISR keeps serving the last good page. */
async function fetchWorker(path: string, tags: string[]): Promise<Response> {
    return fetch(`${process.env.CLOUDFLARE_WORKER_URL}${path}`, {
        headers: {
            "Authorization": `Bearer ${process.env.CLOUDFLARE_WORKER_SECRET}`
        },
        next: { revalidate: REVALIDATE_SECONDS, tags },
    })
}

export async function getAlbums(): Promise<Album[]> {
    if (!process.env.CLOUDFLARE_WORKER_URL) return []

    const res = await fetchWorker("/albums", ["gallery"])
    if (!res.ok) throw new Error(`Failed to load albums: ${res.status}`)
    return res.json()
}

export async function getSpotlightImages(): Promise<SpotlightImage[]> {
    const albums = await getAlbums()
    const spotlight = albums.find((album) => album.title === SPOTLIGHT_ALBUM_TITLE)
    if (!spotlight) return []

    // The album list may omit images, so load the full album.
    const res = await fetchWorker(`/albums/${spotlight.id}`, ["spotlight", `album-${spotlight.id}`])
    if (res.status === 404) return []
    if (!res.ok) throw new Error(`Failed to load spotlight album: ${res.status}`)
    return toSpotlightImages(await res.json())
}
