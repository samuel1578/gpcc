"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { useFormContext, useWatch } from "react-hook-form"
import { Check, ImageIcon, Loader2, RotateCcw, Upload, X } from "lucide-react"
import { toast } from "sonner"

import { FocalPointPicker } from "@/components/admin/focal-point-picker"
import { HeroPreview } from "@/components/admin/hero-preview"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { getAlbumById } from "@/lib/actions/gallery"
import { getEventColours, isHexColour } from "@/lib/event-colours"
import { getHeroButton, type HeroPhoto } from "@/lib/event-hero"
import type { AlbumRead } from "@/lib/gallery-read"
import { runRead } from "@/lib/run-action"
import { describeUploadError, uploadToR2 } from "@/lib/upload"
import { cn } from "@/lib/utils"
import type { EventFormValues } from "@/lib/validations/event"

/** Gallery storage folder for photos uploaded here. */
const HERO_FOLDER = "event-heroes"
const LABEL = "text-xs font-semibold uppercase tracking-wider text-ink-muted"

interface EventHeroFieldProps {
    disabled: boolean
    onBusyChange: (isBusy: boolean) => void
}

/** Hero photo, colours and button, with a live preview. Must be inside the event form. */
export function EventHeroField({ disabled, onBusyChange }: EventHeroFieldProps) {
    const { control } = useFormContext<EventFormValues>()
    // Only these, so that typing in Event Details does not redraw the preview.
    const [title, theme, venue, start_date, end_date, cover_image] = useWatch({
        control,
        name: ["title", "theme", "venue", "start_date", "end_date", "cover_image"],
    })
    const [gallery_album_id, hero_photo, hero_focal_x, hero_focal_y, button_label, button_link] = useWatch({
        control,
        name: ["gallery_album_id", "hero_photo", "hero_focal_x", "hero_focal_y", "button_label", "button_link"],
    })
    const [flyer_background, flyer_accent, hero_background, hero_accent] = useWatch({
        control,
        name: ["flyer_background", "flyer_accent", "hero_background", "hero_accent"],
    })
    const albumId = gallery_album_id ?? null

    const [album, setAlbum] = useState<AlbumRead | null>(null)
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        setAlbum(null)
        if (!albumId) return
        let isCurrent = true
        runRead(() => getAlbumById(albumId)).then((read) => isCurrent && setAlbum(read))
        return () => {
            isCurrent = false
        }
    }, [albumId, attempt])

    const galleryHref = album?.status === "found" && album.album.visible ? `/gallery/${album.album.id}` : null
    const photo: HeroPhoto | null = hero_photo
        ? { url: hero_photo, sources: [], focalX: hero_focal_x ?? 50, focalY: hero_focal_y ?? 50 }
        : null
    const previewEvent = {
        title,
        theme: theme || null,
        venue: venue || null,
        start_date,
        end_date,
        cover_image: cover_image || null,
        flyer_background: flyer_background ?? null,
        flyer_accent: flyer_accent ?? null,
        hero_background: hero_background?.toLowerCase() ?? null,
        hero_accent: hero_accent?.toLowerCase() ?? null,
    }

    return (
        <Card className="p-6 space-y-8 border-none shadow-[var(--shadow-soft)] bg-white/80 backdrop-blur-md">
            <div>
                <h3 className="text-lg font-semibold text-ink font-display">Section H — Hero</h3>
                <p className="text-sm text-ink-muted">The top of the event page. Computers show the flyer; phones and tablets can open with a photo.</p>
            </div>

            <div className="grid gap-8 lg:grid-cols-2">
                <HeroPhotoField
                    disabled={disabled}
                    album={album}
                    hasAlbum={albumId !== null}
                    onRetry={() => setAttempt((current) => current + 1)}
                    onBusyChange={onBusyChange}
                />
                <div className="space-y-8">
                    <HeroColoursField disabled={disabled} />
                    <HeroButtonField hasPublicGallery={galleryHref !== null} />
                </div>
            </div>

            <div className="space-y-3">
                <h4 className={LABEL}>Live preview</h4>
                <HeroPreview event={previewEvent} photo={photo} button={getHeroButton({ button_label, button_link }, galleryHref)} />
            </div>
        </Card>
    )
}

interface HeroPhotoFieldProps {
    disabled: boolean
    /** Null while loading or without a collection. */
    album: AlbumRead | null
    hasAlbum: boolean
    onRetry: () => void
    onBusyChange: (isBusy: boolean) => void
}

function HeroPhotoField({ disabled, album, hasAlbum, onRetry, onBusyChange }: HeroPhotoFieldProps) {
    const { control, setValue, clearErrors, formState: { errors } } = useFormContext<EventFormValues>()
    const [photo, source, x, y] = useWatch({ control, name: ["hero_photo", "hero_photo_source", "hero_focal_x", "hero_focal_y"] })
    const [isUploading, setIsUploading] = useState(false)
    const [isPicking, setIsPicking] = useState(false)
    const inputRef = useRef<HTMLInputElement>(null)

    const albumUrls = album?.status === "found" ? [...new Set(album.album.images.map(({ url }) => url))] : null
    const isMissing = photo && source === "gallery" && (album?.status === "not_found" || (albumUrls !== null && !albumUrls.includes(photo)))

    function setPhoto(url: string | null, from: "upload" | "gallery" | null) {
        const options = { shouldDirty: true }
        setValue("hero_photo", url, options)
        setValue("hero_photo_source", from, options)
        setFocalPoint(50, 50)
        clearErrors("hero_photo")
    }

    function setFocalPoint(nextX: number, nextY: number) {
        setValue("hero_focal_x", nextX, { shouldDirty: true })
        setValue("hero_focal_y", nextY, { shouldDirty: true })
    }

    async function upload(file: File) {
        setIsUploading(true)
        onBusyChange(true)
        try {
            setPhoto(await uploadToR2(HERO_FOLDER, file, { smallerSizes: true }), "upload")
            setIsPicking(false)
        } catch (error) {
            toast.error("The hero photo was not uploaded", { description: describeUploadError(error).reason })
        } finally {
            setIsUploading(false)
            onBusyChange(false)
        }
    }

    return (
        <div className="space-y-4">
            <div>
                <h4 className={LABEL}>Hero photo</h4>
                <p className="text-xs text-ink-muted">Used on phones and tablets only. Optional: without it they show the flyer.</p>
            </div>

            {photo && (
                <FocalPointPicker src={photo} x={x ?? 50} y={y ?? 50} disabled={disabled} onChange={setFocalPoint} />
            )}
            {isMissing && (
                <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-600">
                    This photo is no longer in the linked collection, so the page does not show it. Choose another or remove it.
                </p>
            )}

            <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" disabled={disabled || isUploading} onClick={() => inputRef.current?.click()}>
                    {isUploading ? <Loader2 className="animate-spin" /> : <Upload />} {isUploading ? "Uploading…" : "Upload a photo"}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    disabled={disabled || isUploading || !hasAlbum}
                    aria-expanded={isPicking && hasAlbum}
                    onClick={() => setIsPicking(!isPicking)}
                >
                    <ImageIcon /> Choose from collection
                </Button>
                {photo && (
                    <Button type="button" variant="ghost" disabled={disabled || isUploading} onClick={() => setPhoto(null, null)} className="text-red-600">
                        <X /> Remove
                    </Button>
                )}
            </div>
            <input
                ref={inputRef}
                type="file"
                hidden
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                    const file = event.target.files?.[0]
                    event.target.value = ""
                    if (file) upload(file)
                }}
            />
            {!hasAlbum && <p className="text-xs text-ink-muted">To choose an existing photo, link a gallery collection under Photos first.</p>}

            {isPicking && hasAlbum && (
                album === null ? (
                    <div aria-label="Loading photos" className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                        {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="aspect-square rounded-xl" />)}
                    </div>
                ) : albumUrls && albumUrls.length > 0 ? (
                    <div className="grid max-h-[320px] grid-cols-3 gap-3 overflow-y-auto p-1 sm:grid-cols-4">
                        {albumUrls.map((url, index) => {
                            const isSelected = source === "gallery" && url === photo
                            return (
                                <button
                                    key={url}
                                    type="button"
                                    aria-pressed={isSelected}
                                    aria-label={`Use photo ${index + 1} as the hero photo`}
                                    disabled={disabled || isUploading || !url.startsWith("https://")}
                                    onClick={() => !isSelected && setPhoto(url, "gallery")}
                                    className={cn(
                                        "relative aspect-square overflow-hidden rounded-xl bg-black/5 outline-none focus-visible:ring-2 focus-visible:ring-red-600 disabled:cursor-not-allowed disabled:opacity-40",
                                        isSelected && "ring-2 ring-red-600",
                                    )}
                                >
                                    <Image src={url} alt="" fill sizes="150px" className="object-cover" />
                                    {isSelected && (
                                        <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white">
                                            <Check className="h-4 w-4" aria-hidden />
                                        </span>
                                    )}
                                </button>
                            )
                        })}
                    </div>
                ) : (
                    <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl bg-black/5 p-3 text-sm text-ink-muted">
                        <span className="flex-1">
                            {album.status === "error" ? album.error : album.status === "not_found" ? "This collection no longer exists." : "This collection has no photos yet."}
                        </span>
                        <Button type="button" size="sm" variant="outline" onClick={onRetry}><RotateCcw /> Load again</Button>
                    </div>
                )
            )}
            {errors.hero_photo?.message && <p role="alert" className="text-sm text-destructive">{errors.hero_photo.message}</p>}
        </div>
    )
}

function HeroColoursField({ disabled }: { disabled: boolean }) {
    const { control, setValue } = useFormContext<EventFormValues>()
    const [flyerBackground, flyerAccent, heroBackground, heroAccent] = useWatch({
        control,
        name: ["flyer_background", "flyer_accent", "hero_background", "hero_accent"],
    })
    const colours = getEventColours({
        flyer_background: flyerBackground,
        flyer_accent: flyerAccent,
        hero_background: heroBackground?.toLowerCase(),
        hero_accent: heroAccent?.toLowerCase(),
    })
    const fields = [
        { name: "hero_background", label: "Background", shown: colours.background, fromFlyer: flyerBackground },
        { name: "hero_accent", label: "Accent", shown: colours.accent, fromFlyer: flyerAccent },
    ] as const
    const hasChoice = Boolean(heroBackground || heroAccent)

    return (
        <div className="space-y-4">
            <div>
                <h4 className={LABEL}>Colours</h4>
                <p className="text-xs text-ink-muted">Taken from the flyer. Text turns black or white by itself so it stays readable.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                {fields.map(({ name, label, shown, fromFlyer }) => (
                    <FormField
                        key={name}
                        control={control}
                        name={name}
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel className="text-xs font-medium text-ink-muted">{label}</FormLabel>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="color"
                                        aria-label={`Choose the ${label.toLowerCase()} colour`}
                                        value={shown}
                                        disabled={disabled}
                                        onChange={(event) => field.onChange(event.target.value)}
                                        className="h-10 w-12 shrink-0 cursor-pointer rounded-md border border-input bg-white p-1"
                                    />
                                    <FormControl>
                                        <Input
                                            {...field}
                                            value={field.value ?? shown}
                                            disabled={disabled}
                                            maxLength={7}
                                            spellCheck={false}
                                            autoCapitalize="none"
                                            className="h-10 bg-white font-mono text-sm"
                                        />
                                    </FormControl>
                                </div>
                                <FormDescription className="text-[11px]">
                                    {isHexColour(field.value?.toLowerCase()) ? "Your choice" : fromFlyer ? "From the flyer" : "Site standard"}
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                ))}
            </div>
            <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={disabled || !hasChoice}
                onClick={() => {
                    for (const { name } of fields) setValue(name, null, { shouldDirty: true, shouldValidate: true })
                }}
            >
                <RotateCcw /> Reset to flyer colours
            </Button>
        </div>
    )
}

function HeroButtonField({ hasPublicGallery }: { hasPublicGallery: boolean }) {
    const { control } = useFormContext<EventFormValues>()
    const fields = [
        { name: "button_label", label: "Label", placeholder: "e.g. Register now", maxLength: 40 },
        { name: "button_link", label: "Link", placeholder: "https://… or /give", maxLength: 2000 },
    ] as const

    return (
        <div className="space-y-4">
            <div>
                <h4 className={LABEL}>Button</h4>
                <p className="text-xs text-ink-muted">
                    {hasPublicGallery
                        ? "Leave both empty to show “See the photos”, which opens the linked collection."
                        : "Leave both empty for no button."}
                </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                {fields.map(({ name, label, placeholder, maxLength }) => (
                    <FormField
                        key={name}
                        control={control}
                        name={name}
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel className="text-xs font-medium text-ink-muted">{label}</FormLabel>
                                <FormControl>
                                    <Input {...field} value={field.value ?? ""} placeholder={placeholder} maxLength={maxLength} className="bg-white" />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                ))}
            </div>
        </div>
    )
}
