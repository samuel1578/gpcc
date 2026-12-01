/**
 * Admin allowlist, read from the server-only ADMIN_EMAILS env var
 * (comma-separated, case-insensitive). Unset or empty denies everyone.
 */
export function isAdminEmail(email: string | null | undefined): boolean {
    const normalized = email?.trim().toLowerCase()
    if (!normalized) return false

    return (process.env.ADMIN_EMAILS ?? "")
        .split(",")
        .map((entry) => entry.trim().toLowerCase())
        .filter(Boolean)
        .includes(normalized)
}
