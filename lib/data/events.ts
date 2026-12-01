import { createPublicClient } from "@/lib/supabase/public"
import type { Event } from "@/lib/types/database"

export async function getPublishedEvents() {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("status", "published")
        .order("start_date", { ascending: true })

    if (error) {
        console.error("Error fetching published events:", error)
        return []
    }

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

    if (error) {
        console.error("Error fetching featured events:", error)
        return []
    }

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

    if (error) {
        console.error("Error fetching homepage featured events:", error)
        return []
    }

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

    if (error) {
        console.error("Error fetching event by slug:", error)
        return null
    }

    return data as Event | null
}
