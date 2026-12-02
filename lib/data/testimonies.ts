import { cachedRead } from "@/lib/cache"
import { createPublicClient } from "@/lib/supabase/public"
import type { Testimony } from "@/lib/types/database"

/*
 * Public reads use public_person_name and public_person_role: generated columns
 * that are null for confidential testimonies. anon cannot read person_name or
 * person_role, so never select those (or "*") here.
 */
const LIST_COLUMNS = "id, title, slug, public_person_name, public_person_role, category, excerpt, content, quote, scripture_reference, cover_image_url, is_confidential"
const FEATURED_COLUMNS = "id, title, slug, public_person_name, is_confidential, excerpt, cover_image_url, scripture_reference, quote, display_order, created_at"

type PublicTestimonyRow = Omit<Testimony, "person_name" | "person_role"> & {
    public_person_name?: string | null
    public_person_role?: string | null
}

/** Restore the prop names the components expect. */
function fromPublicRow({ public_person_name, public_person_role, ...row }: PublicTestimonyRow): Testimony {
    return { ...row, person_name: public_person_name ?? null, person_role: public_person_role ?? null }
}

export const getPublishedTestimonials = cachedRead(async () => {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("testimonies")
        .select(LIST_COLUMNS)
        .eq("is_published", true)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false })

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load published testimonials: ${error.code}`)

    return (data as unknown as PublicTestimonyRow[]).map(fromPublicRow)
}, ["getPublishedTestimonials"], ["testimonies"])

export const getFeaturedTestimonials = cachedRead(async () => {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("testimonies")
        .select(FEATURED_COLUMNS)
        .eq("is_published", true)
        .eq("is_featured", true)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(4)

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load featured testimonials: ${error.code}`)

    return (data as unknown as PublicTestimonyRow[]).map(fromPublicRow)
}, ["getFeaturedTestimonials"], ["testimonies"])

export const getTestimonyBySlug = cachedRead(async (slug: string): Promise<Testimony | null> => {
    const supabase = createPublicClient()

    const { data, error } = await supabase
        .from("testimonies")
        .select(LIST_COLUMNS)
        .eq("slug", slug)
        .eq("is_published", true)
        .maybeSingle()

    // Throw so ISR keeps serving the last good page.
    if (error) throw new Error(`Failed to load testimony by slug: ${error.code}`)

    return data ? fromPublicRow(data as unknown as PublicTestimonyRow) : null
}, ["getTestimonyBySlug"], ["testimonies"])
