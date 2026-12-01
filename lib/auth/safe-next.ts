const DEFAULT_PATH = "/admin"
const ORIGIN = "http://internal.invalid"

/** Only same-origin /admin paths are valid post-login destinations. */
export function safeAdminNext(next: string | null): string {
    if (!next || !next.startsWith("/admin") || next.includes("\\") || next.includes("://")) {
        return DEFAULT_PATH
    }

    try {
        // Resolves "..", so "/admin/../x" cannot leave the admin area.
        const url = new URL(next, ORIGIN)
        const isAdminPath = url.pathname === "/admin" || url.pathname.startsWith("/admin/")
        if (url.origin !== ORIGIN || !isAdminPath) return DEFAULT_PATH
        return url.pathname + url.search + url.hash
    } catch {
        return DEFAULT_PATH
    }
}
