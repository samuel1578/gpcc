import { revalidatePath, revalidateTag, unstable_cache } from "next/cache"

/** Public content is refreshed daily, or immediately after an admin change. */
export const REVALIDATE_SECONDS = 86400

export function cachedRead<Args extends unknown[], T>(
    read: (...args: Args) => Promise<T>,
    key: string[],
    tags: string[],
) {
    return unstable_cache(read, key, { tags, revalidate: REVALIDATE_SECONDS })
}

/** expire: 0 so admins see their change at once instead of stale content. */
function expireTags(...tags: string[]) {
    for (const tag of tags) revalidateTag(tag, { expire: 0 })
}

export function revalidateEvents(...slugs: (string | null | undefined)[]) {
    expireTags("events")
    for (const slug of new Set(slugs)) {
        if (!slug) continue
        expireTags(`event:${slug}`)
        revalidatePath(`/events/${slug}`)
    }
    revalidatePath("/")
    revalidatePath("/events")
    revalidatePath("/sitemap.xml")
    revalidatePath("/admin/events")
}

export function revalidateTestimonies() {
    expireTags("testimonies")
    revalidatePath("/")
    revalidatePath("/about/testimonies")
    revalidatePath("/admin/testimonies")
}

export function revalidateSermons() {
    expireTags("sermons")
    revalidatePath("/")
    revalidatePath("/media-center/sermons")
    revalidatePath("/admin/sermons")
}

/** Covers the homepage too: its spotlight is stored as a gallery album. */
export function revalidateGallery(albumId?: string) {
    expireTags("gallery", "spotlight")
    if (albumId) {
        expireTags(`album-${albumId}`)
        revalidatePath(`/gallery/${albumId}`)
        revalidatePath(`/admin/gallery/${albumId}`)
    }
    revalidatePath("/")
    revalidatePath("/gallery")
    revalidatePath("/admin/gallery")
    revalidatePath("/admin/gallery/spotlight")
}
