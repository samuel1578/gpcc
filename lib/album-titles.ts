import type { Album } from "@/lib/actions/gallery"

type AlbumName = Pick<Album, "id" | "title">

/**
 * Forms of a title or id to compare. Case, spaces and punctuation are ignored,
 * and accents are both folded and dropped, because how the Worker turns a
 * title into an id is not documented.
 */
function nameKeys(name: string): string[] {
    const lower = name.toLowerCase()
    const keys = [lower.normalize("NFKD"), lower].map((value) => value.replace(/[^a-z0-9]/g, ""))
    return keys.filter(Boolean)
}

/** A title needs letters or digits the Worker can build an id from. */
export function isUsableAlbumTitle(title: string): boolean {
    return nameKeys(title).length > 0
}

/** An album whose title or id could collide with `title`. Creating it might overwrite that album. */
export function findTitleConflict<T extends AlbumName>(title: string, albums: T[]): T | null {
    const wanted = new Set(nameKeys(title))
    return albums.find((album) => [...nameKeys(album.title), ...nameKeys(album.id)].some((key) => wanted.has(key))) ?? null
}

/** The one album that appeared with this title, or null if that is not certain. */
export function findCreatedAlbumId(title: string, before: AlbumName[], after: AlbumName[]): string | null {
    const known = new Set(before.map(({ id }) => id))
    const created = after.filter((album) => !known.has(album.id) && album.title.trim() === title)
    return created.length === 1 ? created[0].id : null
}

/** Event title plus the year it starts, unless the title already contains that year. */
export function collectionTitleForEvent(title: string, startDate: string | null): string {
    const year = /^\d{4}/.exec(startDate ?? "")?.[0]
    if (!year || new RegExp(`(^|\\D)${year}(\\D|$)`).test(title)) return title.trim()
    return `${title.trim()} ${year}`
}
