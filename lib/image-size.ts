import { cachedRead } from "@/lib/cache"

export type ImageSize = { width: number; height: number }

/** Dimensions are near the start of the file, after any embedded metadata. */
const MAX_HEADER_BYTES = 256 * 1024
const READ_TIMEOUT_MS = 5000

/** EXIF orientations 5 to 8 are displayed rotated by 90 degrees. */
function isRotated(exif: Buffer): boolean {
    if (exif.toString("latin1", 0, 6) !== "Exif\0\0") return false
    const tiff = exif.subarray(6)
    const littleEndian = tiff.toString("latin1", 0, 2) === "II"
    const u16 = (at: number) => littleEndian ? tiff.readUInt16LE(at) : tiff.readUInt16BE(at)
    const start = littleEndian ? tiff.readUInt32LE(4) : tiff.readUInt32BE(4)
    for (let entry = 0; entry < u16(start); entry++) {
        const at = start + 2 + entry * 12
        if (u16(at) === 0x0112) return u16(at + 8) >= 5
    }
    return false
}

function parseJpeg(data: Buffer): ImageSize | null {
    let rotated = false
    let at = 2
    while (at + 9 <= data.length) {
        if (data[at] !== 0xff) return null
        const marker = data[at + 1]
        if (marker === 0xff) {
            at += 1
            continue
        }
        const length = data.readUInt16BE(at + 2)
        // Start-of-frame markers, without the three other tables in that range.
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
            const height = data.readUInt16BE(at + 5)
            const width = data.readUInt16BE(at + 7)
            return rotated ? { width: height, height: width } : { width, height }
        }
        if (marker === 0xe1) {
            try {
                rotated ||= isRotated(data.subarray(at + 4, at + 2 + length))
            } catch {
                // Damaged metadata: browsers ignore it too.
            }
        }
        at += 2 + length
    }
    return null
}

function parseWebp(data: Buffer): ImageSize | null {
    const format = data.toString("latin1", 12, 16)
    if (format === "VP8X") return { width: data.readUIntLE(24, 3) + 1, height: data.readUIntLE(27, 3) + 1 }
    if (format === "VP8 ") return { width: data.readUInt16LE(26) & 0x3fff, height: data.readUInt16LE(28) & 0x3fff }
    if (format === "VP8L") {
        const bits = data.readUInt32LE(21)
        return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 }
    }
    return null
}

/** Displayed size of a JPEG, PNG or WebP, the formats admins can upload. */
export function parseImageSize(data: Buffer): ImageSize | null {
    try {
        let size: ImageSize | null = null
        if (data.readUInt16BE(0) === 0xffd8) size = parseJpeg(data)
        else if (data.toString("latin1", 1, 4) === "PNG") size = { width: data.readUInt32BE(16), height: data.readUInt32BE(20) }
        else if (data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP") size = parseWebp(data)
        return size && size.width > 0 && size.height > 0 ? size : null
    } catch {
        // The file ends before its dimensions.
        return null
    }
}

/** Throws on failure, so that a failed read is not cached. */
const readImageSize = cachedRead(async (url: string): Promise<ImageSize> => {
    const res = await fetch(url, {
        headers: { Range: `bytes=0-${MAX_HEADER_BYTES - 1}` },
        signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    })
    if (!res.ok || !res.body) throw new Error(`status ${res.status}`)

    // Servers may ignore the range, so stop reading once there is enough.
    const chunks: Uint8Array[] = []
    let total = 0
    const reader = res.body.getReader()
    while (total < MAX_HEADER_BYTES) {
        const { done, value } = await reader.read()
        if (done) break
        chunks.push(value)
        total += value.length
    }
    await reader.cancel()

    const size = parseImageSize(Buffer.concat(chunks))
    if (!size) throw new Error("unrecognized image")
    return size
}, ["readImageSize"], [])

/** Server only. Null if the size cannot be determined; never throws. */
export async function getImageSize(url: string | null | undefined): Promise<ImageSize | null> {
    if (!url?.startsWith("https://")) return null
    try {
        return await readImageSize(url)
    } catch (error) {
        console.error("Failed to read image size:", (error as Error)?.message)
        return null
    }
}
