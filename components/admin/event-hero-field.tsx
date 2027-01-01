"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { useFormContext, useWatch } from "react-hook-form"
import { Check, ImageIcon, Loader2, RotateCcw, Upload, X } from "lucide-react"
import { toast } from "sonner"

import { Disclosure, GROUP, HINT, INPUT, LABEL, TextField } from "@/components/admin/event-form-fields"
import { FocalPointPicker } from "@/components/admin/focal-point-picker"
import { Button } from "@/components/ui/button"
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { getEventColours, isHexColour } from "@/lib/event-colours"
import type { AlbumRead } from "@/lib/gallery-read"
import { describeUploadError, uploadToR2 } from "@/lib/upload"
import { cn } from "@/lib/utils"
import type { EventFormValues } from "@/lib/validations/event"

/** Gallery storage folder for photos uploaded here. */
const HERO_FOLDER = "event-heroes"

interface EventHeroFieldProps {
    disabled: boolean
    /** The linked album. Null while loading or without one. */
    album: AlbumRead | null
    onRetryAlbum: () => void
    onBusyChange: (isBusy: boolean) => void
    isCustomising: boolean
    onCustomisingChange: (isCustomising: boolean) => void
}

/** Phone photo, colours and button of the event page. Must be inside the event form. */
export function EventHeroField({ disabled, album, onRetryAlbum, onBusyChange, isCustomising, onCustomisingChange }: EventHeroFieldProps) {
    const hasAlbum = Boolean(useWatch<EventFormValues, "gallery_album_id">({ name: "gallery_album_id" }))

    return (
        <div className="space-y-8">
            <HeroPhotoField disabled={disabled} album={album} hasAlbum={hasAlbum} onRetry={onRetryAlbum} onBusyChange={onBusyChange} />
            <HeroColoursField disabled={disabled} isCustomising={isCustomising} onCustomisingChange={onCustomisingChange} />
            <HeroButtonField hasPublicGallery={album?.status === "found" && album.album.visible} />
        </div>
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
        <div data-field="hero_photo" className="space-y-4">
            <div className="space-y-1">
                <h2 className={LABEL}>Phone photo</h2>
                <p className={HINT}>Opens the event page on phones and tablets. Without one, they show the flyer.</p>
            </div>

            {photo && (
                <FocalPointPicker src={photo} x={x ?? 50} y={y ?? 50} disabled={disabled} onChange={setFocalPoint} />
            )}
            {isMissing && (
                <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-600">
                    This photo is no longer in the linked album, so the page does not show it. Choose another or remove it.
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
                    <ImageIcon /> Choose from album
                </Button>
                {photo && (
                    <Button type="button" variant="ghost" disabled={disabled || isUploading} onClick={() => setPhoto(null, null)} className="text-ink-muted">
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
            {!hasAlbum && <p className={HINT}>To choose an existing photo, link a gallery album in the Photos tab first.</p>}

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
                ) : (
                    <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl bg-black/5 p-3 text-sm text-ink-muted">
                        <span className="flex-1">
                            {album.status === "error" ? album.error : album.status === "not_found" ? "This album no longer exists." : "This album has no photos yet."}
                        </span>
                        <Button type="button" size="sm" variant="outline" onClick={onRetry}><RotateCcw /> Load again</Button>
                    </div>
                )
            )}
            {errors.hero_photo?.message && <p role="alert" className="text-sm text-destructive">{errors.hero_photo.message}</p>}
        </div>
    )
}

interface HeroColoursFieldProps {
    disabled: boolean
    isCustomising: boolean
    onCustomisingChange: (isCustomising: boolean) => void
}

function HeroColoursField({ disabled, isCustomising, onCustomisingChange }: HeroColoursFieldProps) {
    const { control, setValue } = useFormContext<EventFormValues>()
    const [flyer, flyerBackground, flyerAccent, heroBackground, heroAccent] = useWatch({
        control,
        name: ["cover_image", "flyer_background", "flyer_accent", "hero_background", "hero_accent"],
    })
    const colours = getEventColours({
        flyer_background: flyerBackground,
        flyer_accent: flyerAccent,
        hero_background: heroBackground?.toLowerCase(),
        hero_accent: heroAccent?.toLowerCase(),
    })
    const isOwn = [heroBackground, heroAccent].some((colour) => isHexColour(colour?.toLowerCase()))
    const isUnprepared = !isOwn && !flyerBackground && Boolean(flyer)
    const origin = isOwn ? "Your colours" : flyerBackground ? "Taken from the flyer" : isUnprepared ? "Flyer not prepared yet" : "Site standard"
    const fields = [
        { name: "hero_background", label: "Background", shown: colours.background, fromFlyer: flyerBackground },
        { name: "hero_accent", label: "Accent", shown: colours.accent, fromFlyer: flyerAccent },
    ] as const
    const hasChoice = Boolean(heroBackground || heroAccent)

    return (
        <div className={cn(GROUP, "space-y-4")}>
            <h2 className={LABEL}>Colours</h2>
            <div className="flex items-center gap-4">
                <div className="flex gap-2">
                    {fields.map(({ name, label, shown }) => (
                        <span
                            key={name}
                            role="img"
                            aria-label={`${label}: ${shown}`}
                            title={`${label}: ${shown}`}
                            style={{ backgroundColor: shown }}
                            className="h-12 w-12 rounded-lg ring-1 ring-inset ring-black/15"
                        />
                    ))}
                </div>
                <p className="text-base text-ink">{origin}</p>
            </div>
            {isUnprepared && <p className={HINT}>Until then the page uses the site&rsquo;s colours. Save, then choose “Prepare flyers” on the events page.</p>}
            <Disclosure
                label="Customise"
                isOpen={isCustomising}
                onOpenChange={onCustomisingChange}
                action={(
                    <Button
                        type="button"
                        variant="ghost"
                        disabled={disabled || !hasChoice}
                        onClick={() => {
                            for (const { name } of fields) setValue(name, null, { shouldDirty: true, shouldValidate: true })
                        }}
                        className="h-11 text-ink-muted"
                    >
                        <RotateCcw /> Reset to flyer colours
                    </Button>
                )}
            >
                {fields.map(({ name, label, shown, fromFlyer }) => (
                    <FormField
                        key={name}
                        control={control}
                        name={name}
                        render={({ field }) => (
                            <FormItem data-field={name}>
                                <FormLabel className={LABEL}>{label}</FormLabel>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="color"
                                        aria-label={`Choose the ${label.toLowerCase()} colour`}
                                        value={shown}
                                        disabled={disabled}
                                        onChange={(event) => field.onChange(event.target.value)}
                                        className="h-12 w-14 shrink-0 cursor-pointer rounded-md border border-input bg-white p-1"
                                    />
                                    <FormControl>
                                        <Input
                                            {...field}
                                            value={field.value ?? shown}
                                            disabled={disabled}
                                            maxLength={7}
                                            spellCheck={false}
                                            autoCapitalize="none"
                                            className={cn(INPUT, "font-mono")}
                                        />
                                    </FormControl>
                                </div>
                                <FormDescription className={HINT}>
                                    {isHexColour(field.value?.toLowerCase()) ? "Your choice" : fromFlyer ? "From the flyer" : "Chosen by the site"}
                                </FormDescription>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                ))}
                <p className={HINT}>Text turns black or white by itself so it stays readable.</p>
            </Disclosure>
        </div>
    )
}

function HeroButtonField({ hasPublicGallery }: { hasPublicGallery: boolean }) {
    return (
        <div className={GROUP}>
            <div className="space-y-1">
                <h2 className={LABEL}>Button</h2>
                <p className={HINT}>
                    {hasPublicGallery
                        ? "Leave both empty to show “See the photos”, which opens the linked album."
                        : "Leave both empty for no button."}
                </p>
            </div>
            <TextField name="button_label" label="Button text" placeholder="e.g. Register now" maxLength={40} />
            <TextField name="button_link" label="Button link" placeholder="https://… or /give" maxLength={2000} />
        </div>
    )
}
