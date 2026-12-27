import type { GalleryImage } from "@/lib/actions/gallery"
import type { ActionFailure, ActionResult } from "@/lib/action-result"

/** Save after this many uploads, so closing the tab loses at most one group. */
const GROUP_SIZE = 5

export type FailedUpload = { file: File; reason: string }

export type UploadSummary = {
    added: number
    failed: FailedUpload[]
    /** Uploaded to storage but not saved to the album yet. */
    unsaved: GalleryImage[]
    saveError: ActionFailure | null
    loginExpired: boolean
}

export const EMPTY_SUMMARY: UploadSummary = {
    added: 0,
    failed: [],
    unsaved: [],
    saveError: null,
    loginExpired: false,
}

type UploadBatchOptions = {
    files: File[]
    /** Results of an earlier run to continue from. Its unsaved photos are saved first. */
    previous: UploadSummary
    upload: (file: File) => Promise<string>
    /** `mayExist` is true when an earlier attempt to save these photos failed. */
    save: (images: GalleryImage[], mayExist: boolean) => Promise<ActionResult>
    describeError: (error: unknown) => { reason: string; loginExpired: boolean }
    onProgress: (current: number, total: number) => void
    isCancelled: () => boolean
}

/** Upload files one at a time, in order, saving them to the album in groups. */
export async function runUploadBatch({
    files,
    previous,
    upload,
    save,
    describeError,
    onProgress,
    isCancelled,
}: UploadBatchOptions): Promise<UploadSummary> {
    let added = previous.added
    let unsaved = [...previous.unsaved]
    let mayExist = unsaved.length > 0
    let saveError: ActionFailure | null = null
    let loginExpired = false
    let uploadedSinceSave = 0
    const failed = [...previous.failed]

    async function saveUnsaved() {
        uploadedSinceSave = 0
        if (unsaved.length === 0) return

        const result = await save(unsaved, mayExist)
        if (result.ok) {
            added += unsaved.length
            unsaved = []
            mayExist = false
            saveError = null
        } else {
            mayExist = true
            saveError = result
            loginExpired = result.code === "unauthorized"
        }
    }

    for (const [index, file] of files.entries()) {
        if (loginExpired || isCancelled()) {
            const reason = loginExpired ? "Not uploaded: your login expired." : "Not uploaded: the page was closed."
            failed.push(...files.slice(index).map((remaining) => ({ file: remaining, reason })))
            break
        }

        onProgress(index + 1, files.length)
        try {
            const url = await upload(file)
            unsaved.push({ url, caption: file.name.replace(/\.[^/.]+$/, "") })
            uploadedSinceSave++
        } catch (error) {
            const description = describeError(error)
            failed.push({ file, reason: description.reason })
            loginExpired = description.loginExpired
        }

        if (!loginExpired && uploadedSinceSave >= GROUP_SIZE) await saveUnsaved()
    }

    if (!loginExpired) await saveUnsaved()

    return { added, failed, unsaved, saveError, loginExpired }
}
