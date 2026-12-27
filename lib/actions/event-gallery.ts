"use server"

import { createAlbum } from "@/lib/actions/gallery"
import { actionFailure, type ActionFailure } from "@/lib/action-result"
import { denyNonAdmin } from "@/lib/auth/deny-non-admin"
import { revalidateEvents } from "@/lib/cache"
import { createClient } from "@/lib/supabase/server"

/** `problem` is set when the album was created but not linked to the event. */
export type CreateEventAlbumResult = { ok: true; albumId: string | null; problem?: string } | ActionFailure

/** Link an album to an event that has none. Changes no other field. */
async function linkAlbum(eventId: string, albumId: string): Promise<boolean> {
    try {
        const supabase = await createClient()
        const { data, error } = await supabase
            .from("events")
            .update({ gallery_album_id: albumId })
            .eq("id", eventId)
            .is("gallery_album_id", null)
            .select("slug")
            .maybeSingle()

        if (error || !data) {
            console.error("Event album link error:", error?.code ?? "no row updated")
            return false
        }
        revalidateEvents(data.slug)
        return true
    } catch (error) {
        console.error("Event album link error:", (error as Error)?.message)
        return false
    }
}

/** Create a hidden album and link it to the event. */
export async function createEventAlbum(eventId: string, formData: FormData): Promise<CreateEventAlbumResult> {
    const denied = await denyNonAdmin()
    if (denied) return denied

    try {
        const supabase = await createClient()
        const { data: event, error } = await supabase
            .from("events")
            .select("gallery_album_id")
            .eq("id", eventId)
            .single()

        if (error) {
            console.error("Event read error:", error.code, error.message)
            return actionFailure("The event could not be loaded, so nothing was created.")
        }
        if (event.gallery_album_id) return actionFailure("This event already has a gallery collection. Nothing was created.")
    } catch (error) {
        console.error("Event read error:", (error as Error)?.message)
        return actionFailure("The event could not be loaded, so nothing was created.")
    }

    formData.set("visible", "false")
    const created = await createAlbum(formData)
    if (!created.ok) return created

    const { albumId } = created
    if (!albumId) {
        return { ok: true, albumId, problem: "The album was created, but it could not be identified with certainty, so it was not linked." }
    }
    if (!(await linkAlbum(eventId, albumId))) {
        return { ok: true, albumId, problem: "The album was created, but linking it to the event failed." }
    }
    return { ok: true, albumId }
}
