import { Fragment, type ReactNode } from "react"
import { getHref, readRichDocument, type RichBlock, type RichInline } from "@/lib/rich-text"
import type { Event } from "@/lib/types/database"
import { cn } from "@/lib/utils"

/** Consecutive pieces of one link become a single link, so it is announced once. */
function groupByLink(content: RichInline[]): { href: string | null; nodes: RichInline[] }[] {
    const groups: { href: string | null; nodes: RichInline[] }[] = []
    for (const node of content) {
        const href = getHref(node)
        const last = groups.at(-1)
        if (last && last.href === href) last.nodes.push(node)
        else groups.push({ href, nodes: [node] })
    }
    return groups
}

function Inline({ node }: { node: RichInline }) {
    if (node.type === "hardBreak") return <br />
    return (node.marks ?? []).reduce<ReactNode>((text, { type }) => {
        if (type === "bold") return <strong>{text}</strong>
        if (type === "italic") return <em>{text}</em>
        return text
    }, node.text)
}

function InlineContent({ content = [] }: { content?: RichInline[] }) {
    // Keeps the height of an empty line, as in the editor.
    if (content.length === 0) return <br />
    return groupByLink(content).map(({ href, nodes }, index) => {
        const text = nodes.map((node, at) => <Inline key={at} node={node} />)
        if (!href) return <Fragment key={index}>{text}</Fragment>
        return (
            <a key={index} href={href} {...(/^https?:/i.test(href) && { target: "_blank", rel: "noopener noreferrer" })}>
                {text}
            </a>
        )
    })
}

function Block({ block }: { block: RichBlock }) {
    switch (block.type) {
        case "paragraph":
            return <p><InlineContent content={block.content} /></p>
        case "heading": {
            // One level down: the section around the details already has an h2.
            const Heading = block.attrs.level === 2 ? "h3" : "h4"
            return <Heading><InlineContent content={block.content} /></Heading>
        }
        case "blockquote":
            return <blockquote><Blocks blocks={block.content} /></blockquote>
        case "bulletList":
            return <ul>{block.content.map((item, index) => <li key={index}><Blocks blocks={item.content} /></li>)}</ul>
        case "orderedList":
            return (
                <ol start={block.attrs.start}>
                    {block.content.map((item, index) => <li key={index}><Blocks blocks={item.content} /></li>)}
                </ol>
            )
    }
}

function Blocks({ blocks }: { blocks: RichBlock[] }) {
    return blocks.map((block, index) => <Block key={index} block={block} />)
}

interface EventDetailsTextProps {
    event: Pick<Event, "details_rich" | "full_description">
    className?: string
}

/** Event Details with their formatting, or the plain text of events without any or with a damaged one. */
export function EventDetailsText({ event, className }: EventDetailsTextProps) {
    const blocks = readRichDocument(event.details_rich)
    if (blocks) return <div className={cn("rich-text", className)}><Blocks blocks={blocks} /></div>
    if (!event.full_description) return null
    return <div className={cn("whitespace-pre-line", className)}>{event.full_description}</div>
}
