"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { requireAdminAuth } from "@/lib/actions/auth"
import { extractYouTubeId, buildThumbnailUrl } from "@/lib/youtube"
import type { Sermon } from "@/lib/types/database"

export async function createSermon(title: string, youtubeUrl: string) {
    await requireAdminAuth()

    const youtubeId = extractYouTubeId(youtubeUrl)
    if (!youtubeId) {
        throw new Error("Invalid YouTube URL. Please provide a valid link.")
    }

    const thumbnailUrl = buildThumbnailUrl(youtubeId)
    const supabase = await createClient()

    const { data, error } = await supabase
        .from("sermons")
        .insert([{
            title,
            youtube_url: youtubeUrl,
            youtube_id: youtubeId,
            thumbnail_url: thumbnailUrl
        }])
        .select()
        .single()

    if (error) {
        console.error("Supabase create sermon error:", error)
        throw new Error(error.message)
    }

    revalidatePath("/admin/sermons")
    revalidatePath("/media-center/sermons")

    return { success: true, data }
}

export async function getSermons(): Promise<Sermon[]> {
    const supabase = await createClient()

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

/** Admin read used by the sermons dashboard. */
export async function getAdminSermons(): Promise<Sermon[]> {
    await requireAdminAuth()
    const supabase = await createClient()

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

export async function deleteSermon(id: string) {
    await requireAdminAuth()
    const supabase = await createClient()

    const { error } = await supabase
        .from("sermons")
        .delete()
        .eq("id", id)

    if (error) {
        console.error("Supabase delete sermon error:", error)
        throw new Error(error.message)
    }

    revalidatePath("/admin/sermons")
    revalidatePath("/media-center/sermons")

    return { success: true }
}

const MAX_SPOTLIGHT_SERMONS = 6

/**
 * Public read of all spotlighted sermons (homepage Featured Sermons).
 * Returns an array of at most 6 sermons, newest first; empty array when
 * none are selected. Never returns null.
 */
export async function getSpotlightSermons(): Promise<Sermon[]> {
    const supabase = await createClient()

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

/**
 * Admin mutation that independently turns a sermon's homepage Featured
 * status ON or OFF without affecting any other sermon.
 *
 * The maximum of 6 active spotlights is enforced server-side: enabling a
 * sermon when 6 are already selected is rejected. Disabling only touches
 * the target sermon. Failures are surfaced, never silently swallowed.
 */
export async function setSermonSpotlight(id: string, enabled: boolean) {
    await requireAdminAuth()
    const supabase = await createClient()

    // 1. Verify the target sermon exists and read its current state
    const { data: target, error: fetchError } = await supabase
        .from("sermons")
        .select("id, is_spotlight")
        .eq("id", id)
        .maybeSingle()

    if (fetchError) {
        console.error("Supabase fetch spotlight target error:", fetchError)
        throw new Error(fetchError.message)
    }

    if (!target) {
        throw new Error("Sermon not found. It may have been deleted.")
    }

    // 2. Already in the desired state — idempotent success
    if (target.is_spotlight === enabled) {
        revalidatePath("/")
        revalidatePath("/admin/sermons")
        revalidatePath("/media-center/sermons")
        return { success: true, data: target }
    }

    // 3. Enforce the 6-sermon maximum server-side before enabling
    if (enabled) {
        const { count, error: countError } = await supabase
            .from("sermons")
            .select("id", { count: "exact", head: true })
            .eq("is_spotlight", true)

        if (countError) {
            console.error("Supabase count spotlight error:", countError)
            throw new Error(countError.message)
        }

        if ((count ?? 0) >= MAX_SPOTLIGHT_SERMONS) {
            throw new Error(`A maximum of ${MAX_SPOTLIGHT_SERMONS} Featured Sermons can be selected. Turn one off first.`)
        }
    }

    // 4. Update only the target sermon
    const { data, error: updateError } = await supabase
        .from("sermons")
        .update({ is_spotlight: enabled })
        .eq("id", id)
        .select()
        .single()

    if (updateError) {
        console.error("Supabase set sermon spotlight error:", updateError)
        throw new Error(updateError.message)
    }

    revalidatePath("/")
    revalidatePath("/admin/sermons")
    revalidatePath("/media-center/sermons")

    return { success: true, data: data as Sermon }
}
