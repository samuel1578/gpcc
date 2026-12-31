"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { MoreVertical, Edit2, Trash2, Eye, EyeOff, Loader2 } from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { updateAlbum, deleteAlbum, getLinkedEvents, type Album } from "@/lib/actions/gallery"
import { runAction, runRead } from "@/lib/run-action"
import { SPOTLIGHT_ALBUM_TITLE } from "@/lib/spotlight"

interface AlbumActionsProps {
    album: Album
}

export function AlbumActions({ album }: AlbumActionsProps) {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    // The homepage depends on this album. The server refuses these changes too.
    const isSpotlight = album.title === SPOTLIGHT_ALBUM_TITLE

    async function onToggleVisibility() {
        setIsLoading(true)
        const result = await runAction(() => updateAlbum(album.id, { visible: !album.visible }))
        if (result.ok) {
            toast.success(album.visible ? "Album hidden" : "Album visible")
            router.refresh()
        } else {
            toast.error("Action failed", { description: result.error })
        }
        setIsLoading(false)
    }

    async function onDelete() {
        setIsLoading(true)
        const linked = await runRead(() => getLinkedEvents(album.id))
        if (linked.status === "error") {
            toast.error("Album not deleted", { description: linked.error })
            setIsLoading(false)
            return
        }

        const titles = linked.events.map(({ title }) => `- ${title}`).join("\n")
        const effect = titles
            ? `\n\nThese events are linked to it and will lose their photo highlights and gallery button:\n${titles}`
            : ""
        if (!confirm(`Are you sure you want to delete "${album.title}"? This action cannot be undone.${effect}`)) {
            setIsLoading(false)
            return
        }

        const result = await runAction(() => deleteAlbum(album.id))
        if (!result.ok) {
            toast.error("Delete failed", { description: result.error })
        } else {
            if (result.warning) toast.warning("Album deleted", { description: result.warning, duration: Infinity, closeButton: true })
            else toast.success("Album deleted")
            router.refresh()
        }
        setIsLoading(false)
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" disabled={isLoading} className="h-8 w-8 text-ink-muted hover:text-ink">
                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreVertical className="h-4 w-4" />}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 glass-panel-strong border-white/10">
                <DropdownMenuLabel className="text-xs uppercase tracking-widest opacity-50">Actions</DropdownMenuLabel>
                <DropdownMenuItem asChild className="gap-2 cursor-pointer">
                    <Link href={`/admin/gallery/${album.id}`}>
                        <Edit2 className="h-4 w-4" /> Edit Album
                    </Link>
                </DropdownMenuItem>
                {(!isSpotlight || album.visible) && (
                    <DropdownMenuItem onClick={onToggleVisibility} className="gap-2 cursor-pointer">
                        {album.visible ? (
                            <><EyeOff className="h-4 w-4" /> Hide</>
                        ) : (
                            <><Eye className="h-4 w-4" /> Show</>
                        )}
                    </DropdownMenuItem>
                )}
                {!isSpotlight && (
                    <>
                        <DropdownMenuSeparator className="bg-white/10" />
                        <DropdownMenuItem onClick={onDelete} className="gap-2 text-red-500 hover:text-red-400 cursor-pointer">
                            <Trash2 className="h-4 w-4" /> Delete
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
