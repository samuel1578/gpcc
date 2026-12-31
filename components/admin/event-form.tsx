"use client"

import { useState, useEffect, useRef } from "react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useFieldArray, type FieldPath } from "react-hook-form"
import { Loader2, Save, ChevronLeft, Plus, Trash2, Calendar, Clock, MapPin } from "lucide-react"
import { toast } from "sonner"

import { eventSchema, type EventFormValues } from "@/lib/validations/event"
import { createEvent, updateEvent } from "@/lib/actions/events"
import { plainTextToBlocks, readRichDocument } from "@/lib/rich-text"
import { prepareFlyer } from "@/lib/flyer"
import { runAction } from "@/lib/run-action"
import { useLeaveWarning } from "@/hooks/use-leave-warning"
import type { Event } from "@/lib/types/database"

import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Card } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { EventHeroField } from "@/components/admin/event-hero-field"
import { EventPhotosField } from "@/components/admin/event-photos-field"
import { ImageUpload } from "@/components/admin/image-upload"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

/** Loaded only here, and only in the browser: no public page may import the editor. */
const RichTextEditor = dynamic(() => import("@/components/admin/rich-text-editor"), {
    ssr: false,
    loading: () => <div className="min-h-[280px] animate-pulse rounded-md border border-input bg-white" />,
})

const UNSAVED_CHANGES = "This event has unsaved changes. Leave without saving them?"

interface EventFormProps {
    initialData?: Event | null
}

function slugify(text: string) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim()
}

export function EventForm({ initialData }: EventFormProps) {
    const router = useRouter()
    const [isLoading, setIsLoading] = useState(false)
    const [saveError, setSaveError] = useState<string | null>(null)

    const form = useForm<EventFormValues>({
        resolver: zodResolver(eventSchema),
        defaultValues: initialData
            ? {
                title: initialData.title || "",
                slug: initialData.slug || "",
                event_type: (initialData.event_type as "week_event" | "season_event") || "week_event",
                status: (initialData.status as "draft" | "published") || "draft",
                theme: initialData.theme || "",
                scripture: initialData.scripture || "",
                short_description: initialData.short_description || "",
                scripture_text: initialData.scripture_text ?? "",
                scripture_translation: initialData.scripture_translation ?? "",
                // Undefined until edited, which leaves both stored versions exactly as they are.
                details_rich: undefined,
                venue: initialData.venue || "",
                start_date: initialData.start_date ? initialData.start_date.substring(0, 10) : "",
                end_date: initialData.end_date ? initialData.end_date.substring(0, 10) : "",
                featured: initialData.featured || false,
                is_homepage_featured: initialData.is_homepage_featured || false,
                schedule: Array.isArray(initialData.schedule) ? initialData.schedule : [],
                gallery: Array.isArray(initialData.gallery) ? initialData.gallery : [],
                cover_image: initialData.cover_image || null,
                gallery_album_id: initialData.gallery_album_id,
                photo_highlights: initialData.photo_highlights,
                hero_photo: initialData.hero_photo,
                hero_photo_source: initialData.hero_photo_source,
                hero_focal_x: initialData.hero_focal_x,
                hero_focal_y: initialData.hero_focal_y,
                flyer_background: initialData.flyer_background,
                flyer_accent: initialData.flyer_accent,
                hero_background: initialData.hero_background,
                hero_accent: initialData.hero_accent,
                cover_thumbnail: initialData.cover_thumbnail,
                button_label: initialData.button_label ?? "",
                button_link: initialData.button_link ?? "",
            }
            : {
                title: "",
                slug: "",
                event_type: "week_event",
                status: "draft",
                theme: "",
                scripture: "",
                short_description: "",
                scripture_text: "",
                scripture_translation: "",
                details_rich: undefined,
                venue: "",
                start_date: "",
                end_date: "",
                featured: false,
                is_homepage_featured: false,
                schedule: [],
                gallery: [],
                cover_image: null,
                gallery_album_id: null,
                photo_highlights: [],
                hero_photo: null,
                hero_photo_source: null,
                hero_focal_x: 50,
                hero_focal_y: 50,
                flyer_background: null,
                flyer_accent: null,
                hero_background: null,
                hero_accent: null,
                cover_thumbnail: null,
                button_label: "",
                button_link: "",
            },
    })

    const [initialDetails] = useState(() => {
        const formatted = readRichDocument(initialData?.details_rich)
        return {
            blocks: formatted ?? plainTextToBlocks(initialData?.full_description),
            isDamaged: Boolean(initialData?.details_rich) && !formatted,
        }
    })

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "schedule",
    })

    // Auto-generate slug from title
    const titleValue = form.watch("title")
    useEffect(() => {
        if (!initialData && titleValue) {
            form.setValue("slug", slugify(titleValue), { shouldValidate: true })
        }
    }, [titleValue, form, initialData])

    const [isPreparingFlyer, setIsPreparingFlyer] = useState(false)
    const [isHeroBusy, setIsHeroBusy] = useState(false)
    const [isSaved, setIsSaved] = useState(false)
    const latestFlyer = useRef<string | null>(null)
    const isBusy = isLoading || isPreparingFlyer || isHeroBusy
    const hasUnsavedChanges = form.formState.isDirty && !isSaved
    useLeaveWarning(hasUnsavedChanges ? UNSAVED_CHANGES : null)

    function goBack() {
        if (!hasUnsavedChanges || confirm(UNSAVED_CHANGES)) router.back()
    }

    /** The small copy and suggested colours belong to one flyer, so a change clears them. */
    function changeFlyer(url: string | null) {
        latestFlyer.current = url
        setIsPreparingFlyer(false)
        form.setValue("cover_image", url, { shouldDirty: true, shouldValidate: true })
        for (const name of ["cover_thumbnail", "flyer_background", "flyer_accent"] as const) {
            form.setValue(name, null, { shouldDirty: true })
        }
    }

    async function readFlyer(file: File, url: string) {
        setIsPreparingFlyer(true)
        const { colours, cover_thumbnail, problems } = await prepareFlyer(file, url, { colours: true, copy: true })
        // The flyer may have been removed or replaced in the meantime.
        if (latestFlyer.current !== url) return

        setIsPreparingFlyer(false)
        for (const [name, value] of Object.entries({ ...colours, ...(cover_thumbnail && { cover_thumbnail }) })) {
            form.setValue(name as "cover_thumbnail" | "flyer_background" | "flyer_accent", value, { shouldDirty: true })
        }
        if (problems.length > 0) {
            toast.warning("The flyer was uploaded", { description: `${problems.join(" ")} You can still save, then use “Prepare flyers” on the events page.` })
        }
    }

    async function onSubmit(values: EventFormValues) {
        setIsLoading(true)
        setSaveError(null)
        const result = await runAction(() => initialData ? updateEvent(initialData.id, values) : createEvent(values))
        setIsLoading(false)

        if (!result.ok) {
            setSaveError(result.error)
            for (const [name, message] of Object.entries(result.fieldErrors ?? {})) {
                form.setError(name as FieldPath<EventFormValues>, { type: "server", message })
            }
            toast.error("Save failed", { description: result.error })
            return
        }

        setIsSaved(true)
        if (result.warning) toast.warning("Event saved", { description: result.warning, duration: Infinity, closeButton: true })
        else toast.success(initialData ? "Event updated successfully" : "Event created successfully")
        router.push("/admin/events")
        router.refresh()
    }

    const saveButton = (
        <Button type="submit" disabled={isBusy} className="bg-red-600 hover:bg-red-700 text-white gap-2">
            {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {isPreparingFlyer ? "Preparing flyer…" : isHeroBusy ? "Uploading photo…" : initialData ? "Save Changes" : "Create Event"}
        </Button>
    )

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit, () => toast.error("Not saved yet", { description: "Some fields need attention. They are marked in red." }))} className="space-y-10 max-w-5xl mx-auto pb-16">
                {/* Top Action Bar */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-black/5 pb-6">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={goBack}
                        className="w-fit gap-2 text-ink-muted hover:text-ink"
                    >
                        <ChevronLeft className="h-4 w-4" />
                        Back to list
                    </Button>
                    <div className="flex items-center gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={isLoading}
                            onClick={goBack}
                            className="bg-white/50"
                        >
                            Cancel
                        </Button>
                        {saveButton}
                    </div>
                </div>

                {saveError && (
                    <Alert variant="destructive">
                        <AlertTitle>The event was not saved</AlertTitle>
                        <AlertDescription>{saveError} Your changes are still in the form.</AlertDescription>
                    </Alert>
                )}

                <div className="grid gap-8 lg:grid-cols-3">
                    {/* Left Column - Main Form Fields */}
                    <div className="lg:col-span-2 space-y-8">
                        {/* Section A: Event Basics */}
                        <Card className="p-6 space-y-6 border-none shadow-[var(--shadow-soft)] bg-white/80 backdrop-blur-md">
                            <div>
                                <h3 className="text-lg font-semibold text-ink font-display">Section A — Event Basics</h3>
                                <p className="text-sm text-ink-muted">Set up the core identity and visibility of the event.</p>
                            </div>

                            <FormField
                                control={form.control}
                                name="title"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Event Title</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g. Women of Virtue Week" {...field} className="bg-white" />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <div className="grid gap-6 sm:grid-cols-2">
                                <FormField
                                    control={form.control}
                                    name="slug"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Slug</FormLabel>
                                            <FormControl>
                                                <Input placeholder="women-of-virtue-week" {...field} className="bg-white" />
                                            </FormControl>
                                            <FormDescription className="text-[11px]">Unique URL-friendly identifier.</FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="event_type"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Event Type</FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl>
                                                    <SelectTrigger className="bg-white">
                                                        <SelectValue placeholder="Select type" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value="week_event">Week Event</SelectItem>
                                                    <SelectItem value="season_event">Season Event</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <FormField
                                control={form.control}
                                name="status"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Publishing Status</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger className="bg-white">
                                                    <SelectValue placeholder="Select status" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="draft">Draft (Hidden from public)</SelectItem>
                                                <SelectItem value="published">Published (Live on website)</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </Card>

                        {/* Section B: Event Details */}
                        <Card className="p-6 space-y-6 border-none shadow-[var(--shadow-soft)] bg-white/80 backdrop-blur-md">
                            <div>
                                <h3 className="text-lg font-semibold text-ink font-display">Section B — Event Details</h3>
                                <p className="text-sm text-ink-muted">Share theme, scriptures, descriptions, and venue.</p>
                            </div>

                            <div className="grid gap-6 sm:grid-cols-2">
                                <FormField
                                    control={form.control}
                                    name="theme"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Theme</FormLabel>
                                            <FormControl>
                                                <Input placeholder="e.g. Walking in Divine Mercy" {...field} value={field.value || ""} className="bg-white" />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="venue"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Venue</FormLabel>
                                            <FormControl>
                                                <div className="relative">
                                                    <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted/50" />
                                                    <Input placeholder="e.g. Main Auditorium, GPCC" {...field} value={field.value || ""} className="bg-white pl-10" />
                                                </div>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <fieldset className="space-y-4 rounded-xl bg-black/5 p-4">
                                <legend className="sr-only">Scripture</legend>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <FormField
                                        control={form.control}
                                        name="scripture"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Scripture Reference</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="e.g. Psalm 23:1" {...field} value={field.value || ""} className="bg-white" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="scripture_translation"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Translation</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="e.g. NKJV" maxLength={40} {...field} value={field.value ?? ""} className="bg-white" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                                <FormField
                                    control={form.control}
                                    name="scripture_text"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Verse Text</FormLabel>
                                            <FormControl>
                                                <Textarea placeholder="The words of the verse" maxLength={1000} {...field} value={field.value ?? ""} className="bg-white min-h-[80px]" />
                                            </FormControl>
                                            <FormDescription className="text-[11px]">Quote marks are added for you. Without a verse, the page shows only the reference.</FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </fieldset>

                            <FormField
                                control={form.control}
                                name="short_description"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Short Description</FormLabel>
                                        <FormControl>
                                            <Textarea placeholder="A brief 1-2 sentence summary of the event for preview cards..." {...field} className="bg-white min-h-[80px] resize-none" />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="details_rich"
                                render={({ field, fieldState }) => (
                                    <FormItem>
                                        {/* The editor is not an input, so a label element cannot point to it. */}
                                        <p aria-hidden className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Event Details</p>
                                        {initialDetails.isDamaged && (
                                            <p role="alert" className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-700">
                                                The formatted version could not be read, so this is the plain text the page shows. Edit it to replace the damaged version.
                                            </p>
                                        )}
                                        <RichTextEditor
                                            label="Event Details"
                                            initialBlocks={initialDetails.blocks}
                                            onChange={field.onChange}
                                            disabled={isLoading}
                                            isInvalid={fieldState.invalid}
                                            describedBy={fieldState.invalid ? "event-details-error" : undefined}
                                        />
                                        {fieldState.error?.message && <p id="event-details-error" role="alert" className="text-sm text-destructive">{fieldState.error.message}</p>}
                                    </FormItem>
                                )}
                            />
                        </Card>
                    </div>

                    {/* Right Column - Dates, Poster, Settings */}
                    <div className="space-y-8">
                        {/* Section C: Event Dates */}
                        <Card className="p-6 space-y-6 border-none shadow-[var(--shadow-soft)] bg-white/80 backdrop-blur-md">
                            <div>
                                <h3 className="text-lg font-semibold text-ink font-display">Section C — Event Dates</h3>
                                <p className="text-sm text-ink-muted">Specify when the event starts and ends.</p>
                            </div>

                            <FormField
                                control={form.control}
                                name="start_date"
                                render={({ field }) => (
                                    <FormItem className="flex flex-col">
                                        <FormLabel className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Start Date</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted/50" />
                                                <Input type="date" {...field} className="bg-white pl-10" />
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="end_date"
                                render={({ field }) => (
                                    <FormItem className="flex flex-col">
                                        <FormLabel className="text-xs font-semibold uppercase tracking-wider text-ink-muted">End Date</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted/50" />
                                                <Input type="date" {...field} className="bg-white pl-10" />
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </Card>

                        {/* Section D: Event Poster */}
                        <Card className="p-6 space-y-6 border-none shadow-[var(--shadow-soft)] bg-white/80 backdrop-blur-md">
                            <div>
                                <h3 className="text-lg font-semibold text-ink font-display">Section D — Event Poster</h3>
                                <p className="text-sm text-ink-muted font-sans">Upload a campaign poster or banner.</p>
                            </div>

                            <FormField
                                control={form.control}
                                name="cover_image"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormControl>
                                            <ImageUpload
                                                value={field.value}
                                                onChange={changeFlyer}
                                                onUploaded={readFlyer}
                                                disabled={isLoading}
                                                bucket="events"
                                                folder="events/posters"
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </Card>

                        {/* Section E: Settings */}
                        <Card className="p-6 space-y-6 border-none shadow-[var(--shadow-soft)] bg-white/80 backdrop-blur-md">
                            <div>
                                <h3 className="text-lg font-semibold text-ink font-display">Section E — Settings</h3>
                                <p className="text-sm text-ink-muted">Configure featured badges and placement.</p>
                            </div>

                            <FormField
                                control={form.control}
                                name="featured"
                                render={({ field }) => (
                                    <FormItem className="flex items-center justify-between rounded-xl bg-black/5 p-4">
                                        <div className="space-y-0.5">
                                            <FormLabel className="text-xs font-semibold uppercase tracking-wider text-ink">Featured Event</FormLabel>
                                            <FormDescription className="text-[11px]">Showcase in general featured sections.</FormDescription>
                                        </div>
                                        <FormControl>
                                            <Switch
                                                checked={field.value}
                                                onCheckedChange={field.onChange}
                                                disabled={isLoading}
                                            />
                                        </FormControl>
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="is_homepage_featured"
                                render={({ field }) => (
                                    <FormItem className="flex items-center justify-between rounded-xl bg-black/5 p-4">
                                        <div className="space-y-0.5">
                                            <FormLabel className="text-xs font-semibold uppercase tracking-wider text-ink">Homepage Featured</FormLabel>
                                            <FormDescription className="text-[11px]">Pin to the hero/featured slot of homepage.</FormDescription>
                                        </div>
                                        <FormControl>
                                            <Switch
                                                checked={field.value}
                                                onCheckedChange={field.onChange}
                                                disabled={isLoading}
                                            />
                                        </FormControl>
                                    </FormItem>
                                )}
                            />
                        </Card>
                    </div>
                </div>

                {/* Full width, and after dates and poster on phones too */}
                <div className="space-y-8">
                    {/* Section F: Schedule Builder */}
                    <Card className="p-6 space-y-6 border-none shadow-[var(--shadow-soft)] bg-white/80 backdrop-blur-md">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-semibold text-ink font-display">Section F — Event Schedule</h3>
                                <p className="text-sm text-ink-muted">Add daily schedule items, sessions, or services.</p>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => append({ day: "", title: "", time: "" })}
                                className="gap-2 border-red-600/20 text-red-600 hover:bg-red-600/5"
                            >
                                <Plus className="h-4 w-4" /> Add Item
                            </Button>
                        </div>

                        {fields.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-8 text-center border border-dashed border-black/5 rounded-2xl bg-black/5">
                                <Clock className="h-6 w-6 text-ink-muted/50 mb-2" />
                                <p className="text-xs text-ink-muted">No schedule items added yet.</p>
                                <Button
                                    type="button"
                                    variant="link"
                                    size="sm"
                                    onClick={() => append({ day: "", title: "", time: "" })}
                                    className="text-red-600 font-semibold mt-1"
                                >
                                    Add your first schedule item
                                </Button>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {fields.map((item, index) => (
                                    <div key={item.id} className="flex gap-4 items-start bg-black/5 p-4 rounded-xl relative group">
                                        <div className="grid gap-4 sm:grid-cols-3 flex-1">
                                            <FormField
                                                control={form.control}
                                                name={`schedule.${index}.day`}
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Day / Date Label</FormLabel>
                                                        <FormControl>
                                                            <Input placeholder="e.g. Mon, Nov 4" {...field} className="bg-white h-9 text-xs" />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />

                                            <FormField
                                                control={form.control}
                                                name={`schedule.${index}.title`}
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Session/Service Title</FormLabel>
                                                        <FormControl>
                                                            <Input placeholder="e.g. Opening Service" {...field} className="bg-white h-9 text-xs" />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />

                                            <FormField
                                                control={form.control}
                                                name={`schedule.${index}.time`}
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">Time</FormLabel>
                                                        <FormControl>
                                                            <Input placeholder="e.g. 6:00 PM - 8:30 PM" {...field} className="bg-white h-9 text-xs" />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </div>

                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => remove(index)}
                                            className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-500/10 mt-6"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>

                    <EventPhotosField
                        disabled={isLoading}
                        savedEvent={initialData ? { id: initialData.id, hasCollection: initialData.gallery_album_id !== null } : undefined}
                    />

                    <EventHeroField disabled={isLoading} onBusyChange={setIsHeroBusy} />
                </div>

                <div className="flex flex-col gap-4 border-t border-black/5 pt-6 sm:flex-row sm:items-center sm:justify-end">
                    {saveError && <p role="alert" className="text-sm text-destructive sm:mr-auto">{saveError}</p>}
                    {saveButton}
                </div>
            </form>
        </Form>
    )
}
