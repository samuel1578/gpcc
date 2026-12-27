"use server"

import { createClient } from "@/lib/supabase/server"
import { getEventBySlug as getPublicEventBySlug } from "@/lib/data/events"
import type { Event, PhotoHighlight } from "@/lib/types/database"
import { requireAdminAuth } from "@/lib/actions/auth"
import { getAlbumById } from "@/lib/actions/gallery"
import { denyNonAdmin } from "@/lib/auth/deny-non-admin"
import { actionFailure, type ActionFailure, type ActionResult } from "@/lib/action-result"
import { readEventPhotos, sameHighlights } from "@/lib/event-photos"
import { SPOTLIGHT_ALBUM_TITLE } from "@/lib/spotlight"
import type { z } from "zod"
import { revalidateEvents } from "@/lib/cache"
import { eventPatchSchema, eventSchema, type EventFormValues } from "@/lib/validations/event"

/**
 * Reusable backend query functions for Events.
 * All functions use the server-side Supabase client.
 */

export async function getAllEvents() {
    await requireAdminAuth()
    const supabase = await createClient()

    const { data, error } = await supabase
        .from("events")
        .select("*")
        .order("start_date", { ascending: false })

    if (error) {
        console.error("Error fetching all events:", error.code, error.message)
        return []
    }

    return data as Event[]
}

export async function getEventBySlug(slug: string, admin = false) {
    if (!admin) return getPublicEventBySlug(slug)

    await requireAdminAuth()

    const supabase = await createClient()

    const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("slug", slug)
        .single()

    if (error) {
        if (error.code !== 'PGRST116') {
            console.error(`Error fetching event with slug ${slug}:`, error.code, error.message)
        }
        return null
    }

    return data as Event
}

export async function getEventById(id: string) {
    await requireAdminAuth()
    const supabase = await createClient()

    const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("id", id)
        .single()

    if (error) {
        console.error(`Error fetching event with ID ${id}:`, error.code, error.message)
        return null
    }

    return { ...data, ...readEventPhotos(data) } as Event
}

/**
 * Admin specific helper to get counts for the dashboard
 */
export async function getEventsCount() {
    await requireAdminAuth()
    const supabase = await createClient()

    const { count, error } = await supabase
        .from("events")
        .select("*", { count: "exact", head: true })

    if (error) {
        console.error("Error getting events count:", error.code, error.message)
        return 0
    }

    return count || 0
}

/**
 * Mutations
 */

async function deleteImageFromStorage(url: string | null) {
    if (!url || !url.includes("events")) return

    try {
        const supabase = await createClient()
        // Extract filename from public URL
        const parts = url.split("/")
        const fileName = parts[parts.length - 1]

        if (fileName && fileName.includes(".")) {
            console.log("Cleaning up event storage object:", fileName)
            await supabase.storage
                .from("events")
                .remove([`events/posters/${fileName}`])
        }
    } catch (error) {
        console.error("Storage cleanup failed:", (error as Error)?.message)
    }
}

/** Check a changed album link or highlight list against the gallery. */
async function checkEventPhotos(albumId: string | null, highlights: PhotoHighlight[]): Promise<ActionFailure | null> {
    if (!albumId) {
        return highlights.length > 0 ? actionFailure("Highlight photos need a gallery collection.") : null
    }

    const read = await getAlbumById(albumId)
    if (read.status === "error") {
        if (read.code === "unauthorized") return { ok: false, code: read.code, error: read.error }
        return actionFailure("The gallery could not be reached, so the photo changes could not be checked. Nothing was saved. Please try again.")
    }
    if (read.status === "not_found") return actionFailure("The selected gallery collection no longer exists. Remove it or choose another.")
    if (read.album.title === SPOTLIGHT_ALBUM_TITLE) return actionFailure("The homepage spotlight cannot be linked to an event.")

    const urls = new Set(read.album.images.map(({ url }) => url))
    const missing = highlights.filter(({ url }) => !urls.has(url)).length
    if (missing > 0) return actionFailure(`${missing} highlight photo(s) are not in the selected collection. Remove them and save again.`)
    return null
}

function saveFailure(error: { code: string; message: string }): ActionFailure {
    if (error.code === "23505") return actionFailure("An event with this slug already exists.")
    return actionFailure(`The event could not be saved (${error.code || "no response"}).`)
}

export async function createEvent(values: EventFormValues): Promise<ActionResult> {
    const denied = await denyNonAdmin()
    if (denied) return denied

    const parsed = eventSchema.safeParse(values)
    if (!parsed.success) return actionFailure(parsed.error.errors[0].message)
    const validatedFields = parsed.data

    try {
        const invalidPhotos = await checkEventPhotos(validatedFields.gallery_album_id ?? null, validatedFields.photo_highlights ?? [])
        if (invalidPhotos) return invalidPhotos

        const supabase = await createClient()
        const { error } = await supabase
            .from("events")
            .insert([validatedFields])
            .select("id")
            .single()

        if (error) {
            console.error("Supabase event create error:", error.code, error.message)
            return saveFailure(error)
        }

        revalidateEvents(validatedFields.slug)
        return { ok: true }
    } catch (error) {
        console.error("Action createEvent error:", (error as Error)?.message)
        return actionFailure("The event could not be saved. Please try again.")
    }
}

export async function updateEvent(id: string, values: EventFormValues | z.infer<typeof eventPatchSchema>): Promise<ActionResult> {
    const denied = await denyNonAdmin()
    if (denied) return denied

    if (!id) return actionFailure("Event ID is required")

    const patch = eventPatchSchema.safeParse(values)
    const parsed = patch.success ? patch : eventSchema.safeParse(values)
    if (!parsed.success) return actionFailure(parsed.error.errors[0].message)
    const updatePayload: Partial<EventFormValues> = { ...parsed.data }

    try {
        const supabase = await createClient()

        // Needed for image replacement and to see whether the photos changed
        const { data: existing, error: readFailure } = await supabase
            .from("events")
            .select("cover_image, slug, gallery_album_id, photo_highlights")
            .eq("id", id)
            .single()

        if (readFailure) {
            console.error("Supabase event read error:", readFailure.code, readFailure.message)
            return actionFailure("The event could not be loaded, so nothing was saved.")
        }

        const current = readEventPhotos(existing)
        const albumId = updatePayload.gallery_album_id === undefined ? current.gallery_album_id : updatePayload.gallery_album_id
        const highlights = updatePayload.photo_highlights ?? current.photo_highlights

        if (albumId === current.gallery_album_id && sameHighlights(highlights, current.photo_highlights)) {
            // Unchanged: skip the gallery, so other edits still save during an outage.
            delete updatePayload.gallery_album_id
            delete updatePayload.photo_highlights
        } else {
            const invalidPhotos = await checkEventPhotos(albumId, highlights)
            if (invalidPhotos) return invalidPhotos
            updatePayload.gallery_album_id = albumId
            updatePayload.photo_highlights = highlights
        }

        const { data, error } = await supabase
            .from("events")
            .update(updatePayload)
            .eq("id", id)
            .select("slug")
            .single()

        if (error) {
            console.error("Supabase event update error:", error.code, error.message)
            return saveFailure(error)
        }

        // Cleanup old image if replaced
        if (existing.cover_image && updatePayload.cover_image && existing.cover_image !== updatePayload.cover_image) {
            await deleteImageFromStorage(existing.cover_image)
        }

        revalidateEvents(existing.slug, data.slug)
        return { ok: true }
    } catch (error) {
        console.error("Action updateEvent error:", (error as Error)?.message)
        return actionFailure("The event could not be saved. Please try again.")
    }
}

export async function deleteEvent(id: string): Promise<ActionResult> {
    const denied = await denyNonAdmin()
    if (denied) return denied

    if (!id) return actionFailure("Event ID is required")

    try {
        const supabase = await createClient()

        // Get existing to cleanup storage
        const { data: existing } = await supabase
            .from("events")
            .select("cover_image, slug")
            .eq("id", id)
            .single()

        const { error } = await supabase
            .from("events")
            .delete()
            .eq("id", id)

        if (error) {
            console.error("Supabase event delete error:", error.code, error.message)
            return actionFailure(`The event could not be deleted (${error.code || "no response"}).`)
        }

        if (existing?.cover_image) {
            await deleteImageFromStorage(existing.cover_image)
        }

        revalidateEvents(existing?.slug)
        return { ok: true }
    } catch (error) {
        console.error("Action deleteEvent error:", (error as Error)?.message)
        return actionFailure("The event could not be deleted. Please try again.")
    }
}
