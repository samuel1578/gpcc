"use server"

import { revalidateGallery } from "@/lib/cache"
import { denyNonAdmin } from "@/lib/auth/deny-non-admin"
import { actionFailure, type ActionResult } from "@/lib/action-result"
import { ALBUM_ID_PATTERN, readError, type AlbumListRead, type AlbumOptionsRead, type AlbumRead } from "@/lib/gallery-read"
import { readAlbum, readAlbums } from "@/lib/gallery-worker"
import { SPOTLIGHT_ALBUM_TITLE } from "@/lib/spotlight"

const WORKER_URL = process.env.CLOUDFLARE_WORKER_URL

export type GalleryImage = {
    url: string
    caption: string
}

export type Album = {
    id: string           // slugified title e.g. "sunday-worship-2025"
    title: string
    span: string         // tailwind classes: "default", "wide", "featured"
    cover_url: string
    visible: boolean
    image_count: number
    images: GalleryImage[]
}

/** Album fields that can be saved without touching its photos. */
export type AlbumSettings = Pick<Album, "title" | "span" | "cover_url" | "visible">

/** Send a change to the Worker. `failure` starts the message shown to the admin. */
async function sendToWorker(path: string, method: "POST" | "PATCH" | "DELETE", failure: string, body?: object): Promise<ActionResult> {
    if (!WORKER_URL) return actionFailure(`${failure}: the gallery service is not configured.`)

    try {
        const res = await fetch(`${WORKER_URL}${path}`, {
            method,
            headers: {
                ...(body ? { "Content-Type": "application/json" } : {}),
                "Authorization": `Bearer ${process.env.CLOUDFLARE_WORKER_SECRET}`
            },
            body: body ? JSON.stringify(body) : undefined
        })
        if (res.ok) return { ok: true }

        console.error("Gallery Worker rejected a change:", method, res.status)
        return actionFailure(`${failure}: the gallery service returned an error (${res.status}).`)
    } catch {
        console.error("Gallery Worker unreachable:", method)
        return actionFailure(`${failure}: the gallery service could not be reached.`)
    }
}

// Admin reads are uncached: spotlight mutations read, modify and write back.
export async function getAlbums(): Promise<AlbumListRead> {
    const denied = await denyNonAdmin()
    if (denied) return readError(denied)

    return readAlbums({ cache: "no-store" })
}

/** Collections an event can link to: hidden ones included, the spotlight excluded. */
export async function getAlbumOptions(): Promise<AlbumOptionsRead> {
    const list = await getAlbums()
    if (list.status === "error") return list

    return {
        status: "found",
        albums: list.albums
            .filter(({ id, title }) => title !== SPOTLIGHT_ALBUM_TITLE && ALBUM_ID_PATTERN.test(id))
            .map(({ id, title, visible, image_count }) => ({ id, title, visible, image_count })),
    }
}

export async function getAlbumById(id: string): Promise<AlbumRead> {
    const denied = await denyNonAdmin()
    if (denied) return readError(denied)

    return readAlbum(id, { cache: "no-store" })
}

export async function createAlbum(formData: FormData): Promise<ActionResult> {
    const denied = await denyNonAdmin()
    if (denied) return denied

    const title = formData.get("title") as string
    const span = formData.get("span") as string
    const cover_url = formData.get("cover_url") as string
    const visible = formData.get("visible") === "true"

    const result = await sendToWorker("/albums", "POST", "Could not create the album", { title, span, cover_url, visible })
    if (result.ok) revalidateGallery()
    return result
}

export async function updateAlbum(id: string, data: Partial<AlbumSettings>): Promise<ActionResult> {
    const denied = await denyNonAdmin()
    if (denied) return denied

    // Pick the fields: a settings save must never carry a photo list.
    const { title, span, cover_url, visible } = data
    const result = await sendToWorker(`/albums/${encodeURIComponent(id)}`, "PATCH", "Could not update the album", { title, span, cover_url, visible })
    if (result.ok) revalidateGallery(id)
    return result
}

export async function deleteAlbum(id: string): Promise<ActionResult> {
    const denied = await denyNonAdmin()
    if (denied) return denied

    const result = await sendToWorker(`/albums/${encodeURIComponent(id)}`, "DELETE", "Could not delete the album")
    if (result.ok) revalidateGallery(id)
    return result
}

export async function addImagesToAlbum(id: string, images: GalleryImage[]): Promise<ActionResult> {
    const denied = await denyNonAdmin()
    if (denied) return denied

    const result = await sendToWorker(`/albums/${encodeURIComponent(id)}/images`, "POST", "Could not add the photos", { images })
    if (result.ok) revalidateGallery(id)
    return result
}

export async function deleteImageFromAlbum(id: string, imageUrl: string): Promise<ActionResult> {
    const denied = await denyNonAdmin()
    if (denied) return denied

    const result = await sendToWorker(`/albums/${encodeURIComponent(id)}/images/${encodeURIComponent(imageUrl)}`, "DELETE", "Could not remove the photo")
    if (result.ok) revalidateGallery(id)
    return result
}

/** Replaces the album's whole photo list: `images` must be complete and current. */
export async function reorderAlbumImages(id: string, images: GalleryImage[]): Promise<ActionResult> {
    const denied = await denyNonAdmin()
    if (denied) return denied

    const result = await sendToWorker(`/albums/${encodeURIComponent(id)}`, "PATCH", "Could not save the photo order", { images, image_count: images.length })
    if (result.ok) revalidateGallery(id)
    return result
}
