import { createPublicClient } from "@/lib/supabase/public"
import type { Testimony } from "@/lib/types/database"

/** Public reads must never send a confidential person's name to the browser. */
function hideConfidentialName(testimony: Testimony): Testimony {
    return testimony.is_confidential ? { ...testimony, person_name: null } : testimony
}

export async function getPublishedTestimonials() {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("testimonies")
        .select("*")
        .eq("is_published", true)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false })

    if (error) {
        console.error("Error fetching published testimonials:", error)
        return []
    }

    return (data as Testimony[]).map(hideConfidentialName)
}

export async function getFeaturedTestimonials() {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("testimonies")
        .select("id, title, slug, person_name, is_confidential, excerpt, cover_image_url, scripture_reference, quote, display_order, created_at")
        .eq("is_published", true)
        .eq("is_featured", true)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(4)

    if (error) {
        console.error("Error fetching featured testimonials:", error)
        return []
    }

    return (data as Testimony[]).map(hideConfidentialName)
}

export async function getTestimonyBySlug(slug: string): Promise<Testimony | null> {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("testimonies")
        .select("*")
        .eq("slug", slug)
        .eq("is_published", true)
        .maybeSingle()

    if (error) {
        console.error("Error fetching testimony by slug:", error)
        return null
    }

    return data ? hideConfidentialName(data as Testimony) : null
}
