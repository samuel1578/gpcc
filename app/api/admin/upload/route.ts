import { NextResponse } from "next/server"
import { requireAdminAuth } from "@/lib/actions/auth"
import {
    IMAGE_EXTENSIONS,
    MAX_UPLOAD_BYTES,
    getVerifiedImageType,
    isAllowedImageType,
} from "@/lib/image-validation"
import { VARIANT_EDGES, getVariantName } from "@/lib/image-variants"

export const runtime = "nodejs"

// Room for multipart boundaries and the folder field.
const MAX_BODY_BYTES = MAX_UPLOAD_BYTES + 64 * 1024
// "covers", "spotlight" or an album id. Cannot contain dots or slashes.
const FOLDER_PATTERN = /^[A-Za-z0-9_-]{1,120}$/
// The names this route gives to originals.
const ORIGINAL_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png|webp)$/

function fail(error: string, status: number) {
    return NextResponse.json({ error }, { status })
}

export async function POST(request: Request) {
    try {
        await requireAdminAuth()
    } catch {
        return fail("Unauthorized", 401)
    }

    if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) {
        return fail("File too large", 413)
    }

    let formData: FormData
    try {
        formData = await request.formData()
    } catch {
        return fail("Invalid upload", 400)
    }

    const files = formData.getAll("file")
    const file = files[0]
    if (files.length !== 1 || !(file instanceof File) || file.size === 0) {
        return fail("Exactly one file is required", 400)
    }
    if (file.size > MAX_UPLOAD_BYTES) return fail("File too large", 413)
    if (!isAllowedImageType(file.type)) return fail("Unsupported file type", 415)

    const type = await getVerifiedImageType(file)
    if (!type) return fail("Unsupported file type", 415)

    const folder = formData.get("folder")
    if (typeof folder !== "string" || !FOLDER_PATTERN.test(folder)) {
        return fail("Invalid upload", 400)
    }

    let name = `${crypto.randomUUID()}.${IMAGE_EXTENSIONS[type]}`
    // A smaller copy of an earlier upload is stored beside it.
    const original = formData.get("original")
    if (original !== null) {
        const edge = VARIANT_EDGES.find((value) => String(value) === formData.get("edge"))
        const isValid = typeof original === "string" && ORIGINAL_PATTERN.test(original) && original.endsWith(`.${IMAGE_EXTENSIONS[type]}`)
        if (!edge || !isValid) return fail("Invalid upload", 400)
        name = getVariantName(original, edge)
    }

    const workerUrl = process.env.CLOUDFLARE_WORKER_URL
    const workerSecret = process.env.CLOUDFLARE_WORKER_SECRET
    if (!workerUrl || !workerSecret) {
        console.error("Upload failed: Worker is not configured")
        return fail("Upload failed", 500)
    }

    const key = `gallery/${folder}/${name}`
    const body = new FormData()
    body.append("file", file, name)

    try {
        const res = await fetch(`${workerUrl}/upload/${encodeURIComponent(key)}`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${workerSecret}` },
            body,
        })
        if (!res.ok) {
            console.error("Upload failed: Worker status", res.status)
            return fail("Upload failed", 502)
        }

        const data = await res.json()
        if (typeof data?.publicUrl !== "string") {
            console.error("Upload failed: unexpected Worker response")
            return fail("Upload failed", 502)
        }
        return NextResponse.json({ publicUrl: data.publicUrl })
    } catch {
        console.error("Upload failed: Worker unreachable")
        return fail("Upload failed", 502)
    }
}
