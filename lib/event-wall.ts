import type { ImageSize } from "@/lib/image-size"

/** The wall shows this many flyers at most, newest event first. */
export const WALL_LIMIT = 16
/** From this many flyers the wall drifts. Fewer would visibly repeat. */
export const MIN_DRIFTING = 6

export type WallFlyer = { id: string; url: string; size: ImageSize | null }

/** Height of the drifting track that must always be covered, in multiples of a column's width. */
const COVERED_UNITS = 5
/** Used while a flyer's real size is unknown. */
const FALLBACK_RATIO = 16 / 9
/** Space below each flyer, in multiples of the column's width. */
export const GAP_UNITS = 0.05

export function getFlyerRatio({ size }: WallFlyer): number {
    return size ? size.width / size.height : FALLBACK_RATIO
}

/** Height of flyers stacked in a column that is 1 wide. */
export function getColumnUnits(flyers: WallFlyer[]): number {
    return flyers.reduce((total, flyer) => total + 1 / getFlyerRatio(flyer) + GAP_UNITS, 0)
}

/** Deals the flyers out to two columns, each to the shorter one, so no flyer is in both. */
export function toColumns(flyers: WallFlyer[]): WallFlyer[][] {
    if (flyers.length < 2) return [flyers]
    const columns: WallFlyer[][] = [[], []]
    for (const flyer of flyers) {
        columns[getColumnUnits(columns[0]) <= getColumnUnits(columns[1]) ? 0 : 1].push(flyer)
    }
    return columns
}

/** How often a drifting column holds its flyers, so that no gap shows before it starts over. */
export function getSetCount(column: WallFlyer[]): number {
    return Math.ceil(COVERED_UNITS / getColumnUnits(column)) + 1
}
