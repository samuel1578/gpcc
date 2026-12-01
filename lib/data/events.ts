import { createPublicClient } from "@/lib/supabase/public"
import type { Event } from "@/lib/types/database"

export async function getPublishedEvents() {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("status", "published")
        .order("start_date", { ascending: true })

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load published events: ${error.code}`)

    return data as Event[]
}

export async function getFeaturedEvents() {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("status", "published")
        .eq("featured", true)
        .order("start_date", { ascending: true })

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load featured events: ${error.code}`)

    return data as Event[]
}

export async function getHomepageFeaturedEvents() {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("status", "published")
        .eq("is_homepage_featured", true)
        .order("start_date", { ascending: true })

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load homepage featured events: ${error.code}`)

    return data as Event[]
}

export async function getEventBySlug(slug: string): Promise<Event | null> {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle()

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load event by slug: ${error.code}`)

    return data as Event | null
}
