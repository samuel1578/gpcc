import { useEffect, useState } from "react"
import { getAlbumById } from "@/lib/actions/gallery"
import type { AlbumRead } from "@/lib/gallery-read"
import { runRead } from "@/lib/run-action"

/** The event's gallery album, or null while loading or without one. */
export function useLinkedAlbum(albumId: string | null): { album: AlbumRead | null; retry: () => void } {
    const [album, setAlbum] = useState<AlbumRead | null>(null)
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        setAlbum(null)
        if (!albumId) return
        let isCurrent = true
        runRead(() => getAlbumById(albumId)).then((read) => isCurrent && setAlbum(read))
        return () => {
            isCurrent = false
        }
    }, [albumId, attempt])

    return { album, retry: () => setAttempt((current) => current + 1) }
}
