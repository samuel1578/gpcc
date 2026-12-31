import { z } from "zod"
import { isSafeLink } from "@/lib/safe-link"

/** Matches the limit of the details_rich column. */
export const MAX_DETAILS_BYTES = 200_000
/** Lists and quotes inside each other. A nested list counts twice: the list and its item. */
const MAX_NESTING = 16
/** JSON levels, checked before anything else reads the value. */
const MAX_JSON_DEPTH = 40

/** An editor document as stored. `readRichDocument` gives its checked content. */
export type RichDocument = { type: "doc"; content: unknown[] }

export type RichMark = { type: "bold" } | { type: "italic" } | { type: "link"; attrs: { href: string } }
export type RichInline = { type: "text"; text: string; marks?: RichMark[] } | { type: "hardBreak" }
export type RichListItem = { type: "listItem"; content: RichBlock[] }
export type RichBlock =
    | { type: "paragraph"; content?: RichInline[] }
    | { type: "heading"; attrs: { level: 2 | 3 }; content?: RichInline[] }
    | { type: "bulletList"; content: RichListItem[] }
    | { type: "orderedList"; attrs: { start: number }; content: RichListItem[] }
    | { type: "blockquote"; content: RichBlock[] }

const byteLength = (text: string) => new TextEncoder().encode(text).length

/**
 * Size of a value as Postgres prints jsonb, which adds a space after each comma
 * and colon. Infinity when nested deeper than any real document.
 */
export function jsonbByteLength(value: unknown, depth = 0): number {
    if (depth > MAX_JSON_DEPTH) return Infinity
    if (value === null || typeof value !== "object") return byteLength(JSON.stringify(value) ?? "null")

    const sizes = Array.isArray(value)
        ? value.map((item) => jsonbByteLength(item, depth + 1))
        : Object.entries(value)
            .filter(([, item]) => item !== undefined)
            .map(([key, item]) => byteLength(JSON.stringify(key)) + 2 + jsonbByteLength(item, depth + 1))
    return 2 + sizes.reduce((total, size) => total + size, 0) + 2 * Math.max(0, sizes.length - 1)
}

/** A problem whose message can be shown to the admin. */
class RichTextError extends Error {}

const unsupported = (what: unknown) => new RichTextError(`Event details contain something this site does not support (${String(what).slice(0, 40)})`)

function readNode(value: unknown): { type?: unknown; text?: unknown; attrs: Record<string, unknown>; content: unknown[]; marks: unknown[] } {
    if (typeof value !== "object" || value === null) throw unsupported(typeof value)
    const { type, text, attrs, content = [], marks = [] } = value as Record<string, unknown>
    if (!Array.isArray(content) || !Array.isArray(marks)) throw unsupported(type)
    return { type, text, content, marks, attrs: typeof attrs === "object" && attrs !== null ? attrs as Record<string, unknown> : {} }
}

/** Copies only what is allowed, so extra attributes never reach the database or the page. */
class DocumentReader {
    constructor(private readonly unsafeLinks: "refuse" | "drop") {}

    blocks(values: unknown[], nesting = 0): RichBlock[] {
        if (nesting > MAX_NESTING) throw new RichTextError("Event details have too many lists or quotes inside each other")
        return values.map((value) => this.block(value, nesting))
    }

    private block(value: unknown, nesting: number): RichBlock {
        const { type, attrs, content } = readNode(value)
        switch (type) {
            case "paragraph":
                return { type, content: this.inline(content) }
            case "heading":
                if (attrs.level !== 2 && attrs.level !== 3) throw unsupported(`heading ${attrs.level}`)
                return { type, attrs: { level: attrs.level }, content: this.inline(content) }
            case "blockquote":
                if (content.length === 0) throw unsupported("an empty quote")
                return { type, content: this.blocks(content, nesting + 1) }
            case "bulletList":
                return { type, content: this.items(content, nesting) }
            case "orderedList": {
                const start = Number.isInteger(attrs.start) ? Math.min(Math.max(attrs.start as number, 0), 9999) : 1
                return { type, attrs: { start }, content: this.items(content, nesting) }
            }
            default:
                throw unsupported(type)
        }
    }

    private items(values: unknown[], nesting: number): RichListItem[] {
        if (values.length === 0) throw unsupported("an empty list")
        return values.map((value) => {
            const { type, content } = readNode(value)
            // The editor needs each item to start with a paragraph.
            if (type !== "listItem" || content.length === 0) throw unsupported(type)
            const blocks = this.blocks(content, nesting + 2)
            if (blocks[0].type !== "paragraph") throw unsupported("a list item without text")
            return { type, content: blocks }
        })
    }

    private inline(values: unknown[]): RichInline[] {
        return values.map((value) => {
            const { type, text, marks } = readNode(value)
            if (type === "hardBreak") return { type }
            if (type !== "text" || typeof text !== "string" || text === "") throw unsupported(type)
            const allowed = marks.flatMap((mark) => this.mark(mark))
            // Postgres cannot store this character.
            return { type, text: text.replaceAll("\u0000", ""), ...(allowed.length > 0 && { marks: allowed }) }
        })
    }

    private mark(value: unknown): RichMark[] {
        const { type, attrs: { href } } = readNode(value)
        if (type === "bold" || type === "italic") return [{ type }]
        if (type !== "link") throw unsupported(type)
        if (typeof href === "string" && isSafeLink(href)) return [{ type, attrs: { href } }]
        if (this.unsafeLinks === "drop") return []
        throw new RichTextError("A link in the event details is not allowed. Links must start with https://, http://, mailto: or tel:")
    }
}

function readBlocks(value: unknown, unsafeLinks: "refuse" | "drop"): RichBlock[] {
    // First, so that nothing below meets a value too deep to walk.
    if (jsonbByteLength(value) > MAX_DETAILS_BYTES) throw new RichTextError("Event details are too long")
    const { type, content } = readNode(value)
    if (type !== "doc") throw unsupported(type)
    return new DocumentReader(unsafeLinks).blocks(content)
}

/**
 * The content of a stored document, checked again before it is shown. A link
 * that is not allowed becomes plain text. Null if there is nothing to show or
 * the document is not valid; never throws.
 */
export function readRichDocument(value: unknown): RichBlock[] | null {
    if (value === null || value === undefined) return null
    try {
        const blocks = readBlocks(value, "drop")
        return hasText(blocks) ? blocks : null
    } catch (error) {
        console.error("Stored event details are not valid:", (error as Error)?.message)
        return null
    }
}

/** For saving: refuses anything not allowed, and stores an empty document as null. */
export const richDocumentSchema = z.custom<RichDocument>().transform((value, context): RichDocument | null => {
    try {
        const content = readBlocks(value, "refuse")
        return hasText(content) ? { type: "doc", content } : null
    } catch (error) {
        const message = error instanceof RichTextError ? error.message : "Event details could not be read"
        context.addIssue({ code: "custom", message })
        return z.NEVER
    }
})

function hasText(blocks: RichBlock[]): boolean {
    return toPlainText(blocks) !== ""
}

function inlineToPlainText(content: RichInline[] = []): string {
    return content.map((node, index) => {
        if (node.type === "hardBreak") return "\n"
        const href = getHref(node)
        const next = content[index + 1]
        // A link can span several pieces of text; its address follows the last one.
        if (!href || (next?.type === "text" && getHref(next) === href)) return node.text
        const address = href.replace(/^(mailto|tel):/i, "")
        return node.text.includes(address) || address.includes(node.text.trim()) && /^(mailto|tel):/i.test(href)
            ? node.text
            : `${node.text} (${address})`
    }).join("")
}

export function getHref(node: RichInline): string | null {
    if (node.type !== "text") return null
    for (const mark of node.marks ?? []) if (mark.type === "link") return mark.attrs.href
    return null
}

function blockToPlainText(block: RichBlock): string {
    if (block.type === "paragraph" || block.type === "heading") return inlineToPlainText(block.content).trim()
    if (block.type === "blockquote") return toPlainText(block.content)

    return block.content.map((item, index) => {
        const marker = block.type === "orderedList" ? `${block.attrs.start + index}. ` : "• "
        const lines = item.content.map(blockToPlainText).filter(Boolean).join("\n").split("\n")
        return marker + lines.join(`\n${" ".repeat(marker.length)}`)
    }).join("\n")
}

/** The plain copy kept in full_description. */
export function toPlainText(blocks: RichBlock[]): string {
    return blocks.map(blockToPlainText).filter(Boolean).join("\n\n")
}

/** Older plain text for the editor: blank lines separate paragraphs, single line breaks stay. */
export function plainTextToBlocks(text: string | null | undefined): RichBlock[] {
    return (text ?? "")
        .replace(/\r\n?/g, "\n")
        .split(/\n[^\S\n]*\n\s*/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean)
        .map((paragraph) => ({
            type: "paragraph",
            content: paragraph.split("\n").flatMap((line, index): RichInline[] => [
                ...(index > 0 ? [{ type: "hardBreak" } as const] : []),
                ...(line === "" ? [] : [{ type: "text", text: line } as const]),
            ]),
        }))
}
