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

/** Remove a deleted album from its events. Returns false if any link may remain. */
export async function clearAlbumLinks(albumId: string): Promise<boolean> {
    try {
        const supabase = await createClient()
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
