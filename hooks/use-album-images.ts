import { useRef, useState } from "react"
import { arrayMove } from "@dnd-kit/sortable"
import {
    addImagesToAlbum,
    deleteImageFromAlbum,
    getAlbumById,
    reorderAlbumImages,
    type Album,
    type GalleryImage,
} from "@/lib/actions/gallery"
import { actionFailure, type ActionResult } from "@/lib/action-result"
import { applyOrder, enqueueAlbumSave } from "@/lib/album-images"
import { runAction, runRead } from "@/lib/run-action"

type SaveOutcome = { result: ActionResult; images: GalleryImage[] }

/**
 * Photo list of one album while it is being edited.
 *
 * Saves run one at a time and each builds on `savedRef`, the last list known to
 * be saved. The list is deliberately not re-read from the `album` prop after a
 * save: a refresh that arrives late could bring back an older list.
 */
export function useAlbumImages(album: Album) {
    const [images, setImages] = useState<GalleryImage[]>(album.images ?? [])
    const [pendingSaves, setPendingSaves] = useState(0)
    const savedRef = useRef(images)
    const pendingRef = useRef(0)

    async function save(task: (latest: GalleryImage[]) => Promise<SaveOutcome>): Promise<ActionResult> {
        setPendingSaves(++pendingRef.current)
        try {
            return await enqueueAlbumSave(album.id, async () => {
                const outcome = await task(savedRef.current)
                if (outcome.result.ok) savedRef.current = outcome.images
                return outcome.result
            })
        } finally {
            setPendingSaves(--pendingRef.current)
            // Wait for the last save, or a later drag would briefly jump back.
            if (pendingRef.current === 0) setImages(savedRef.current)
        }
    }

    /**
     * Set `mayExist` when an earlier attempt failed: it could have reached the
     * gallery anyway, so check first instead of adding the photos twice.
     */
    function addImages(added: GalleryImage[], mayExist = false) {
        return save(async (latest) => {
            const known = new Set(latest.map((image) => image.url))
            const next = [...latest, ...added.filter((image) => !known.has(image.url))]

            let toSend = added
            if (mayExist) {
                const current = await runRead(() => getAlbumById(album.id))
                if (current.status === "error") return { result: { ok: false, code: current.code, error: current.error }, images: latest }
                if (current.status === "not_found") return { result: actionFailure("This album no longer exists."), images: latest }
                const stored = new Set(current.album.images.map((image) => image.url))
                toSend = added.filter((image) => !stored.has(image.url))
            }

            const result: ActionResult = toSend.length === 0
                ? { ok: true }
                : await runAction(() => addImagesToAlbum(album.id, toSend))
            return { result, images: next }
        })
    }

    function deleteImage(url: string) {
        return save(async (latest) => ({
            result: await runAction(() => deleteImageFromAlbum(album.id, url)),
            images: latest.filter((image) => image.url !== url),
        }))
    }

    /** Shows the new order at once; it reverts if the save fails. */
    async function moveImage(url: string, overUrl: string): Promise<ActionResult> {
        const from = images.findIndex((image) => image.url === url)
        const to = images.findIndex((image) => image.url === overUrl)
        if (from === -1 || to === -1) return { ok: true }

        const moved = arrayMove(images, from, to)
        setImages(moved)
        const order = moved.map((image) => image.url)

        return save(async (latest) => {
            const next = applyOrder(latest, order)
            return { result: await runAction(() => reorderAlbumImages(album.id, next)), images: next }
        })
    }

    return { images, isSaving: pendingSaves > 0, addImages, deleteImage, moveImage }
}
