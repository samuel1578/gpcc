import { MIN_ACCENT_CONTRAST, contrastRatio } from "@/lib/event-colours"

export type FlyerColours = { background: string; accent: string | null }

type Rgb = [number, number, number]
type Group = { rgb: Rgb; hex: string; share: number; saturation: number; brightness: number; lightness: number }

/** Ignores specks and compression noise. */
const MIN_ACCENT_SHARE = 0.004

const toHex = (rgb: Rgb) => `#${rgb.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`

/** Clear enough for an accent. Greys never are, and dark oranges and yellows turn brown and muddy. */
function isVivid(rgb: Rgb): boolean {
    const [r, g, b] = rgb
    const max = Math.max(r, g, b)
    if (max === 0 || (max - Math.min(r, g, b)) / max < 0.52) return false
    const isWarm = r === max && g >= b && (g - b) / (r - b) > 0.2
    const isOlive = g === max && r > b && (r - b) / (g - b) > 0.5
    return max / 255 >= (isWarm || isOlive ? 0.75 : 0.32)
}

/** Groups similar pixels and describes the average colour of each group. */
function groupPixels(pixels: Uint8ClampedArray): Group[] {
    const bins = new Map<number, [count: number, r: number, g: number, b: number]>()
    let total = 0
    for (let at = 0; at + 3 < pixels.length; at += 4) {
        if (pixels[at + 3] < 128) continue
        const [r, g, b] = [pixels[at], pixels[at + 1], pixels[at + 2]]
        const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5)
        const bin = bins.get(key) ?? [0, 0, 0, 0]
        bin[0]++
        bin[1] += r
        bin[2] += g
        bin[3] += b
        bins.set(key, bin)
        total++
    }

    return [...bins.values()].map(([count, r, g, b]) => {
        const rgb: Rgb = [r / count, g / count, b / count]
        const max = Math.max(...rgb)
        const min = Math.min(...rgb)
        return {
            rgb,
            hex: toHex(rgb),
            share: count / total,
            saturation: max === 0 ? 0 : (max - min) / max,
            brightness: max / 255,
            lightness: (max + min) / 510,
        }
    })
}

/**
 * How well a colour works as a large slab. Flyers often have white or pale
 * paper areas, which would disappear into the page, so colour and dark win.
 */
function backgroundScore({ share, saturation, lightness }: Group): number {
    const isPale = lightness > 0.8 || (lightness > 0.6 && saturation < 0.25)
    const isGrey = saturation < 0.15 && lightness > 0.2
    return share * (isPale ? 0.1 : isGrey ? 0.35 : 0.6 + 0.4 * saturation)
}

/** Lightens or darkens a colour until it stands out from the background, keeping its hue. */
function separate(rgb: Rgb, background: string): string | null {
    for (const target of contrastRatio(background, "#ffffff") > contrastRatio(background, "#000000") ? [255, 0] : [0, 255]) {
        for (let amount = 0; amount <= 0.45; amount += 0.05) {
            const mixed = rgb.map((value) => value + (target - value) * amount) as Rgb
            if (isVivid(mixed) && contrastRatio(toHex(mixed), background) >= MIN_ACCENT_CONTRAST) return toHex(mixed)
        }
    }
    return null
}

/**
 * Background and accent for an event, from its flyer's RGBA pixels. The accent
 * is null when the flyer has no clear one. Null if there are no visible pixels.
 */
export function pickFlyerColours(pixels: Uint8ClampedArray): FlyerColours | null {
    const groups = groupPixels(pixels)
    if (groups.length === 0) return null

    const background = groups.reduce((best, group) => backgroundScore(group) > backgroundScore(best) ? group : best).hex
    const accents = groups
        .filter(({ share, rgb }) => share >= MIN_ACCENT_SHARE && isVivid(rgb))
        .sort((a, b) => b.saturation * b.brightness * Math.sqrt(b.share) - a.saturation * a.brightness * Math.sqrt(a.share))

    const accent = accents.find(({ hex }) => contrastRatio(hex, background) >= MIN_ACCENT_CONTRAST)?.hex
        ?? accents.map(({ rgb }) => separate(rgb, background)).find((hex) => hex !== null)
        ?? null
    return { background, accent }
}
