"use server"

import { createClient } from "@/lib/supabase/server"
import { requireAdminAuth } from "@/lib/actions/auth"
import { feedbackSchema } from "@/lib/validations/feedback"
import type { FeedbackSubmission } from "@/lib/types/database"

export interface FeedbackResponse {
    success: boolean
    message: string
}

export async function submitFeedback(
    formData: {
        name: string
        email: string
        feedback_type: string
        message: string
        hp_confirm?: string
    }
): Promise<FeedbackResponse> {
    const success: FeedbackResponse = {
        success: true,
        message: "Thank you for reaching out. A member of our pastoral team will be in touch within 48 hours.",
    }

    // Honeypot: people never see this field. Report success so bots don't adapt.
    if (formData?.hp_confirm) return success

    const parsed = feedbackSchema.safeParse(formData)
    if (!parsed.success) {
        return { success: false, message: parsed.error.errors[0].message }
    }

    const supabase = await createClient()

    const { error } = await supabase
        .from("feedback_submissions")
        .insert(parsed.data)

    if (error) {
        // Only the code: messages and details can echo the submitted values.
        console.error("Feedback submission failed:", error.code)
        return {
            success: false,
            message: "Something went wrong. Please try again.",
        }
    }

    return success
}

export async function getFeedbackSubmissions(): Promise<FeedbackSubmission[]> {
    await requireAdminAuth()
    const supabase = await createClient()

    const { data, error } = await supabase
        .from("feedback_submissions")
        .select("*")
        .order("created_at", { ascending: false })

    if (error) {
        console.error("Error fetching feedback submissions:", error.code, error.message)
        return []
    }

    return data as FeedbackSubmission[]
}
