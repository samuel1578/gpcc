import { cache } from "react"
import { REVALIDATE_SECONDS } from "@/lib/cache"
import type { Album } from "@/lib/actions/gallery"
import { ALBUM_ID_PATTERN, type AlbumRead } from "@/lib/gallery-read"
import { readAlbum, readAlbums } from "@/lib/gallery-worker"
import { getImageSize } from "@/lib/image-size"
import { HOMEPAGE_PHOTO_LIMIT, SPOTLIGHT_ALBUM_TITLE, toSpotlightImages, type HomepagePhoto } from "@/lib/spotlight"

/** Public read. Throws so ISR keeps serving the last good page. */
export async function getAlbums(): Promise<Album[]> {
    if (!process.env.CLOUDFLARE_WORKER_URL) return []

    const list = await readAlbums({ next: { revalidate: REVALIDATE_SECONDS, tags: ["gallery"] } })
    if (list.status === "error") throw new Error("Failed to load albums")
    return list.albums
}

/** Used when a photo's size cannot be read. */
const FALLBACK_SIZE = { width: 800, height: 1000 }

/** The homepage photos with their sizes. Sizes are cached, and one that cannot be read affects only its photo. */
export async function getSpotlightImages(): Promise<HomepagePhoto[]> {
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
    return Promise.all(
        toSpotlightImages(read.album)
            .slice(0, HOMEPAGE_PHOTO_LIMIT)
            .map(async ({ url, label }) => ({ url, label, ...((await getImageSize(url)) ?? FALLBACK_SIZE) })),
    )
}

/**
 * Pages using this read are rebuilt at most every 5 minutes, so the result of
 * an outage does not stay on a page that is otherwise cached for a day.
 */
const ALBUM_REVALIDATE_SECONDS = 300

/**
 * One album for a public page. Never throws. The album may be hidden: check
 * `visible`, and never pass a hidden album to a Client Component.
 */
export const loadAlbum = cache(async (id: string): Promise<AlbumRead> => {
    if (!ALBUM_ID_PATTERN.test(id)) return { status: "not_found" }

    const read = await readAlbum(
        id,
        { next: { revalidate: ALBUM_REVALIDATE_SECONDS, tags: [`album-${id}`] } },
        { next: { revalidate: ALBUM_REVALIDATE_SECONDS, tags: ["gallery"] } },
    )
    if (read.status === "found" && read.album.title === SPOTLIGHT_ALBUM_TITLE) return { status: "not_found" }
    return read
})

/** Like `loadAlbum`, but hidden albums do not exist. */
export async function loadPublicAlbum(id: string): Promise<AlbumRead> {
    const read = await loadAlbum(id)
    return read.status === "found" && !read.album.visible ? { status: "not_found" } : read
}
