import { requireAdminAuth } from "@/lib/actions/auth"
import { LOGIN_EXPIRED, type ActionFailure } from "@/lib/action-result"

/** For admin actions that return their failures instead of throwing them. */
export async function denyNonAdmin(): Promise<ActionFailure | null> {
    try {
        await requireAdminAuth()
        return null
    } catch {
        return LOGIN_EXPIRED
    }
}
