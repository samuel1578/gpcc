"use server"

import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { getAdminUser } from "@/lib/auth/admin"

/**
 * Reusable Auth Server Actions
 */

export async function getCurrentUser() {
    const supabase = await createClient()
    const { data: { user }, error } = await supabase.auth.getUser()

    if (error) {
        return null
    }

    return user
}

/**
 * Guard for admin actions and route handlers. Requires a logged-in user whose
 * email is in ADMIN_EMAILS. Every failure throws the same error, so callers
 * cannot tell "not logged in" from "not an admin".
 */
export async function requireAdminAuth() {
    const user = await getAdminUser()

    if (!user) {
        throw new Error("Unauthorized")
    }

    return user
}

export async function logout() {
    const supabase = await createClient()
    await supabase.auth.signOut()
    redirect("/admin/login")
}
