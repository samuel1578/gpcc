import { cache } from "react"
import { redirect } from "next/navigation"
import type { User } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/server"
import { isAdminEmail } from "@/lib/auth/allowlist"

/** The current user if they are an allowlisted admin, otherwise null. */
export const getAdminUser = cache(async (): Promise<User | null> => {
    const supabase = await createClient()
    const { data: { user }, error } = await supabase.auth.getUser()

    if (error || !user || !isAdminEmail(user.email)) return null
    return user
})

/**
 * Page guard. Call it in every admin page (and its generateMetadata), not only
 * in a layout: layouts are not re-rendered on every navigation.
 */
export async function requireAdminPage(path: string): Promise<User> {
    const user = await getAdminUser()
    if (!user) redirect(`/admin/login?next=${encodeURIComponent(path)}`)
    return user
}
