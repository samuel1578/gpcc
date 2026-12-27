import { LOGIN_EXPIRED, actionFailure, type ActionFailure, type ActionResult } from "@/lib/action-result"

/** The upload route checks auth before reading the body, so an empty POST only tests the login. */
async function isLoginExpired(): Promise<boolean> {
    try {
        const res = await fetch("/api/admin/upload", { method: "POST" })
        return res.status === 401
    } catch {
        return false
    }
}

/** Explain a call that ended without a result from the server. */
export async function unconfirmedFailure(): Promise<ActionFailure> {
    if (await isLoginExpired()) return LOGIN_EXPIRED
    return actionFailure("No confirmation from the server. Check your connection and whether the change was saved.")
}

/**
 * Call an admin Server Action from the browser. Never rejects.
 *
 * Without a session, the proxy redirects the request to the login page, so the
 * call rejects or resolves to undefined instead of returning a result.
 */
export async function runAction(call: () => Promise<ActionResult | undefined>): Promise<ActionResult> {
    try {
        const result = await call()
        if (result) return result
    } catch (error) {
        console.error("Admin action failed:", error instanceof Error ? error.message : "unknown error")
    }

    return unconfirmedFailure()
}
