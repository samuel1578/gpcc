import { z } from "zod"

/** Matches the limit of the details_rich column. */
export const MAX_DETAILS_BYTES = 200_000
const MAX_DEPTH = 40

/** An editor document. */
export type RichDocument = { type: "doc"; content: unknown[] }

const byteLength = (text: string) => new TextEncoder().encode(text).length

/**
 * Size of a value as Postgres prints jsonb, which adds a space after each comma
 * and colon. Infinity when nested deeper than any real document.
 */
export function jsonbByteLength(value: unknown, depth = 0): number {
    if (depth > MAX_DEPTH) return Infinity
    if (value === null || typeof value !== "object") return byteLength(JSON.stringify(value) ?? "null")

    const sizes = Array.isArray(value)
        ? value.map((item) => jsonbByteLength(item, depth + 1))
        : Object.entries(value)
            .filter(([, item]) => item !== undefined)
            .map(([key, item]) => byteLength(JSON.stringify(key)) + 2 + jsonbByteLength(item, depth + 1))
    return 2 + sizes.reduce((total, size) => total + size, 0) + 2 * Math.max(0, sizes.length - 1)
}

export const richDocumentSchema = z.custom<RichDocument>((value) => {
    if (typeof value !== "object" || value === null) return false
    const { type, content } = value as Partial<RichDocument>
    return type === "doc" && Array.isArray(content)
}, "Event details are not in a format this site can store")
    .refine((value) => jsonbByteLength(value) <= MAX_DETAILS_BYTES, "Event details are too long")
