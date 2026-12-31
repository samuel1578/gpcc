/**
 * Tidies HTML pasted from Word, Google Docs and web pages before the editor
 * reads it. The editor itself drops everything it has no format for; this keeps
 * the parts it would misread. Browser only: the document it parses is inert, so
 * nothing in it loads or runs.
 */
export function cleanPastedHtml(html: string): string {
    // Copied from this editor: already clean.
    if (html.includes("data-pm-slice")) return html

    const { body } = new DOMParser().parseFromString(html, "text/html")
    body.querySelectorAll("style, script, meta, link, title, xml, img, picture, svg, video, audio, iframe, object, canvas").forEach((node) => node.remove())
    removeComments(body)

    // Google Docs wraps everything in a <b> that is not bold.
    body.querySelectorAll<HTMLElement>("b, strong").forEach((node) => {
        if (/^(normal|[1-4]00)$/.test(node.style.fontWeight)) unwrap(node)
    })

    flattenTables(body)
    convertWordLists(body)
    convertWordOnlineLists(body)
    shiftHeadings(body)
    replaceHardSpaces(body)
    removeEmptyBlocks(body)
    return body.innerHTML
}

function unwrap(node: Element) {
    node.replaceWith(...node.childNodes)
}

function removeComments(root: HTMLElement) {
    const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_COMMENT)
    const comments: Node[] = []
    while (walker.nextNode()) comments.push(walker.currentNode)
    comments.forEach((node) => node.parentNode?.removeChild(node))
}

const isBlank = (text: string | null) => !text || /^[\s\u00a0\u200b]*$/.test(text)

/** The grid goes, the words stay: one paragraph per row. A table holding whole blocks was only used for layout. */
function flattenTables(root: HTMLElement) {
    // Innermost first.
    for (const table of [...root.querySelectorAll("table")].reverse()) {
        const blocks: Node[] = []
        for (const row of table.rows) {
            const cells = [...row.cells].filter((cell) => !isBlank(cell.textContent))
            const isLayout = cells.length === 1 || cells.some((cell) => cell.querySelector("ul, ol, h1, h2, h3, p + p"))
            if (isLayout) {
                blocks.push(...cells.flatMap((cell) => [...cell.childNodes]))
                continue
            }
            const line = root.ownerDocument.createElement("p")
            cells.forEach((cell, index) => {
                if (index > 0) line.append(" – ")
                cell.querySelectorAll("p, div").forEach(unwrap)
                line.append(...cell.childNodes)
            })
            if (cells.length > 0) blocks.push(line)
        }
        table.replaceWith(...blocks)
    }
}

type ListEntry = { level: number; isOrdered: boolean; start: number; content: Node[] }

/** Builds nested lists from a run of entries that only know their level. */
function buildLists(entries: ListEntry[], document: Document): HTMLElement[] {
    const roots: HTMLElement[] = []
    const open: { level: number; list: HTMLElement }[] = []

    for (const { level, isOrdered, start, content } of entries) {
        while (open.length > 0 && open[open.length - 1].level > level) open.pop()

        const tag = isOrdered ? "OL" : "UL"
        let current = open.at(-1)
        if (current?.level === level && current.list.tagName !== tag) {
            open.pop()
            current = open.at(-1)
        }
        if (!current || current.level < level) {
            const list = document.createElement(tag)
            if (isOrdered && start > 1) list.setAttribute("start", String(start))
            const parentItem = current?.list.lastElementChild
            if (parentItem) parentItem.append(list)
            else roots.push(list)
            current = { level, list }
            open.push(current)
        }

        const item = document.createElement("li")
        const paragraph = document.createElement("p")
        paragraph.append(...content)
        item.append(paragraph)
        current.list.append(item)
    }
    return roots
}

/** Replaces each run of neighbouring elements that `read` recognises with real lists. */
function replaceRuns(candidates: Element[], read: (element: Element) => ListEntry[]) {
    const seen = new Set<Element>()
    for (const first of candidates) {
        if (seen.has(first)) continue
        const run = [first]
        for (let next = first.nextElementSibling; next && candidates.includes(next); next = next.nextElementSibling) run.push(next)
        run.forEach((element) => seen.add(element))

        const lists = buildLists(run.flatMap(read), first.ownerDocument)
        first.before(...lists)
        run.forEach((element) => element.remove())
    }
}

/** Word for the desktop writes list items as paragraphs with the bullet or number typed in front. */
function convertWordLists(root: HTMLElement) {
    const listLevel = /mso-list:[^;"]*\blevel(\d+)/i
    const items = [...root.querySelectorAll("p, h1, h2, h3, h4, h5, h6")].filter((node) => listLevel.test(node.getAttribute("style") ?? ""))

    replaceRuns(items, (item) => {
        const markers = [...item.querySelectorAll("span")].filter((span) => /mso-list:\s*ignore/i.test(span.getAttribute("style") ?? ""))
        const marker = markers.map((span) => span.textContent ?? "").join("").replace(/[\s\u00a0]/g, "")
        markers.forEach((span) => span.remove())
        const number = /^\(?(\d+|[a-z]{1,5})[.)]/i.exec(marker)?.[1]
        return [{
            level: Number(listLevel.exec(item.getAttribute("style") ?? "")![1]),
            isOrdered: number !== undefined,
            start: Number(number) || 1,
            content: [...item.childNodes],
        }]
    })
}

/** Word on the web puts every list item in a list of its own. */
function convertWordOnlineLists(root: HTMLElement) {
    replaceRuns([...root.querySelectorAll(".ListContainerWrapper")], (wrapper) =>
        [...wrapper.querySelectorAll("li")].map((item) => {
            item.querySelectorAll("p, div").forEach(unwrap)
            return {
                level: Number(item.getAttribute("data-aria-level")) || 1,
                isOrdered: item.parentElement?.tagName === "OL",
                start: Number(item.parentElement?.getAttribute("start")) || 1,
                content: [...item.childNodes],
            }
        }))
}

/** The editor has two heading levels. If the text uses h1, everything moves down one. */
function shiftHeadings(root: HTMLElement) {
    const shift = root.querySelector("h1") ? 1 : 0
    root.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((heading) => {
        const level = Math.min(3, Number(heading.tagName[1]) + shift)
        const replacement = root.ownerDocument.createElement(`h${level}`)
        replacement.append(...heading.childNodes)
        heading.replaceWith(replacement)
    })
}

/** Word fills gaps with non-breaking spaces, which would stop lines from wrapping. */
function replaceHardSpaces(root: HTMLElement) {
    const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
        const text = walker.currentNode as Text
        if (/[\u00a0\u200b]/.test(text.data)) text.data = text.data.replace(/\u200b/g, "").replace(/\u00a0/g, " ")
    }
}

/** Paragraphs already have space between them, so blank ones and loose line breaks are only padding. */
function removeEmptyBlocks(root: HTMLElement) {
    for (const block of [...root.querySelectorAll("p, div, li, ul, ol, h2, h3, blockquote")].reverse()) {
        if (isBlank(block.textContent)) block.remove()
    }
    const isBlock = (node: Element | null) => node !== null && /^(P|DIV|UL|OL|H2|H3|BLOCKQUOTE)$/.test(node.tagName)
    root.querySelectorAll("br").forEach((node) => {
        const isTopLevel = node.parentElement === root
        if (isTopLevel && (isBlock(node.previousElementSibling) || isBlock(node.nextElementSibling))) node.remove()
    })
}
