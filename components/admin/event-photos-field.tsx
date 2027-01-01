"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useFormContext, useWatch } from "react-hook-form"
import { AlertCircle, ArrowLeft, ArrowRight, Check, GripVertical, Plus, RotateCcw, X } from "lucide-react"
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core"
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"

import { GROUP, HINT, INPUT, LABEL } from "@/components/admin/event-form-fields"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { getAlbumById, getAlbumOptions } from "@/lib/actions/gallery"
import { MAX_ALT_LENGTH, MAX_HIGHLIGHTS } from "@/lib/event-photos"
import type { AlbumOptionsRead, AlbumRead } from "@/lib/gallery-read"
import { runRead } from "@/lib/run-action"
import type { PhotoHighlight } from "@/lib/types/database"
import { cn } from "@/lib/utils"
import type { EventFormValues } from "@/lib/validations/event"

const NO_ALBUM = "none"
const LOADING = { status: "loading" } as const

function photoCount(count: number): string {
    return `${count} ${count === 1 ? "photo" : "photos"}`
}

interface EventPhotosFieldProps {
    disabled: boolean
    /** The event as stored; absent until its first save. */
    savedEvent?: { id: string; hasAlbum: boolean }
}

/** Links the event to a gallery album and picks its highlights. Must be inside the event form. */
export function EventPhotosField({ disabled, savedEvent }: EventPhotosFieldProps) {
    const router = useRouter()
    const { control, getValues, setValue, formState: { errors, isDirty } } = useFormContext<EventFormValues>()
    const albumId = useWatch({ control, name: "gallery_album_id" }) ?? null
    const highlights = useWatch({ control, name: "photo_highlights" }) ?? []

    const [options, setOptions] = useState<AlbumOptionsRead | typeof LOADING>(LOADING)
    const [album, setAlbum] = useState<AlbumRead | typeof LOADING>(LOADING)
    const [attempt, setAttempt] = useState(0)
    const [announcement, setAnnouncement] = useState("")

    useEffect(() => {
        let isCurrent = true
        setOptions(LOADING)
        runRead(getAlbumOptions).then((read) => isCurrent && setOptions(read))
        return () => {
            isCurrent = false
        }
    }, [attempt])

    useEffect(() => {
        if (!albumId) return
        let isCurrent = true
        setAlbum(LOADING)
        runRead(() => getAlbumById(albumId)).then((read) => isCurrent && setAlbum(read))
        return () => {
            isCurrent = false
        }
    }, [albumId, attempt])

    function setHighlights(next: PhotoHighlight[]) {
        setValue("photo_highlights", next, { shouldDirty: true, shouldValidate: true })
    }

    function changeAlbum(value: string) {
        // Radix can report "" when its options change. Only a real choice may clear the link.
        const next = value === NO_ALBUM ? null : value
        if (!value || next === albumId) return

        if (albumId) {
            const question = next ? "Change the gallery album?" : "Remove the gallery album from this event?"
            const cleared = [
                highlights.length > 0 && `the ${highlights.length} chosen highlight(s)`,
                getValues("hero_photo_source") === "gallery" && "the phone photo picked from it",
            ].filter(Boolean)
            const effect = cleared.length > 0 ? ` This clears ${cleared.join(" and ")}.` : ""
            if (!confirm(question + effect)) return
        }
        setValue("gallery_album_id", next, { shouldDirty: true })
        setHighlights([])
        if (getValues("hero_photo_source") === "gallery") {
            setValue("hero_photo", null, { shouldDirty: true })
            setValue("hero_photo_source", null, { shouldDirty: true })
        }
    }

    function togglePhoto(url: string) {
        if (highlights.some((item) => item.url === url)) {
            setHighlights(highlights.filter((item) => item.url !== url))
        } else if (highlights.length < MAX_HIGHLIGHTS) {
            setHighlights([...highlights, { url, alt: "" }])
        }
    }

    function moveHighlight(from: number, to: number) {
        if (from === -1 || to < 0 || to >= highlights.length || from === to) return
        setHighlights(arrayMove(highlights, from, to))
        setAnnouncement(`Photo moved to position ${to + 1} of ${highlights.length}`)
    }

    function createAlbum() {
        if (!savedEvent) return
        if (isDirty && !confirm("This event has unsaved changes. Leave without saving them?")) return
        router.push(`/admin/gallery/new?eventId=${savedEvent.id}`)
    }

    const retry = () => setAttempt((current) => current + 1)
    const albumUrls = album.status === "found" ? new Set(album.album.images.map(({ url }) => url)) : null
    const isListed = options.status === "found" && options.albums.some(({ id }) => id === albumId)
    const errorMessage = errors.gallery_album_id?.message
        ?? errors.photo_highlights?.message
        ?? errors.photo_highlights?.root?.message

    return (
        <div className="space-y-6">
            <div data-field="gallery_album_id" className="space-y-2">
                <Label htmlFor="event-album" className={LABEL}>Gallery album</Label>
                {options.status === "loading" && <Skeleton className="h-12 w-full" />}
                {options.status === "error" && (
                    <LoadError
                        message={`${options.error}${albumId ? ` This event stays linked to "${albumId}".` : ""}`}
                        onRetry={retry}
                    />
                )}
                {options.status === "found" && (options.albums.length > 0 || albumId ? (
                    <Select value={albumId ?? NO_ALBUM} onValueChange={changeAlbum} disabled={disabled}>
                        <SelectTrigger id="event-album" className={cn(INPUT, "w-full data-[size=default]:h-12")}>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={NO_ALBUM}>No album</SelectItem>
                            {albumId && !isListed && <SelectItem value={albumId}>Missing album ({albumId})</SelectItem>}
                            {options.albums.map((option) => (
                                <SelectItem key={option.id} value={option.id}>
                                    {option.title} · {photoCount(option.image_count)}
                                    {!option.visible && <Badge variant="outline">Hidden</Badge>}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                ) : (
                    <p className="text-sm text-ink-muted">There are no gallery albums yet.</p>
                ))}
            </div>

            {!albumId && !savedEvent?.hasAlbum && (
                <div className="space-y-2">
                    <Button type="button" variant="outline" className="h-11" disabled={disabled || !savedEvent} onClick={createAlbum}>
                        <Plus /> Create album from this event
                    </Button>
                    {!savedEvent && <p className={HINT}>Save the event first, then create its album from the edit page.</p>}
                </div>
            )}

            {albumId && album.status === "found" && !album.album.visible && (
                <p className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-700">
                    Highlights will show publicly. The gallery button will not.
                </p>
            )}
            {albumId && album.status === "not_found" && (
                <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-600">
                    This album no longer exists, so the event page shows no photos. Choose another album or &ldquo;No album&rdquo;.
                </p>
            )}

            {highlights.length > 0 && (
                <div className={cn(GROUP, "space-y-2")}>
                    <h2 className={LABEL}>Highlights, in display order</h2>
                    <HighlightList
                        highlights={highlights}
                        albumUrls={albumUrls}
                        disabled={disabled}
                        onMove={moveHighlight}
                        onAltChange={(url, alt) => setHighlights(highlights.map((item) => item.url === url ? { ...item, alt } : item))}
                        onRemove={togglePhoto}
                    />
                </div>
            )}

            {albumId && (
                <div data-field="photo_highlights" className={cn(GROUP, "space-y-3")}>
                    <div className="flex items-center justify-between">
                        <h2 className={LABEL}>Choose highlights</h2>
                        <span role="status" className="text-sm text-ink-muted">{highlights.length} of {MAX_HIGHLIGHTS}</span>
                    </div>
                    {album.status === "loading" && (
                        <div aria-label="Loading photos" className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                            {Array.from({ length: 8 }, (_, index) => <Skeleton key={index} className="aspect-square rounded-xl" />)}
                        </div>
                    )}
                    {album.status === "error" && options.status !== "error" && <LoadError message={album.error} onRetry={retry} />}
                    {album.status === "found" && (album.album.images.length === 0 ? (
                        <div className="flex flex-col items-start gap-2">
                            <p className={HINT}>
                                This album has no photos yet.{" "}
                                <a href={`/admin/gallery/${albumId}`} target="_blank" rel="noreferrer" className="font-semibold text-ink underline">
                                    Upload photos in a new tab
                                </a>
                                , then load them here.
                            </p>
                            <Button type="button" variant="outline" onClick={retry} className="h-11">Load photos</Button>
                        </div>
                    ) : (
                        <div className="grid max-h-[420px] grid-cols-3 gap-3 overflow-y-auto p-1 sm:grid-cols-4">
                            {[...(albumUrls ?? [])].map((url, index) => {
                                const isSelected = highlights.some((item) => item.url === url)
                                const isBlocked = !isSelected && (highlights.length >= MAX_HIGHLIGHTS || !url.startsWith("https://"))
                                return (
                                    <button
                                        key={url}
                                        type="button"
                                        aria-pressed={isSelected}
                                        aria-label={`Photo ${index + 1}`}
                                        disabled={disabled || isBlocked}
                                        onClick={() => togglePhoto(url)}
                                        className={cn(
                                            "relative aspect-square overflow-hidden rounded-xl bg-black/5 outline-none focus-visible:ring-2 focus-visible:ring-ink disabled:cursor-not-allowed disabled:opacity-40",
                                            isSelected && "ring-2 ring-ink",
                                        )}
                                    >
                                        <Image src={url} alt="" fill sizes="150px" className="object-cover" />
                                        {isSelected && (
                                            <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-white">
                                                <Check className="h-4 w-4" aria-hidden />
                                            </span>
                                        )}
                                    </button>
                                )
                            })}
                        </div>
                    ))}
                </div>
            )}

            {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}
            <p aria-live="polite" className="sr-only">{announcement}</p>
        </div>
    )
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
    return (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-600">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
            <span className="flex-1">{message} Saved photo choices are kept.</span>
            <Button type="button" size="sm" variant="outline" onClick={onRetry}><RotateCcw /> Retry</Button>
        </div>
    )
}

interface HighlightListProps {
    highlights: PhotoHighlight[]
    /** Photos in the album, or null while unknown. */
    albumUrls: Set<string> | null
    disabled: boolean
    onMove: (from: number, to: number) => void
    onAltChange: (url: string, alt: string) => void
    onRemove: (url: string) => void
}

function HighlightList({ highlights, albumUrls, disabled, onMove, onAltChange, onRemove }: HighlightListProps) {
    const sensors = useSensors(useSensor(PointerSensor))
    const urls = highlights.map(({ url }) => url)

    function handleDragEnd({ active, over }: DragEndEvent) {
        if (over) onMove(urls.indexOf(String(active.id)), urls.indexOf(String(over.id)))
    }

    return (
        <DndContext id="event-highlights" sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={urls} strategy={verticalListSortingStrategy} disabled={disabled}>
                <ol className="divide-y divide-black/10">
                    {highlights.map((highlight, index) => (
                        <HighlightRow
                            key={highlight.url}
                            highlight={highlight}
                            index={index}
                            total={highlights.length}
                            isMissing={albumUrls !== null && !albumUrls.has(highlight.url)}
                            disabled={disabled}
                            onMove={(to) => onMove(index, to)}
                            onAltChange={(alt) => onAltChange(highlight.url, alt)}
                            onRemove={() => onRemove(highlight.url)}
                        />
                    ))}
                </ol>
            </SortableContext>
        </DndContext>
    )
}

interface HighlightRowProps {
    highlight: PhotoHighlight
    index: number
    total: number
    isMissing: boolean
    disabled: boolean
    onMove: (to: number) => void
    onAltChange: (alt: string) => void
    onRemove: () => void
}

function HighlightRow({ highlight, index, total, isMissing, disabled, onMove, onAltChange, onRemove }: HighlightRowProps) {
    const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: highlight.url })
    const name = `highlight ${index + 1}`
    const isFirst = index === 0
    const isLast = index === total - 1

    return (
        <li
            ref={setNodeRef}
            style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }}
            className={"flex gap-3 bg-white py-4"}
        >
            {/* Pointer only: the Move buttons serve keyboard and touch users. */}
            <span {...listeners} aria-hidden className="flex w-5 shrink-0 cursor-grab touch-none items-center text-ink-muted active:cursor-grabbing">
                <GripVertical className="h-5 w-5" />
            </span>
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-black/5">
                <Image src={highlight.url} alt="" fill sizes="80px" className="object-cover" />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
                {isMissing && (
                    <p className="text-xs font-medium text-red-600">
                        No longer in this album, so it is not shown. Remove it before changing other photos.
                    </p>
                )}
                <Input
                    aria-label={`Description of ${name}`}
                    placeholder="Describe the photo for people who cannot see it"
                    value={highlight.alt}
                    maxLength={MAX_ALT_LENGTH}
                    disabled={disabled}
                    onChange={(event) => onAltChange(event.target.value)}
                    className={INPUT}
                />
                {/* aria-disabled keeps focus on the button when a photo reaches either end. */}
                <div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" variant="outline" disabled={disabled} aria-disabled={isFirst}
                        aria-label={`Move ${name} earlier`} onClick={() => onMove(index - 1)} className="aria-disabled:opacity-50">
                        <ArrowLeft /> Move earlier
                    </Button>
                    <Button type="button" size="sm" variant="outline" disabled={disabled} aria-disabled={isLast}
                        aria-label={`Move ${name} later`} onClick={() => onMove(index + 1)} className="aria-disabled:opacity-50">
                        Move later <ArrowRight />
                    </Button>
                    <Button type="button" size="sm" variant="ghost" disabled={disabled}
                        aria-label={`Remove ${name}`} onClick={onRemove} className="text-ink-muted">
                        <X /> Remove
                    </Button>
                </div>
            </div>
        </li>
    )
}
