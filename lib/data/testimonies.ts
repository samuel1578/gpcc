import { cachedRead } from "@/lib/cache"
import { createPublicClient } from "@/lib/supabase/public"
import type { Testimony } from "@/lib/types/database"

/** Public reads must never send a confidential person's name to the browser. */
function hideConfidentialName(testimony: Testimony): Testimony {
    return testimony.is_confidential ? { ...testimony, person_name: null } : testimony
}

export const getPublishedTestimonials = cachedRead(async () => {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("testimonies")
        .select("id, title, slug, person_name, person_role, category, excerpt, content, quote, scripture_reference, cover_image_url, is_confidential")
        .eq("is_published", true)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false })

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load published testimonials: ${error.code}`)

    return (data as Testimony[]).map(hideConfidentialName)
}, ["getPublishedTestimonials"], ["testimonies"])

export const getFeaturedTestimonials = cachedRead(async () => {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("testimonies")
        .select("id, title, slug, person_name, is_confidential, excerpt, cover_image_url, scripture_reference, quote, display_order, created_at")
        .eq("is_published", true)
        .eq("is_featured", true)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(4)

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load featured testimonials: ${error.code}`)

    return (data as Testimony[]).map(hideConfidentialName)
}, ["getFeaturedTestimonials"], ["testimonies"])

export const getTestimonyBySlug = cachedRead(async (slug: string): Promise<Testimony | null> => {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("testimonies")
        .select("*")
        .eq("slug", slug)
        .eq("is_published", true)
        .maybeSingle()

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load testimony by slug: ${error.code}`)

    return data ? hideConfidentialName(data as Testimony) : null
}, ["getTestimonyBySlug"], ["testimonies"])
