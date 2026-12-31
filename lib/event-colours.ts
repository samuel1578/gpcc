import type { Event } from "@/lib/types/database"

/** WCAG AA for normal text. */
export const MIN_TEXT_CONTRAST = 4.5
/** WCAG AA for shapes: below this a button does not stand out from the background. */
export const MIN_ACCENT_CONTRAST = 3

/** The site's --accent-deep and --accent-gold, for events without colours of their own. */
export const STANDARD_BACKGROUND = "#2d3a8c"
export const STANDARD_ACCENT = "#c9a84c"

export function isHexColour(value: unknown): value is string {
    return typeof value === "string" && /^#[0-9a-f]{6}$/.test(value)
}

function luminance(hex: string): number {
    const [r, g, b] = [1, 3, 5].map((at) => {
        const channel = parseInt(hex.slice(at, at + 2), 16) / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio of two #rrggbb colours, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
    const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y)
    return (light + 0.05) / (dark + 0.05)
}

/** Black or white, whichever is easier to read. Always at least 4.5:1 on a solid colour. */
export function getTextColour(background: string): string {
    return contrastRatio(background, "#ffffff") >= contrastRatio(background, "#000000") ? "#ffffff" : "#000000"
}

export type EventColours = {
    background: string
    accent: string
    /** Text on the background. */
    text: string
    /** Coloured text on the background: the accent if it is readable there, otherwise `text`. */
    accentText: string
    /** Text on the accent, as on a button. */
    onAccent: string
}

type ColourFields = Partial<Pick<Event, "flyer_background" | "flyer_accent" | "hero_background" | "hero_accent">>

/**
 * The admin's choice, then the flyer's colour, then the site's standard colour.
 * The standard accent gives way to the text colour where it would not be visible.
 */
export function getEventColours(event: ColourFields): EventColours {
    const background = [event.hero_background, event.flyer_background].find(isHexColour) ?? STANDARD_BACKGROUND
    const text = getTextColour(background)
    const accent = [event.hero_accent, event.flyer_accent].find(isHexColour)
        ?? (contrastRatio(STANDARD_ACCENT, background) >= MIN_ACCENT_CONTRAST ? STANDARD_ACCENT : text)
    return {
        background,
        accent,
        text,
        accentText: contrastRatio(accent, background) >= MIN_TEXT_CONTRAST ? accent : text,
        onAccent: getTextColour(accent),
    }
}
