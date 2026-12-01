import { MAX_UPLOAD_BYTES, getVerifiedImageType } from "@/lib/image-validation"

const MAX_LONG_EDGE = 2560
const QUALITIES = [0.85, 0.75, 0.6]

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
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })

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

    throw new Error("Image is too large")
}

/** Compress an image and upload it through the authenticated admin route. */
export async function uploadToR2(folder: string, file: File): Promise<string> {
    const image = await compressImage(file)
    if (!(await getVerifiedImageType(image))) throw new Error("Unsupported file type")

    const formData = new FormData()
    formData.append("file", image, "upload")
    formData.append("folder", folder)

    const res = await fetch("/api/admin/upload", { method: "POST", body: formData })

    if (!res.ok) throw new Error("Upload failed")
    const data = await res.json()
    return data.publicUrl
}
