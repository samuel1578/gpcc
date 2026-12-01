"use server"

import { createClient } from "@/lib/supabase/server"
import type { Testimony } from "@/lib/types/database"
import type { z } from "zod"
import { revalidatePath } from "next/cache"
import { requireAdminAuth } from "@/lib/actions/auth"
import { testimonyPatchSchema, testimonySchema, type TestimonyFormValues } from "@/lib/validations/testimony"

/**
 * Reusable backend query functions for Testimonies.
 * All functions use the server-side Supabase client.
 */

/** Public reads must never send a confidential person's name to the browser. */
function hideConfidentialName(testimony: Testimony): Testimony {
    return testimony.is_confidential ? { ...testimony, person_name: null } : testimony
}

export async function getPublishedTestimonials() {
    const supabase = await createClient()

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
    const supabase = await createClient()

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

export async function getAllTestimonials() {
    await requireAdminAuth()
    const supabase = await createClient()

    const { data, error } = await supabase
        .from("testimonies")
        .select("*")
        .order("created_at", { ascending: false })

    if (error) {
        console.error("Error fetching all testimonials:", error)
        return []
    }

    return data as Testimony[]
}

export async function getTestimonyBySlug(slug: string, admin = false) {
    if (admin) await requireAdminAuth()

    const supabase = await createClient()

    let query = supabase
        .from("testimonies")
        .select("*")
        .eq("slug", slug)

    if (!admin) {
        query = query.eq("is_published", true)
    }

    const { data, error } = await query.single()

    if (error) {
        if (error.code !== 'PGRST116') {
            console.error(`Error fetching testimony with slug ${slug}:`, error)
        }
        return null
    }

    return admin ? (data as Testimony) : hideConfidentialName(data as Testimony)
}

export async function getTestimonyById(id: string) {
    await requireAdminAuth()
    const supabase = await createClient()

    const { data, error } = await supabase
        .from("testimonies")
        .select("*")
        .eq("id", id)
        .single()

    if (error) {
        console.error(`Error fetching testimony with ID ${id}:`, error)
        return null
    }

    return data as Testimony
}

/**
 * Admin specific helper to get counts for the dashboard
 */
export async function getTestimoniesCount() {
    await requireAdminAuth()
    const supabase = await createClient()

    const { count, error } = await supabase
        .from("testimonies")
        .select("*", { count: "exact", head: true })

    if (error) {
        console.error("Error getting testimonies count:", error)
        return 0
    }

    return count || 0
}

/**
 * Mutations
 */

async function deleteImageFromStorage(url: string | null) {
    if (!url || !url.includes("testimony-images")) return

    try {
        const supabase = await createClient()
        // Extract filename from public URL
        const parts = url.split("/")
        const fileName = parts[parts.length - 1]

        if (fileName && fileName.includes(".")) {
            console.log("Cleaning up storage object:", fileName)
            await supabase.storage
                .from("testimony-images")
                .remove([fileName])
        }
    } catch (error) {
        console.error("Storage cleanup failed:", error)
    }
}

export async function createTestimony(values: TestimonyFormValues) {
    await requireAdminAuth()

    const parsed = testimonySchema.safeParse(values)
    if (!parsed.success) {
        return { success: false as const, error: parsed.error.errors[0].message }
    }
    const validatedFields = parsed.data

    try {
        const supabase = await createClient()

        console.log("Creating testimony with payload:", validatedFields)

        const { data, error } = await supabase
            .from("testimonies")
            .insert([validatedFields])
            .select()
            .single()

        if (error) {
            console.error("Supabase create error:", error)
            if (error.code === '23505') throw new Error("A testimony with this slug already exists.")
            throw new Error(error.message)
        }

        revalidatePath("/admin/testimonies")
        revalidatePath("/about/testimonies")
        revalidatePath("/", "layout")

        return { success: true as const, data: data as Testimony }
    } catch (err: any) {
        console.error("Action create error:", err)
        throw err
    }
}

export async function updateTestimony(id: string, values: TestimonyFormValues | z.infer<typeof testimonyPatchSchema>) {
    await requireAdminAuth()

    if (!id) throw new Error("Testimony ID is required")

    const patch = testimonyPatchSchema.safeParse(values)
    const parsed = patch.success ? patch : testimonySchema.safeParse(values)
    if (!parsed.success) {
        return { success: false as const, error: parsed.error.errors[0].message }
    }
    const updatePayload = parsed.data

    try {
        const supabase = await createClient()

        // Get existing to check for image replacement
        const { data: existing } = await supabase
            .from("testimonies")
            .select("cover_image_url")
            .eq("id", id)
            .single()

        console.log(`Updating testimony ${id} with payload:`, updatePayload)

        const { data, error } = await supabase
            .from("testimonies")
            .update(updatePayload)
            .eq("id", id)
            .select()
            .single()

        if (error) {
            console.error("Supabase update error:", error)
            if (error.code === '23505') throw new Error("A testimony with this slug already exists.")
            throw new Error(error.message)
        }

        // Cleanup old image if replaced
        if (existing?.cover_image_url && "cover_image_url" in updatePayload && updatePayload.cover_image_url && existing.cover_image_url !== updatePayload.cover_image_url) {
            await deleteImageFromStorage(existing.cover_image_url)
        }

        revalidatePath("/admin/testimonies")
        revalidatePath("/about/testimonies")
        revalidatePath("/", "layout")

        return { success: true as const, data: data as Testimony }
    } catch (err: any) {
        console.error("Action update error:", err)
        throw err
    }
}

export async function deleteTestimony(id: string) {
    await requireAdminAuth()

    const supabase = await createClient()

    // Get existing to cleanup storage
    const { data: existing } = await supabase
        .from("testimonies")
        .select("cover_image_url")
        .eq("id", id)
        .single()

    const { error } = await supabase
        .from("testimonies")
        .delete()
        .eq("id", id)

    if (error) {
        console.error("Supabase delete error:", error)
        throw new Error(error.message)
    }

    if (existing?.cover_image_url) {
        await deleteImageFromStorage(existing.cover_image_url)
    }

    revalidatePath("/admin/testimonies")
    revalidatePath("/about/testimonies")
    revalidatePath("/", "layout")

    return { success: true }
}
