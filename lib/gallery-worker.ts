import type { Album, GalleryImage } from "@/lib/actions/gallery"
import { GALLERY_UNREACHABLE, type AlbumListRead, type AlbumRead } from "@/lib/gallery-read"

/** Server only. Callers choose the caching: public reads are cached, admin reads are not. */
type ReadOptions = Pick<RequestInit, "cache" | "next">

/** A stalled gallery must not hold up a page. */
const READ_TIMEOUT_MS = 8000

type Reply = { status: number; body: unknown } | null

async function readWorker(path: string, options: ReadOptions): Promise<Reply> {
    if (!process.env.CLOUDFLARE_WORKER_URL) return null
    try {
        const res = await fetch(`${process.env.CLOUDFLARE_WORKER_URL}${path}`, {
            ...options,
            headers: { "Authorization": `Bearer ${process.env.CLOUDFLARE_WORKER_SECRET}` },
            signal: AbortSignal.timeout(READ_TIMEOUT_MS),
        })
        return { status: res.status, body: res.ok ? await res.json() : null }
    } catch {
        return null
    }
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null
}

function isImage(value: unknown): value is GalleryImage {
    return isRecord(value) && typeof value.url === "string"
}

/** The album list may omit images, so a missing list becomes an empty one. */
function toAlbum(value: unknown): Album | null {
    if (!isRecord(value) || typeof value.id !== "string" || typeof value.title !== "string") return null
    const images = Array.isArray(value.images) ? value.images.filter(isImage) : []
    return {
        id: value.id,
        title: value.title,
        span: typeof value.span === "string" ? value.span : "",
        cover_url: typeof value.cover_url === "string" ? value.cover_url : "",
        visible: value.visible === true,
        image_count: typeof value.image_count === "number" ? value.image_count : images.length,
        images,
    }
}

export async function readAlbums(options: ReadOptions): Promise<AlbumListRead> {
    const reply = await readWorker("/albums", options)
    if (!Array.isArray(reply?.body)) {
        console.error("Failed to load albums:", reply?.status ?? "unreachable")
        return GALLERY_UNREACHABLE
    }

    const albums = reply.body.map(toAlbum).filter((album) => album !== null)
    if (albums.length !== reply.body.length) {
        console.error("Failed to load albums: unexpected response")
        return GALLERY_UNREACHABLE
    }
    return { status: "found", albums }
}

/** Rate limits, gateway and Cloudflare errors say nothing about the album asked for. */
function isOutage(status: number): boolean {
    return status === 429 || status > 500
}

/**
 * `listOptions` is used when the reply is neither an album nor a 404. How the
 * Worker answers for an unknown id is not documented, so only the album list
 * can then tell a missing album from an outage.
 */
export async function readAlbum(id: string, options: ReadOptions, listOptions = options): Promise<AlbumRead> {
    const reply = await readWorker(`/albums/${encodeURIComponent(id)}`, options)
    if (reply?.status === 404) return { status: "not_found" }

    const album = toAlbum(reply?.body)
    // An album read without its photos must not pass for an empty album.
    const isComplete = album !== null && (album.images.length > 0 || album.image_count === 0)
    if (album?.id === id && isComplete) return { status: "found", album }

    console.error("Failed to load an album:", reply?.status ?? "unreachable")
    // The list may be an older cached copy, so do not consult it in an outage.
    if (!reply || isOutage(reply.status)) return GALLERY_UNREACHABLE

    const list = await readAlbums(listOptions)
    if (list.status === "error" || list.albums.some((item) => item.id === id)) return GALLERY_UNREACHABLE
    return { status: "not_found" }
}
