"use server"

import { createClient } from "@/lib/supabase/server"
import { createPublicClient } from "@/lib/supabase/public"
import { pledgeSchema, type PledgeInput } from "@/lib/validations/pledge"
import { requireAdminAuth } from "@/lib/actions/auth"
import type { Pledge } from "@/lib/types/database"
import { revalidatePath } from "next/cache"

export interface PledgeResponse {
    success: boolean
    message: string
}

export async function submitPledge(input: PledgeInput & { hp_confirm?: string }): Promise<PledgeResponse> {
    const success: PledgeResponse = { success: true, message: "Pledge received." }

    // Honeypot: people never see this field. Report success so bots don't adapt.
    if (input?.hp_confirm) return success

    const parsed = pledgeSchema.safeParse(input)
    if (!parsed.success) {
        return { success: false, message: parsed.error.errors[0].message }
    }

    // anon may only INSERT here, so no .select() after it; status uses the DB default.
    const { error } = await createPublicClient().from("pledges").insert(parsed.data)

    if (error) {
        // Only the code: messages and details can echo the submitted values.
        console.error("Pledge submission failed:", error.code)
        return {
            success: false,
            message: "Something went wrong submitting your pledge. Please try again, or contact us directly.",
        }
    }

    return success
}

export async function getPledges(): Promise<Pledge[]> {
    await requireAdminAuth()
    const supabase = await createClient()

    const { data, error } = await supabase
        .from("pledges")
        .select("*")
        .order("created_at", { ascending: false })

    if (error) {
        console.error("Error fetching pledges:", error.code, error.message)
        return []
    }

    return data as Pledge[]
}

export async function updatePledgeStatus(
    id: string,
    status: Pledge["status"]
): Promise<{ success: boolean; message: string }> {
    await requireAdminAuth()
    const supabase = await createClient()

    const { error } = await supabase
        .from("pledges")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id)

    if (error) {
        console.error("Error updating pledge status:", error.code, error.message)
        return { success: false, message: "Failed to update status." }
    }

    revalidatePath("/admin/pledges")
    return { success: true, message: "Status updated successfully." }
}
