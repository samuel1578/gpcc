import { createPublicClient } from "@/lib/supabase/public"
import type { Sermon } from "@/lib/types/database"

const MAX_SPOTLIGHT_SERMONS = 6

export async function getSermons(): Promise<Sermon[]> {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("sermons")
        .select("*")
        .order("created_at", { ascending: false })

    if (error) {
        console.error("Error fetching sermons:", error)
        return []
    }

    return (data as Sermon[]) ?? []
}

/**
 * Public read of all spotlighted sermons (homepage Featured Sermons).
 * Returns an array of at most 6 sermons, newest first; empty array when
 * none are selected. Never returns null.
 */
export async function getSpotlightSermons(): Promise<Sermon[]> {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("sermons")
        .select("*")
        .eq("is_spotlight", true)
        .order("created_at", { ascending: false })
        .limit(MAX_SPOTLIGHT_SERMONS)

    if (error) {
        console.error("Error fetching spotlight sermons:", error)
        return []
    }

    return (data as Sermon[]) ?? []
}
