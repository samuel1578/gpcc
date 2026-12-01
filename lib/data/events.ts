import { cache } from "react"
import { cachedRead } from "@/lib/cache"
import { createPublicClient } from "@/lib/supabase/public"
import type { Event } from "@/lib/types/database"

export const getPublishedEvents = cachedRead(async () => {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("status", "published")
        .order("start_date", { ascending: true })

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load published events: ${error.code}`)

    return data as Event[]
}, ["getPublishedEvents"], ["events"])

export const getFeaturedEvents = cachedRead(async () => {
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
}, ["getFeaturedEvents"], ["events"])

export const getHomepageFeaturedEvents = cachedRead(async () => {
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
}, ["getHomepageFeaturedEvents"], ["events"])

async function loadEventBySlug(slug: string): Promise<Event | null> {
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

/** Deduplicated per request: generateMetadata and the page share one read. */
export const getEventBySlug = cache(async (slug: string): Promise<Event | null> => {
    // Cache tags are limited to 256 characters.
    if (slug.length > 200) return null

    return cachedRead(loadEventBySlug, ["getEventBySlug"], ["events", `event:${slug}`])(slug)
})
