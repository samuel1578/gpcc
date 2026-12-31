/** Smaller copies of the homepage photos: their longest side in pixels, smallest first. */
export const VARIANT_EDGES = [1080, 1600] as const

export type VariantEdge = (typeof VARIANT_EDGES)[number]

/** The name or URL of a smaller copy, which is stored beside the original: photo.webp, photo-1080.webp. */
export function getVariantName(original: string, edge: VariantEdge): string {
    return original.replace(/(\.[a-z]+)$/, `-${edge}$1`)
}
