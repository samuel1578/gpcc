import type { UseEditorOptions } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { cleanPastedHtml } from "@/lib/paste-cleaner"
import { isSafeLink } from "@/lib/safe-link"

/** Exactly the formats lib/rich-text.ts accepts. The editor drops anything else, also when pasted. */
export const richTextExtensions = [
    StarterKit.configure({
        heading: { levels: [2, 3] },
        link: {
            openOnClick: false,
            defaultProtocol: "https",
            isAllowedUri: isSafeLink,
            HTMLAttributes: { target: null, rel: null },
        },
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        underline: false,
        // Would add an empty paragraph to a document that ends with a list, just by opening it.
        trailingNode: false,
    }),
]

export const richTextEditorProps: UseEditorOptions["editorProps"] = { transformPastedHTML: cleanPastedHtml }
