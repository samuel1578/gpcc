"use server"

import { revalidateGallery } from "@/lib/cache"
import { SPOTLIGHT_ALBUM_TITLE, toSpotlightImages } from "@/lib/spotlight"
import { requireAdminAuth } from "@/lib/actions/auth"
import type { ActionResult } from "@/lib/action-result"
import type { GalleryReadError } from "@/lib/gallery-read"
import { applyOrder } from "@/lib/album-images"
import {
    type Album,
    getAlbums,
    getAlbumById,
    createAlbum,
    addImagesToAlbum,
    reorderAlbumImages
} from "./gallery"

export type SpotlightImage = {
    id: string       // use the image's url as its stable id
    url: string
    label: string
    aspect: string   // e.g. "4/5", "4/3", "4/4"
    order: number
}

/** The spotlight page expects failures to be thrown. */
function throwIfFailed(result: ActionResult): void {
    if (!result.ok) throw new Error(result.error)
}

/** Id of the spotlight album, or null if the loaded list does not contain it. */
async function findSpotlightAlbumId(): Promise<string | null> {
    const list = await getAlbums()
    if (list.status === "error") throw new Error(list.error)
    return list.albums.find(a => a.title === SPOTLIGHT_ALBUM_TITLE)?.id ?? null
}

/** For changes to existing images: throws unless the album was loaded. */
async function loadSpotlightAlbum(): Promise<Album> {
    const albumId = await findSpotlightAlbumId()
    if (!albumId) throw new Error("The spotlight album does not exist")

    const read = await getAlbumById(albumId)
    if (read.status !== "found") throw new Error("Could not load the spotlight album")
    return read.album
}

/**
 * 1. getSpotlightImages()
 * - Find the album with title === SPOTLIGHT_ALBUM_TITLE and map its images[].
 * - If the album does not exist, there are no images.
 * - Each GalleryImage's `caption` field stores a JSON string: JSON.stringify({ label, aspect }).
 */
export async function getSpotlightImages(): Promise<{ status: "found"; images: SpotlightImage[] } | GalleryReadError> {
    await requireAdminAuth()

    const list = await getAlbums()
    if (list.status === "error") return list
    const spotlightAlbum = list.albums.find(a => a.title === SPOTLIGHT_ALBUM_TITLE)
    if (!spotlightAlbum) return { status: "found", images: [] }

    // Ensure we have the full album details including images
    const read = await getAlbumById(spotlightAlbum.id)
    if (read.status === "error") return read
    return { status: "found", images: read.status === "found" ? toSpotlightImages(read.album) : [] }
}

/**
 * 2. ensureSpotlightAlbum(): returns the album id, creating the album if needed
 * - Creates it only when the album list loaded and does not contain it.
 */
export async function ensureSpotlightAlbum(): Promise<string> {
    await requireAdminAuth()

    const existingId = await findSpotlightAlbumId()
    if (existingId) return existingId

    const formData = new FormData()
    formData.append("title", SPOTLIGHT_ALBUM_TITLE)
    formData.append("visible", "false")
    formData.append("span", "")
    formData.append("cover_url", "")

    throwIfFailed(await createAlbum(formData))

    // The Worker's create response is not documented here, so look the id up.
    const newId = await findSpotlightAlbumId()
    if (!newId) throw new Error("Spotlight album not found after creating it")
    return newId
}

/**
 * 3. addSpotlightImage(url: string, label: string, aspect: string): void
 * - Call ensureSpotlightAlbum() to get the album id.
 * - Call addImagesToAlbum(albumId, [{ url, caption: JSON.stringify({ label, aspect }) }])
 */
export async function addSpotlightImage(url: string, label: string, aspect: string): Promise<void> {
    await requireAdminAuth()

    const albumId = await ensureSpotlightAlbum()
    throwIfFailed(await addImagesToAlbum(albumId, [{ url, caption: JSON.stringify({ label, aspect }) }]))
    revalidateGallery(albumId)
}

/**
 * 4. updateSpotlightImage(id: string, data: { label?: string; aspect?: string }): void
 * - Load the album; fail if it cannot be loaded.
 * - Find the image where image.url === id, merge in the new label/aspect.
 * - Call reorderAlbumImages(albumId, images) with the full updated array.
 */
export async function updateSpotlightImage(id: string, data: { label?: string; aspect?: string }): Promise<void> {
    await requireAdminAuth()

    const album = await loadSpotlightAlbum()
    if (!album.images.some(img => img.url === id)) throw new Error("This image is no longer in the spotlight")

    const updatedImages = album.images.map(img => {
        if (img.url === id) {
            let currentData = { label: "", aspect: "4/3" }
            try {
                if (img.caption) {
                    currentData = { ...currentData, ...JSON.parse(img.caption) }
                }
            } catch (e) { }

            const newData = {
                label: data.label !== undefined ? data.label : currentData.label,
                aspect: data.aspect !== undefined ? data.aspect : currentData.aspect
            }
            return {
                ...img,
                caption: JSON.stringify(newData)
            }
        }
        return img
    })

    throwIfFailed(await reorderAlbumImages(album.id, updatedImages))
    revalidateGallery(album.id)
}

/**
 * 5. deleteSpotlightImage(id: string): void
 * - Load the album; fail if it cannot be loaded.
 * - Filter out the image where image.url === id.
 * - Call reorderAlbumImages(albumId, filteredImages).
 */
export async function deleteSpotlightImage(id: string): Promise<void> {
    await requireAdminAuth()

    const album = await loadSpotlightAlbum()
    const filteredImages = album.images.filter(img => img.url !== id)
    throwIfFailed(await reorderAlbumImages(album.id, filteredImages))
    revalidateGallery(album.id)
}

/**
 * 6. reorderSpotlightImages(images: SpotlightImage[]): void
 * - Load the album, fail if it cannot be loaded, and apply only the order
 *   from the browser, whose list may be missing recent images or labels.
 */
export async function reorderSpotlightImages(images: SpotlightImage[]): Promise<void> {
    await requireAdminAuth()

    const album = await loadSpotlightAlbum()
    const reordered = applyOrder(album.images, images.map(img => img.url))
    throwIfFailed(await reorderAlbumImages(album.id, reordered))
    revalidateGallery(album.id)
}
