"use server"

import { revalidateGallery } from "@/lib/cache"
import { requireAdminAuth } from "@/lib/actions/auth"
import { LOGIN_EXPIRED, actionFailure, type ActionFailure, type ActionResult } from "@/lib/action-result"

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

async function denyNonAdmin(): Promise<ActionFailure | null> {
    try {
        await requireAdminAuth()
        return null
    } catch {
        return LOGIN_EXPIRED
    }
}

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
export async function getAlbums(): Promise<Album[]> {
    await requireAdminAuth()

    if (!WORKER_URL) return []
    try {
        const res = await fetch(`${WORKER_URL}/albums`, {
            headers: {
                "Authorization": `Bearer ${process.env.CLOUDFLARE_WORKER_SECRET}`
            },
            cache: "no-store"
        })
        if (!res.ok) return []
        return res.json()
    } catch (error) {
        console.error("Failed to fetch albums:", error)
        return []
    }
}

export async function getAlbumById(id: string): Promise<Album | null> {
    await requireAdminAuth()

    if (!WORKER_URL) return null
    try {
        const res = await fetch(`${WORKER_URL}/albums/${id}`, {
            headers: {
                "Authorization": `Bearer ${process.env.CLOUDFLARE_WORKER_SECRET}`
            },
            cache: "no-store"
        })
        if (!res.ok) return null
        return res.json()
    } catch (error) {
        console.error(`Failed to fetch album ${id}:`, error)
        return null
    }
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
    const result = await sendToWorker(`/albums/${id}`, "PATCH", "Could not update the album", { title, span, cover_url, visible })
    if (result.ok) revalidateGallery(id)
    return result
}

export async function deleteAlbum(id: string): Promise<ActionResult> {
    const denied = await denyNonAdmin()
    if (denied) return denied

    const result = await sendToWorker(`/albums/${id}`, "DELETE", "Could not delete the album")
    if (result.ok) revalidateGallery(id)
    return result
}

export async function addImagesToAlbum(id: string, images: GalleryImage[]): Promise<void> {
    await requireAdminAuth()

    if (!WORKER_URL) throw new Error("Worker URL not configured")

    const res = await fetch(`${WORKER_URL}/albums/${id}/images`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.CLOUDFLARE_WORKER_SECRET}`
        },
        body: JSON.stringify({ images })
    })

    if (!res.ok) throw new Error("Failed to add images")

    revalidateGallery(id)
}

export async function deleteImageFromAlbum(id: string, imageUrl: string): Promise<void> {
    await requireAdminAuth()

    if (!WORKER_URL) throw new Error("Worker URL not configured")

    const res = await fetch(`${WORKER_URL}/albums/${id}/images/${encodeURIComponent(imageUrl)}`, {
        method: "DELETE",
        headers: {
            "Authorization": `Bearer ${process.env.CLOUDFLARE_WORKER_SECRET}`
        }
    })

    if (!res.ok) throw new Error("Failed to delete image")

    revalidateGallery(id)
}

export async function reorderAlbumImages(id: string, images: GalleryImage[]): Promise<void> {
    await requireAdminAuth()

    if (!WORKER_URL) throw new Error("Worker URL not configured")

    const res = await fetch(`${WORKER_URL}/albums/${id}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.CLOUDFLARE_WORKER_SECRET}`
        },
        body: JSON.stringify({ images, image_count: images.length })
    })

    if (!res.ok) throw new Error("Failed to reorder images")

    revalidateGallery(id)
}
