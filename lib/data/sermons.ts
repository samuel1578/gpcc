import { cachedRead } from "@/lib/cache"
import { createPublicClient } from "@/lib/supabase/public"
import type { Sermon } from "@/lib/types/database"

const COLUMNS = "id, title, youtube_url, thumbnail_url"
const MAX_SPOTLIGHT_SERMONS = 6

export const getSermons = cachedRead(async () => {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("sermons")
        .select(COLUMNS)
        .order("created_at", { ascending: false })

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load sermons: ${error.code}`)

    return data as Sermon[]
}, ["getSermons"], ["sermons"])

/**
 * Public read of all spotlighted sermons (homepage Featured Sermons).
 * Returns an array of at most 6 sermons, newest first; empty array when
 * none are selected. Never returns null.
 */
export const getSpotlightSermons = cachedRead(async () => {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("sermons")
        // "*" so this works before and after the speaker columns exist.
        .select("*")
        .eq("is_spotlight", true)
        .order("created_at", { ascending: false })
        .limit(MAX_SPOTLIGHT_SERMONS)

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load spotlight sermons: ${error.code}`)

    return data as Sermon[]
}, ["getSpotlightSermons"], ["sermons"])
