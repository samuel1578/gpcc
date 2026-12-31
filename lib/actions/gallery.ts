"use server"

import { revalidateGallery } from "@/lib/cache"
import { denyNonAdmin } from "@/lib/auth/deny-non-admin"
import { actionFailure, type ActionFailure, type ActionResult } from "@/lib/action-result"
import { clearAlbumLinks, readLinkedEvents, type LinkedEvent } from "@/lib/album-links"
import { findCreatedAlbumId, findTitleConflict, isUsableAlbumTitle } from "@/lib/album-titles"
import { ALBUM_ID_PATTERN, readError, type AlbumListRead, type AlbumOptionsRead, type AlbumRead, type GalleryReadError } from "@/lib/gallery-read"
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

/** `albumId` is null when the album exists but its id could not be determined. */
export type CreateAlbumResult = { ok: true; albumId: string | null } | ActionFailure

/** `warning` is set when the album is gone but events may still point to it. */
export type DeleteAlbumResult = { ok: true; warning?: string } | ActionFailure

/** Send a change to the Worker. `failure` starts the message shown to the admin. */
async function requestWorker(path: string, method: "POST" | "PATCH" | "DELETE", failure: string, body?: object): Promise<{ ok: true; reply: unknown } | ActionFailure> {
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
        // The change is done; an unreadable reply does not undo it.
        if (res.ok) return { ok: true, reply: await res.json().catch(() => null) }

        console.error("Gallery Worker rejected a change:", method, res.status)
        return actionFailure(`${failure}: the gallery service returned an error (${res.status}).`)
    } catch {
        console.error("Gallery Worker unreachable:", method)
        return actionFailure(`${failure}: the gallery service could not be reached.`)
    }
}

async function sendToWorker(...args: Parameters<typeof requestWorker>): Promise<ActionResult> {
    const result = await requestWorker(...args)
    return result.ok ? { ok: true } : result
}

/** The album id in a create reply, if it has one. The reply's shape is not documented. */
function albumIdFromReply(reply: unknown): string | null {
    if (typeof reply !== "object" || reply === null) return null
    const source = "album" in reply && typeof reply.album === "object" && reply.album !== null ? reply.album : reply
    return "id" in source && typeof source.id === "string" && ALBUM_ID_PATTERN.test(source.id) ? source.id : null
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

export async function createAlbum(formData: FormData): Promise<CreateAlbumResult> {
    const denied = await denyNonAdmin()
    if (denied) return denied

    const title = String(formData.get("title") ?? "").trim()
    const span = formData.get("span") as string
    const cover_url = formData.get("cover_url") as string
    const visible = formData.get("visible") === "true"

    if (!isUsableAlbumTitle(title)) return actionFailure("The title needs at least one letter (A-Z) or number.")

    // Ids come from titles, so a repeated title might overwrite an album.
    const before = await getAlbums()
    if (before.status === "error") {
        if (before.code === "unauthorized") return { ok: false, code: before.code, error: before.error }
        return actionFailure("The existing albums could not be checked, so nothing was created. Please try again.")
    }
    const conflict = findTitleConflict(title, before.albums)
    if (conflict) {
        return actionFailure(`"${conflict.title}" (${conflict.id}) already uses this name. Choose a different title, for example with the year.`)
    }

    const result = await requestWorker("/albums", "POST", "Could not create the album", { title, span, cover_url, visible })
    if (!result.ok) return result

    // Trust the returned id unless the album list shows that it is something else.
    const replyId = albumIdFromReply(result.reply)
    // A returned id that was already in use means the Worker reused an album.
    if (before.albums.some(({ id }) => id === replyId)) {
        revalidateGallery(replyId ?? undefined)
        return { ok: true, albumId: null }
    }
    const after = await getAlbums()
    const albumId = after.status === "error" || after.albums.some(({ id }) => id === replyId)
        ? replyId
        : findCreatedAlbumId(title, before.albums, after.albums)

    revalidateGallery(albumId ?? undefined)
    return { ok: true, albumId }
}

/**
 * Why a change to an album's title or visibility, or its deletion, is refused.
 * The homepage finds its photos by the spotlight album's title, so that album
 * stays as it is and no other album may take the title. Refuses if the albums
 * cannot be checked.
 */
async function refuseSpotlightChange(id: string, change: "delete" | Partial<AlbumSettings>): Promise<ActionFailure | null> {
    const list = await readAlbums({ cache: "no-store" })
    if (list.status === "error") return actionFailure("The album could not be checked, so nothing was changed. Please try again.")

    const isSpotlight = list.albums.some((album) => album.id === id && album.title === SPOTLIGHT_ALBUM_TITLE)
    if (change === "delete") {
        return isSpotlight ? actionFailure("The homepage spotlight album cannot be deleted.") : null
    }
    if (!isSpotlight) {
        return change.title?.trim() === SPOTLIGHT_ALBUM_TITLE ? actionFailure("This title is reserved for the homepage spotlight.") : null
    }
    if (change.title !== undefined && change.title !== SPOTLIGHT_ALBUM_TITLE) return actionFailure("The homepage spotlight album cannot be renamed.")
    if (change.visible) return actionFailure("The homepage spotlight album must stay hidden from the public gallery.")
    return null
}

export async function updateAlbum(id: string, data: Partial<AlbumSettings>): Promise<ActionResult> {
    const denied = await denyNonAdmin()
    if (denied) return denied

    // Pick the fields: a settings save must never carry a photo list.
    const { title, span, cover_url, visible } = data
    const refused = await refuseSpotlightChange(id, { title, visible })
    if (refused) return refused

    const result = await sendToWorker(`/albums/${encodeURIComponent(id)}`, "PATCH", "Could not update the album", { title, span, cover_url, visible })
    if (result.ok) revalidateGallery(id)
    return result
}

/** Events to name before an album is deleted. */
export async function getLinkedEvents(albumId: string): Promise<{ status: "found"; events: LinkedEvent[] } | GalleryReadError> {
    const denied = await denyNonAdmin()
    if (denied) return readError(denied)

    const events = await readLinkedEvents(albumId)
    if (!events) return readError(actionFailure("The events linked to this album could not be loaded. Nothing was deleted."))
    return { status: "found", events }
}

export async function deleteAlbum(id: string): Promise<DeleteAlbumResult> {
    const denied = await denyNonAdmin()
    if (denied) return denied

    const refused = await refuseSpotlightChange(id, "delete")
    if (refused) return refused

    const result = await sendToWorker(`/albums/${encodeURIComponent(id)}`, "DELETE", "Could not delete the album")
    if (!result.ok) return result

    revalidateGallery(id)
    if (await clearAlbumLinks(id)) return { ok: true }
    return {
        ok: true,
        warning: "Some events may still be linked to it. Their pages show no photos. Open each event and choose \"No collection\".",
    }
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
