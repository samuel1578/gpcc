import type { GalleryImage } from "@/lib/actions/gallery"

/**
 * Sort `images` by the position of their URL in `urls`. Images missing from
 * `urls` go last. Never adds or drops an image, so an old order is safe to apply.
 */
export function applyOrder(images: GalleryImage[], urls: string[]): GalleryImage[] {
    const position = new Map(urls.map((url, index) => [url, index]))
    return images
        .map((image, index) => ({ image, rank: position.get(image.url) ?? urls.length + index }))
        .sort((a, b) => a.rank - b.rank)
        .map(({ image }) => image)
}

const lastSave = new Map<string, Promise<unknown>>()

/** Run saves for one album one at a time, in the order they were requested. */
export function enqueueAlbumSave<T>(albumId: string, save: () => Promise<T>): Promise<T> {
    const previous = lastSave.get(albumId) ?? Promise.resolve()
    const current = previous.then(save, save)
    lastSave.set(albumId, current)

    const forget = () => {
        if (lastSave.get(albumId) === current) lastSave.delete(albumId)
    }
    current.then(forget, forget)
    return current
}
