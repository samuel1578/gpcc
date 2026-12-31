import { revalidateEvents } from "@/lib/cache"
import { createClient } from "@/lib/supabase/server"

/** Server only. Callers must check for an admin first. */
export type LinkedEvent = { id: string; title: string }

/** Events linked to an album, drafts included, or null if they could not be loaded. */
export async function readLinkedEvents(albumId: string): Promise<LinkedEvent[] | null> {
    try {
        const supabase = await createClient()
        const { data, error } = await supabase
            .from("events")
            .select("id, title")
            .eq("gallery_album_id", albumId)
            .order("start_date", { ascending: false })

        if (error) {
            console.error("Linked events read error:", error.code, error.message)
            return null
        }
        return data
    } catch (error) {
        console.error("Linked events read error:", (error as Error)?.message)
        return null
    }
}

/** Remove a deleted album, and hero photos taken from it, from its events. Returns false if any may remain. */
export async function clearAlbumLinks(albumId: string): Promise<boolean> {
    try {
        const supabase = await createClient()

        // First, because the album link is what identifies these photos.
        const { error: heroError } = await supabase
            .from("events")
            .update({ hero_photo: null, hero_photo_source: null, hero_focal_x: 50, hero_focal_y: 50 })
            .eq("gallery_album_id", albumId)
            .eq("hero_photo_source", "gallery")

        if (heroError) {
            console.error("Album hero photo cleanup error:", heroError.code, heroError.message)
            return false
        }

        const { data, error } = await supabase
            .from("events")
            .update({ gallery_album_id: null, photo_highlights: [] })
            .eq("gallery_album_id", albumId)
            .select("slug")

        if (error) {
            console.error("Album link cleanup error:", error.code, error.message)
            return false
        }
        if (data.length > 0) revalidateEvents(...data.map(({ slug }) => slug as string))
    } catch (error) {
        console.error("Album link cleanup error:", (error as Error)?.message)
        return false
    }

    // A row the policies do not allow us to update is skipped without an error.
    const remaining = await readLinkedEvents(albumId)
    return remaining !== null && remaining.length === 0
}
