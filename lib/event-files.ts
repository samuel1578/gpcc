import { createClient } from "@/lib/supabase/server"

const BUCKET = "events"
/** The folder flyers and their small copies are uploaded to. Nothing else is ever removed. */
const FOLDER = "events/posters/"

/** Path of a flyer in our storage bucket, or null for any other address. */
export function getEventFilePath(url: string): string | null {
    const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${BUCKET}/`
    if (!url.startsWith(base + FOLDER)) return null
    try {
        const path = decodeURIComponent(url.slice(base.length).split(/[?#]/)[0])
        const name = path.slice(FOLDER.length)
        return name && !name.includes("/") ? path : null
    } catch {
        return null
    }
}

/**
 * Remove flyer files that no event uses any more. Server only: call it after an
 * admin's change was saved. Returns a message for the admin if a file may remain.
 */
export async function removeUnusedEventFiles(urls: (string | null | undefined | false)[]): Promise<string | undefined> {
    let left = 0

    for (const url of new Set(urls)) {
        const path = url && getEventFilePath(url)
        if (!url || !path) continue

        try {
            const supabase = await createClient()

            // File names are random, so any event that mentions this one uses it.
            // Wildcards in a name can only match more events, which keeps the file.
            const name = url.split(/[?#]/)[0].split("/").pop()
            const uses = await Promise.all((["cover_image", "cover_thumbnail"] as const).map((column) =>
                supabase.from("events").select("id").like(column, `%${name}%`).limit(1)
            ))
            const failed = uses.find(({ error }) => error)?.error
            if (failed) throw new Error(`usage check: ${failed.code}`)
            if (uses.some(({ data }) => data && data.length > 0)) continue

            // Storage skips a file it may not remove without an error.
            const { data, error } = await supabase.storage.from(BUCKET).remove([path])
            if (error) throw error
            if (data.length === 0) throw new Error("nothing was removed")
        } catch (error) {
            console.error("Event file cleanup failed:", path, (error as Error)?.message)
            left++
        }
    }

    if (left === 0) return undefined
    return `${left === 1 ? "An old flyer file" : `${left} old flyer files`} could not be removed from storage and may still open at its direct address.`
}
