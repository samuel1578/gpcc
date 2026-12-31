import { cache } from "react"
import { cachedRead } from "@/lib/cache"
import { createPublicClient } from "@/lib/supabase/public"
import { readEventPhotos } from "@/lib/event-photos"
import type { Event } from "@/lib/types/database"

const HOME_COLUMNS = "id, title, slug, event_type, theme, venue, start_date, cover_image, featured"
// created_at and updated_at feed the sitemap.
const LIST_COLUMNS = "id, title, slug, event_type, theme, venue, start_date, cover_image, featured, end_date, short_description, created_at, updated_at, cover_thumbnail"
const DETAIL_COLUMNS = "id, title, slug, event_type, theme, venue, start_date, cover_image, featured, end_date, short_description, full_description, scripture, schedule, gallery_album_id, photo_highlights, "
    + "hero_photo, hero_photo_source, hero_focal_x, hero_focal_y, flyer_background, flyer_accent, hero_background, hero_accent, cover_thumbnail, "
    + "scripture_text, scripture_translation, button_label, button_link, details_rich"
// The columns are part of each cache key, so rows cached before a column was added are not reused.

export const getPublishedEvents = cachedRead(async () => {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("events")
        .select(LIST_COLUMNS)
        .eq("status", "published")
        .order("start_date", { ascending: true })

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load published events: ${error.code}`)

    return data as Event[]
}, ["getPublishedEvents", LIST_COLUMNS], ["events"])

export const getFeaturedEvents = cachedRead(async () => {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("events")
        .select(LIST_COLUMNS)
        .eq("status", "published")
        .eq("featured", true)
        .order("start_date", { ascending: true })

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load featured events: ${error.code}`)

    return data as Event[]
}, ["getFeaturedEvents", LIST_COLUMNS], ["events"])

export const getHomepageFeaturedEvents = cachedRead(async () => {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("events")
        .select(HOME_COLUMNS)
        .eq("status", "published")
        .eq("is_homepage_featured", true)
        .order("start_date", { ascending: true })

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load homepage featured events: ${error.code}`)

    return data as Event[]
}, ["getHomepageFeaturedEvents", HOME_COLUMNS], ["events"])

async function loadEventBySlug(slug: string): Promise<Event | null> {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("events")
        .select(DETAIL_COLUMNS)
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle()

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load event by slug: ${error.code}`)

    return data as unknown as Event | null
}

/** Deduplicated per request: generateMetadata and the page share one read. */
export const getEventBySlug = cache(async (slug: string): Promise<Event | null> => {
    // Cache tags are limited to 256 characters.
    if (slug.length > 200) return null

    const event = await cachedRead(loadEventBySlug, ["getEventBySlug", DETAIL_COLUMNS], ["events", `event:${slug}`])(slug)
    return event && { ...event, ...readEventPhotos(event) }
})
