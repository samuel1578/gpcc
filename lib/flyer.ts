import { pickFlyerColours } from "@/lib/flyer-colours"
import { IMAGE_EXTENSIONS, isAllowedImageType } from "@/lib/image-validation"
import { createClient } from "@/lib/supabase/browser"
import { draw, encode } from "@/lib/upload"

const COPY_WIDTH = 800
/** Colours do not need detail, and few pixels are quick to read. */
const SAMPLE_EDGE = 96
const TIMEOUT_MS = 20_000

export type FlyerNeeds = { colours: boolean; copy: boolean }
export type PreparedFlyer = {
    colours?: { flyer_background: string; flyer_accent: string | null }
    cover_thumbnail?: string
    /** What failed, for the admin. */
    problems: string[]
}

function withTimeout<T>(work: Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout>
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timed out")), TIMEOUT_MS)
    })
    return Promise.race([work, timeout]).finally(() => clearTimeout(timer))
}

function readColours(bitmap: ImageBitmap) {
    const canvas = draw(bitmap, Math.min(1, SAMPLE_EDGE / Math.max(bitmap.width, bitmap.height)))
    const pixels = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data
    const colours = pickFlyerColours(pixels)
    if (!colours) throw new Error("no visible pixels")
    return { flyer_background: colours.background, flyer_accent: colours.accent }
}

/** Stores a copy about 800px wide beside the flyer. Returns the flyer itself if that is already small. */
async function storeCopy(bitmap: ImageBitmap, flyer: Blob, url: string): Promise<string> {
    const scale = Math.min(1, COPY_WIDTH / bitmap.width)
    const copy = await encode(bitmap, Math.round(Math.max(bitmap.width, bitmap.height) * scale))
    if (copy.size >= flyer.size) return url
    if (!isAllowedImageType(copy.type)) throw new Error(`unexpected type ${copy.type}`)

    const path = `events/posters/${crypto.randomUUID()}-${COPY_WIDTH}.${IMAGE_EXTENSIONS[copy.type]}`
    const bucket = createClient().storage.from("events")
    const { error } = await withTimeout(bucket.upload(path, copy, { contentType: copy.type }))
    if (error) throw error
    return bucket.getPublicUrl(path).data.publicUrl
}

/** Browser only. Reads a flyer's colours and stores its small copy. Never throws: one step may fail without the other. */
export async function prepareFlyer(flyer: Blob, url: string, needs: FlyerNeeds): Promise<PreparedFlyer> {
    const prepared: PreparedFlyer = { problems: [] }

    let bitmap: ImageBitmap
    try {
        bitmap = await createImageBitmap(flyer, { imageOrientation: "from-image" })
    } catch {
        return { problems: ["The flyer could not be read as an image."] }
    }

    try {
        if (needs.colours) {
            try {
                prepared.colours = readColours(bitmap)
            } catch (error) {
                console.error("Flyer colours were not read:", (error as Error)?.message)
                prepared.problems.push("Its colours could not be read.")
            }
        }
        if (needs.copy) {
            try {
                prepared.cover_thumbnail = await storeCopy(bitmap, flyer, url)
            } catch (error) {
                console.error("The small flyer copy was not stored:", (error as Error)?.message)
                prepared.problems.push("Its small copy could not be stored.")
            }
        }
    } finally {
        bitmap.close()
    }
    return prepared
}

/** Loads a stored flyer. A copy the browser cached without cross-origin access could not be read, so it asks again. */
export async function fetchFlyer(url: string): Promise<Blob> {
    const res = await fetch(url, { mode: "cors", cache: "no-cache", signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!res.ok) throw new Error(`status ${res.status}`)
    return res.blob()
}
