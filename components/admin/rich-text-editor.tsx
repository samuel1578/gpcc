"use client"

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react"
import { Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, Quote, Redo2, Undo2, type LucideIcon } from "lucide-react"
import { richTextEditorProps, richTextExtensions } from "@/components/admin/rich-text-config"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { RichBlock, RichDocument } from "@/lib/rich-text"
import { isSafeLink } from "@/lib/safe-link"
import { cn } from "@/lib/utils"

interface RichTextEditorProps {
    /** Read once, when the editor opens. */
    initialBlocks: RichBlock[]
    /** The document, or undefined while it is the same as when it was opened. */
    onChange: (document: RichDocument | undefined) => void
    disabled: boolean
    label: string
    describedBy?: string
    isInvalid?: boolean
}

export default function RichTextEditor({ initialBlocks, onChange, disabled, label, describedBy, isInvalid }: RichTextEditorProps) {
    const openedDocument = useRef<Editor["state"]["doc"] | null>(null)
    const [isEditingLink, setIsEditingLink] = useState(false)

    const editor = useEditor({
        extensions: richTextExtensions,
        content: { type: "doc", content: initialBlocks.length > 0 ? initialBlocks : [{ type: "paragraph" }] },
        immediatelyRender: false,
        editorProps: richTextEditorProps,
        onCreate: ({ editor }) => {
            openedDocument.current = editor.state.doc
        },
        onUpdate: ({ editor }) => {
            const isUnchanged = openedDocument.current?.eq(editor.state.doc)
            onChange(isUnchanged ? undefined : editor.getJSON() as RichDocument)
        },
    })

    useEffect(() => {
        editor?.setEditable(!disabled, false)
    }, [editor, disabled])

    useEffect(() => {
        editor?.setOptions({
            editorProps: {
                ...richTextEditorProps,
                attributes: {
                    role: "textbox",
                    "aria-multiline": "true",
                    "aria-label": label,
                    ...(describedBy && { "aria-describedby": describedBy }),
                    ...(isInvalid && { "aria-invalid": "true" }),
                    class: "rich-text min-h-[220px] px-4 py-3 text-base outline-none",
                },
            },
        })
    }, [editor, label, describedBy, isInvalid])

    if (!editor) return <div className="min-h-[280px] rounded-md border border-input bg-white" />

    return (
        <div
            className={cn(
                "rounded-md border border-input bg-white focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
                isInvalid && "border-destructive",
            )}
        >
            <Toolbar editor={editor} disabled={disabled} isEditingLink={isEditingLink} onEditLink={() => setIsEditingLink(!isEditingLink)} />
            {isEditingLink && <LinkForm editor={editor} onClose={() => setIsEditingLink(false)} />}
            <EditorContent editor={editor} />
        </div>
    )
}

type Tool = { label: string; icon: LucideIcon; run: () => void; isActive?: boolean; isAvailable: boolean; startsGroup?: boolean }

interface ToolbarProps {
    editor: Editor
    disabled: boolean
    isEditingLink: boolean
    onEditLink: () => void
}

/** One Tab stop; the arrow keys move between its buttons. */
function Toolbar({ editor, disabled, isEditingLink, onEditLink }: ToolbarProps) {
    const [current, setCurrent] = useState(0)
    const toolbarRef = useRef<HTMLDivElement>(null)
    const state = useEditorState({
        editor,
        selector: ({ editor }) => ({
            heading: editor.isActive("heading", { level: 2 }),
            subheading: editor.isActive("heading", { level: 3 }),
            bold: editor.isActive("bold"),
            italic: editor.isActive("italic"),
            bulletList: editor.isActive("bulletList"),
            orderedList: editor.isActive("orderedList"),
            link: editor.isActive("link"),
            quote: editor.isActive("blockquote"),
            canUndo: editor.can().undo(),
            canRedo: editor.can().redo(),
        }),
    })
    const chain = () => editor.chain().focus()

    const tools: Tool[] = [
        { label: "Heading", icon: Heading2, run: () => chain().toggleHeading({ level: 2 }).run(), isActive: state.heading, isAvailable: true },
        { label: "Subheading", icon: Heading3, run: () => chain().toggleHeading({ level: 3 }).run(), isActive: state.subheading, isAvailable: true },
        { label: "Bold", icon: Bold, run: () => chain().toggleBold().run(), isActive: state.bold, isAvailable: true, startsGroup: true },
        { label: "Italic", icon: Italic, run: () => chain().toggleItalic().run(), isActive: state.italic, isAvailable: true },
        { label: "Bullet list", icon: List, run: () => chain().toggleBulletList().run(), isActive: state.bulletList, isAvailable: true, startsGroup: true },
        { label: "Numbered list", icon: ListOrdered, run: () => chain().toggleOrderedList().run(), isActive: state.orderedList, isAvailable: true },
        { label: "Link", icon: Link2, run: onEditLink, isActive: state.link || isEditingLink, isAvailable: true, startsGroup: true },
        { label: "Quote", icon: Quote, run: () => chain().toggleBlockquote().run(), isActive: state.quote, isAvailable: true },
        { label: "Undo", icon: Undo2, run: () => chain().undo().run(), isAvailable: state.canUndo, startsGroup: true },
        { label: "Redo", icon: Redo2, run: () => chain().redo().run(), isAvailable: state.canRedo },
    ]

    function onKeyDown(event: KeyboardEvent) {
        const last = tools.length - 1
        const next = { ArrowRight: current === last ? 0 : current + 1, ArrowLeft: current === 0 ? last : current - 1, Home: 0, End: last }[event.key]
        if (event.key === "Escape") editor.commands.focus()
        if (next === undefined) return
        event.preventDefault()
        setCurrent(next)
        toolbarRef.current?.querySelectorAll("button")[next].focus()
    }

    return (
        <div
            ref={toolbarRef}
            role="toolbar"
            aria-label="Text formatting"
            onKeyDown={onKeyDown}
            className="sticky top-0 z-10 flex flex-wrap gap-0.5 rounded-t-md border-b border-input bg-white p-1"
        >
            {tools.map(({ label, icon: Icon, run, isActive, isAvailable, startsGroup }, index) => (
                <button
                    key={label}
                    type="button"
                    title={label}
                    aria-label={label}
                    aria-pressed={isActive}
                    // Not `disabled`, which would drop keyboard focus when the last change is undone.
                    aria-disabled={disabled || !isAvailable}
                    tabIndex={index === current ? 0 : -1}
                    onFocus={() => setCurrent(index)}
                    // Keeps the text selection, and the phone keyboard, while tapping.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => !disabled && isAvailable && run()}
                    className={cn(
                        "flex h-11 w-11 items-center justify-center rounded-md text-ink-muted outline-none hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-red-600 aria-disabled:cursor-not-allowed aria-disabled:opacity-35",
                        isActive && "bg-red-600/10 text-red-700",
                        startsGroup && "sm:ml-2",
                    )}
                >
                    <Icon className="h-5 w-5" aria-hidden />
                </button>
            ))}
        </div>
    )
}

/** Accepts "example.com" and "name@example.com" as people type them. */
function completeAddress(value: string): string {
    const address = value.trim()
    if (/^[a-z][a-z0-9+.-]*:/i.test(address) && !/^[^/]+:\d+(\/|$)/.test(address)) return address
    if (/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(address)) return `mailto:${address}`
    return address.includes(".") ? `https://${address}` : address
}

function LinkForm({ editor, onClose }: { editor: Editor; onClose: () => void }) {
    const [address, setAddress] = useState<string>(() => editor.getAttributes("link").href ?? "")
    const [error, setError] = useState<string | null>(null)
    const [isExisting] = useState(() => editor.isActive("link"))

    function apply() {
        const href = completeAddress(address)
        if (!isSafeLink(href)) {
            setError("Enter a web address, an email address, or a phone number such as tel:+233…")
            return
        }
        const chain = editor.chain().focus()
        if (isExisting) chain.extendMarkRange("link").setLink({ href }).run()
        else if (editor.state.selection.empty) chain.insertContent({ type: "text", text: address.trim(), marks: [{ type: "link", attrs: { href } }] }).run()
        else chain.setLink({ href }).run()
        onClose()
    }

    function close() {
        editor.commands.focus()
        onClose()
    }

    let actions: ReactNode = null
    if (isExisting) {
        actions = (
            <Button
                type="button"
                variant="ghost"
                className="h-11 text-red-600"
                onClick={() => {
                    editor.chain().focus().extendMarkRange("link").unsetLink().run()
                    onClose()
                }}
            >
                Remove link
            </Button>
        )
    }

    return (
        <div role="group" aria-label="Link" className="space-y-2 border-b border-input bg-black/[0.03] p-3">
            <div className="flex flex-wrap gap-2">
                <Input
                    autoFocus
                    aria-label="Link address"
                    aria-invalid={error !== null}
                    aria-describedby={error ? "rich-text-link-error" : undefined}
                    placeholder="https://…"
                    inputMode="url"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={address}
                    onChange={(event) => {
                        setAddress(event.target.value)
                        setError(null)
                    }}
                    onKeyDown={(event) => {
                        // Enter would otherwise save the whole event.
                        if (event.key === "Enter") {
                            event.preventDefault()
                            apply()
                        }
                        if (event.key === "Escape") close()
                    }}
                    className="h-11 min-w-[200px] flex-1 bg-white"
                />
                <Button type="button" className="h-11 bg-red-600 text-white hover:bg-red-700" onClick={apply}>Apply</Button>
                {actions}
                <Button type="button" variant="ghost" className="h-11" onClick={close}>Cancel</Button>
            </div>
            {error && <p id="rich-text-link-error" role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
    )
}
