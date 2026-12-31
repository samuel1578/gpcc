const LINK_PROTOCOLS = ["https:", "http:", "mailto:", "tel:"]

/** Whether a link may be stored and shown: https, http, mailto or tel only. */
export function isSafeLink(value: string): boolean {
    // URL() drops tabs and line breaks, so refuse them rather than check a different address.
    if (/[\s\u0000-\u001f\u007f]/.test(value)) return false
    try {
        const { protocol, pathname, hostname } = new URL(value)
        if (!LINK_PROTOCOLS.includes(protocol)) return false
        return protocol.startsWith("http") ? /^https?:\/\//i.test(value) && hostname !== "" : pathname !== ""
    } catch {
        return false
    }
}

/** A path on this site, such as /give. "//host" and "/\host" lead elsewhere. */
export function isSitePath(value: string): boolean {
    return /^\/(?![/\\])[^\s\u0000-\u001f\u007f]*$/.test(value)
}
