/**
 * Result of an admin mutation. Failures are returned, not thrown: in production
 * Next.js replaces the message of a thrown Server Action error.
 */
export type ActionFailure = {
    ok: false
    code: "unauthorized" | "failed"
    error: string
    /** Messages for single form fields, by field name. */
    fieldErrors?: Record<string, string>
}

/** `warning` is set when the change was saved but something after it failed. */
export type ActionResult = { ok: true; warning?: string } | ActionFailure

export const LOGIN_EXPIRED: ActionFailure = {
    ok: false,
    code: "unauthorized",
    error: "Your login has expired. Please sign in again.",
}

export function actionFailure(error: string, fieldErrors?: Record<string, string>): ActionFailure {
    return { ok: false, code: "failed", error, ...(fieldErrors && { fieldErrors }) }
}
