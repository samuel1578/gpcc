export const IMAGE_EXTENSIONS = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
} as const

export type AllowedImageType = keyof typeof IMAGE_EXTENSIONS

/** Below Vercel's 4.5 MB request body limit. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024

export function isAllowedImageType(type: string): type is AllowedImageType {
    return Object.keys(IMAGE_EXTENSIONS).includes(type)
}

/** Detect the image type from its leading bytes, ignoring name and header. */
export function sniffImageType(bytes: Uint8Array): AllowedImageType | null {
    const matches = (signature: number[], offset = 0) =>
        signature.every((byte, i) => bytes[offset + i] === byte)

    if (matches([0xff, 0xd8, 0xff])) return "image/jpeg"
    if (matches([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png"
    // "RIFF" <size> "WEBP"
    if (matches([0x52, 0x49, 0x46, 0x46]) && matches([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp"
    return null
}

/** The file's type, if it is allowed and its contents match what it declares. */
export async function getVerifiedImageType(file: Blob): Promise<AllowedImageType | null> {
    const type = sniffImageType(new Uint8Array(await file.slice(0, 12).arrayBuffer()))
    return type !== null && type === file.type ? type : null
}
