const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/
const ID_AFTER_PATH = new Set(["embed", "live", "shorts", "v"])

/** Add https:// when an admin pastes a link without it. */
export function withProtocol(url: string): string {
    const trimmed = url.trim()
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

/** Reads the video ID from watch, youtu.be, embed, live and shorts links. */
export function extractYouTubeId(url: string): string | null {
    let parsed: URL
    try {
        parsed = new URL(withProtocol(url))
    } catch {
        return null
    }

    const host = parsed.hostname.replace(/^(www|m|music)\./, "")
    const [first, second] = parsed.pathname.split("/").filter(Boolean)

    let id: string | null | undefined = null
    if (host === "youtu.be") id = first
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
        id = ID_AFTER_PATH.has(first) ? second : parsed.searchParams.get("v")
    }

    return id && VIDEO_ID.test(id) ? id : null
}

/** mqdefault is left out on purpose: YouTube adds black side bars to some flyers at that size. */
export type ThumbnailSize = "hqdefault" | "sddefault" | "maxresdefault"

/** Change this one value to resize every large flyer. maxresdefault is sharper but shows side bars on some flyers. */
export const LARGE_THUMBNAIL: ThumbnailSize = "sddefault"

/** YouTube makes this size for every video. */
export const SMALL_THUMBNAIL: ThumbnailSize = "hqdefault"

export function buildThumbnailUrl(youtubeId: string, size: ThumbnailSize = SMALL_THUMBNAIL): string {
    return `https://img.youtube.com/vi/${youtubeId}/${size}.jpg`
}
