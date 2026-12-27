import { MAX_UPLOAD_BYTES, getVerifiedImageType } from "@/lib/image-validation"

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

function draw(bitmap: ImageBitmap, scale: number, background?: string): HTMLCanvasElement {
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

/** Resize to fit MAX_LONG_EDGE and encode as WebP, or JPEG where unsupported. */
async function compressImage(file: File): Promise<Blob> {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
        throw new UploadError("This file could not be read as an image. Use JPG, PNG or WebP.")
    })

    try {
        const scale = Math.min(1, MAX_LONG_EDGE / Math.max(bitmap.width, bitmap.height))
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
    } finally {
        bitmap.close()
    }

    throw new UploadError("The image is too large, even after compression.")
}

/** Compress an image and upload it through the authenticated admin route. */
export async function uploadToR2(folder: string, file: File): Promise<string> {
    const image = await compressImage(file)
    if (!(await getVerifiedImageType(image))) throw new UploadError("Unsupported file type. Use JPG, PNG or WebP.")

    const formData = new FormData()
    formData.append("file", image, "upload")
    formData.append("folder", folder)

    const res = await fetch("/api/admin/upload", { method: "POST", body: formData }).catch(() => {
        throw new UploadError("The connection was lost during the upload.")
    })

    if (!res.ok) throw uploadErrorForStatus(res.status)
    const data = await res.json()
    return data.publicUrl
}
