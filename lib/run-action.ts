import { LOGIN_EXPIRED, actionFailure, type ActionFailure, type ActionResult } from "@/lib/action-result"
import { GALLERY_UNREACHABLE, readError, type GalleryReadError } from "@/lib/gallery-read"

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
async function unconfirmedFailure(): Promise<ActionFailure> {
    if (await isLoginExpired()) return LOGIN_EXPIRED
    return actionFailure("No confirmation from the server. Check your connection and whether the change was saved.")
}

/**
 * Call an admin Server Action from the browser. Never rejects.
 *
 * Without a session, the proxy redirects the request to the login page, so the
 * call rejects or resolves to undefined instead of returning a result.
 */
export async function runAction<T extends ActionResult>(call: () => Promise<T | undefined>): Promise<T | ActionFailure> {
    try {
        const result = await call()
        if (result) return result
    } catch (error) {
        console.error("Admin action failed:", error instanceof Error ? error.message : "unknown error")
    }

    return unconfirmedFailure()
}

/** Like `runAction`, for admin gallery reads. */
export async function runRead<T extends { status: string }>(call: () => Promise<T | undefined>): Promise<T | GalleryReadError> {
    try {
        const result = await call()
        if (result) return result
    } catch (error) {
        console.error("Gallery read failed:", error instanceof Error ? error.message : "unknown error")
    }

    return (await isLoginExpired()) ? readError(LOGIN_EXPIRED) : GALLERY_UNREACHABLE
}
