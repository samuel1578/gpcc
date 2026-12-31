import { MAX_UPLOAD_BYTES, getVerifiedImageType } from "@/lib/image-validation"
import { VARIANT_EDGES } from "@/lib/image-variants"

const MAX_LONG_EDGE = 2560
const QUALITIES = [0.85, 0.75, 0.6]

/** An upload failure whose message can be shown to the admin. */
export class UploadError extends Error {
    constructor(message: string, readonly loginExpired = false) {
        super(message)
        this.name = "UploadError"
    }
}

export function describeUploadError(error: unknown): { reason: string; loginExpired: boolean } {
    if (error instanceof UploadError) return { reason: error.message, loginExpired: error.loginExpired }
    return { reason: "The upload failed unexpectedly.", loginExpired: false }
}

function uploadErrorForStatus(status: number): UploadError {
    if (status === 401) return new UploadError("Your login has expired.", true)
    if (status === 413) return new UploadError("The image is too large.")
    if (status === 415) return new UploadError("Unsupported file type. Use JPG, PNG or WebP.")
    return new UploadError(`The server could not store the image (error ${status}).`)
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

export function draw(bitmap: ImageBitmap, scale: number, background?: string): HTMLCanvasElement {
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))

    const context = canvas.getContext("2d")
    if (!context) throw new Error("Upload failed")
    if (background) {
        context.fillStyle = background
        context.fillRect(0, 0, canvas.width, canvas.height)
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return canvas
}

/** Resize to fit `longEdge` and encode as WebP, or JPEG where unsupported. */
export async function encode(bitmap: ImageBitmap, longEdge: number): Promise<Blob> {
    const scale = Math.min(1, longEdge / Math.max(bitmap.width, bitmap.height))
    const canvas = draw(bitmap, scale)
    let opaqueCanvas: HTMLCanvasElement | undefined

    for (const quality of QUALITIES) {
        // Browsers that cannot encode WebP silently return PNG instead.
        let blob = await toBlob(canvas, "image/webp", quality)
        if (blob?.type !== "image/webp") {
            // JPEG has no alpha channel; without a fill, transparency turns black.
            opaqueCanvas ??= draw(bitmap, scale, "#ffffff")
            blob = await toBlob(opaqueCanvas, "image/jpeg", quality)
        }
        if (blob && blob.size <= MAX_UPLOAD_BYTES) return blob
    }

    throw new UploadError("The image is too large, even after compression.")
}

/** Send one encoded image to the authenticated admin route. */
async function send(image: Blob, fields: Record<string, string>): Promise<string> {
    if (!(await getVerifiedImageType(image))) throw new UploadError("Unsupported file type. Use JPG, PNG or WebP.")

    const formData = new FormData()
    formData.append("file", image, "upload")
    for (const [name, value] of Object.entries(fields)) formData.append(name, value)

    const res = await fetch("/api/admin/upload", { method: "POST", body: formData }).catch(() => {
        throw new UploadError("The connection was lost during the upload.")
    })

    if (!res.ok) throw uploadErrorForStatus(res.status)
    const data = await res.json()
    return data.publicUrl
}

/**
 * Compress an image and upload it. `smallerSizes` also stores the smaller
 * copies the homepage uses; without them it shows the original, so a copy that
 * fails does not fail the upload.
 */
export async function uploadToR2(folder: string, file: File, { smallerSizes = false } = {}): Promise<string> {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
        throw new UploadError("This file could not be read as an image. Use JPG, PNG or WebP.")
    })

    try {
        const url = await send(await encode(bitmap, MAX_LONG_EDGE), { folder })
        if (!smallerSizes) return url

        const original = url.slice(url.lastIndexOf("/") + 1)
        for (const edge of VARIANT_EDGES) {
            if (edge >= Math.max(bitmap.width, bitmap.height)) continue
            try {
                await send(await encode(bitmap, edge), { folder, original, edge: String(edge) })
            } catch (error) {
                console.error(`The ${edge}px copy was not stored:`, describeUploadError(error).reason)
            }
        }
        return url
    } finally {
        bitmap.close()
    }
}
