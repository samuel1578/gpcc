import type { Album } from "@/lib/actions/gallery"
import { actionFailure, type ActionFailure } from "@/lib/action-result"

/** Album ids allowed in public URLs and on events. Matches the database check. */
export const ALBUM_ID_PATTERN = /^[A-Za-z0-9_-]{1,120}$/

/** An outage. Never treat it as an empty gallery or a missing album. */
export type GalleryReadError = { status: "error" } & Omit<ActionFailure, "ok">

export type AlbumRead = { status: "found"; album: Album } | { status: "not_found" } | GalleryReadError
export type AlbumListRead = { status: "found"; albums: Album[] } | GalleryReadError

/** What the event form needs to offer a collection. */
export type AlbumOption = Pick<Album, "id" | "title" | "visible" | "image_count">
export type AlbumOptionsRead = { status: "found"; albums: AlbumOption[] } | GalleryReadError

export function readError({ code, error }: ActionFailure): GalleryReadError {
    return { status: "error", code, error }
}

export const GALLERY_UNREACHABLE = readError(actionFailure("The gallery could not be reached. Please try again."))
