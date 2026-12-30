"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidateSermons } from "@/lib/cache"
import { requireAdminAuth } from "@/lib/actions/auth"
import { denyNonAdmin } from "@/lib/auth/deny-non-admin"
import { actionFailure, type ActionFailure, type ActionResult } from "@/lib/action-result"
import { buildThumbnailUrl, extractYouTubeId, withProtocol } from "@/lib/youtube"
import { sermonSchema, type SermonInput, type SermonValues } from "@/lib/validations/sermon"
import type { Sermon } from "@/lib/types/database"

const INVALID_URL = actionFailure("Invalid YouTube URL. Please provide a valid link.")
const COLUMNS_MISSING = actionFailure("Speaker, scripture and date cannot be saved until the sermons SQL has been run in Supabase. Nothing was saved.")

/** The YouTube columns, or null when the link has no valid video ID. */
function videoColumns(url: string) {
    const youtubeId = extractYouTubeId(url)
    if (!youtubeId) return null
    return {
        youtube_url: withProtocol(url),
        youtube_id: youtubeId,
        thumbnail_url: buildThumbnailUrl(youtubeId),
    }
}

/** Always returns all five columns, so choosing a leader clears the guest and the reverse. */
function detailColumns({ speaker, scripture, sermon_date }: SermonValues) {
    return {
        speaker_slug: speaker.type === "leader" ? speaker.slug : null,
        speaker_name: speaker.type === "guest" ? speaker.name : null,
        speaker_role: speaker.type === "guest" ? speaker.role : null,
        scripture,
        sermon_date,
    }
}

function saveFailure(error: { code: string }): ActionFailure {
    // PGRST204: the API does not know one of the columns.
    if (error.code === "PGRST204") return COLUMNS_MISSING
    return actionFailure(`The sermon could not be saved (${error.code || "no response"}).`)
}

export async function createSermon(values: SermonInput): Promise<ActionResult> {
    const denied = await denyNonAdmin()
    if (denied) return denied

    const parsed = sermonSchema.safeParse(values)
    if (!parsed.success) return actionFailure(parsed.error.errors[0].message)

    const video = videoColumns(parsed.data.youtube_url)
    if (!video) return INVALID_URL

    // Leave empty details out, so plain sermons still save before the SQL has been run.
    const details = Object.fromEntries(
        Object.entries(detailColumns(parsed.data)).filter(([, value]) => value !== null),
    )

    try {
        const supabase = await createClient()
        const { error } = await supabase
            .from("sermons")
            .insert([{ title: parsed.data.title, ...video, ...details }])
            .select("id")
            .single()

        if (error) {
            console.error("Supabase create sermon error:", error.code, error.message)
            return saveFailure(error)
        }

        revalidateSermons()
        return { ok: true }
    } catch (error) {
        console.error("Action createSermon error:", (error as Error)?.message)
        return actionFailure("The sermon could not be saved. Please try again.")
    }
}

export async function updateSermon(id: string, values: SermonInput): Promise<ActionResult> {
    const denied = await denyNonAdmin()
    if (denied) return denied

    if (!id) return actionFailure("Sermon ID is required")

    const parsed = sermonSchema.safeParse(values)
    if (!parsed.success) return actionFailure(parsed.error.errors[0].message)

    try {
        const supabase = await createClient()
        const { data: existing, error: readError } = await supabase
            .from("sermons")
            .select("*")
            .eq("id", id)
            .maybeSingle()

        if (readError) {
            console.error("Supabase read sermon error:", readError.code, readError.message)
            return actionFailure("The sermon could not be loaded, so nothing was saved.")
        }
        if (!existing) return actionFailure("Sermon not found. It may have been deleted.")

        const urlChanged = parsed.data.youtube_url !== (existing as Sermon).youtube_url
        const video = urlChanged ? videoColumns(parsed.data.youtube_url) : {}
        if (!video) return INVALID_URL

        const details = detailColumns(parsed.data)
        const hasDetailColumns = "speaker_slug" in existing
        if (!hasDetailColumns && Object.values(details).some((value) => value !== null)) return COLUMNS_MISSING

        const { data: updated, error } = await supabase
            .from("sermons")
            .update({ title: parsed.data.title, ...video, ...(hasDetailColumns ? details : {}) })
            .eq("id", id)
            .select("id")

        if (error) {
            console.error("Supabase update sermon error:", error.code, error.message)
            return saveFailure(error)
        }
        // Row policies block an update silently: no error, and no rows.
        if (updated.length === 0) return actionFailure("The sermon was not updated. It may have been deleted, or the database did not allow the change.")

        revalidateSermons()
        return { ok: true }
    } catch (error) {
        console.error("Action updateSermon error:", (error as Error)?.message)
        return actionFailure("The sermon could not be saved. Please try again.")
    }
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
        console.error("Error fetching sermons:", error.code, error.message)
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
        console.error("Supabase delete sermon error:", error.code, error.message)
        throw new Error(error.message)
    }

    revalidateSermons()

    return { success: true }
}

const MAX_SPOTLIGHT_SERMONS = 6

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
        console.error("Supabase fetch spotlight target error:", fetchError.code, fetchError.message)
        throw new Error(fetchError.message)
    }

    if (!target) {
        throw new Error("Sermon not found. It may have been deleted.")
    }

    // 2. Already in the desired state — idempotent success
    if (target.is_spotlight === enabled) {
        revalidateSermons()
        return { success: true, data: target }
    }

    // 3. Enforce the 6-sermon maximum server-side before enabling
    if (enabled) {
        const { count, error: countError } = await supabase
            .from("sermons")
            .select("id", { count: "exact", head: true })
            .eq("is_spotlight", true)

        if (countError) {
            console.error("Supabase count spotlight error:", countError.code, countError.message)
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
        console.error("Supabase set sermon spotlight error:", updateError.code, updateError.message)
        throw new Error(updateError.message)
    }

    revalidateSermons()

    return { success: true, data: data as Sermon }
}
